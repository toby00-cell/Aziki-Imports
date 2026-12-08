<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use App\Models\ListingPhoto;
use App\Models\Product;
use App\Support\Access;
use App\Support\Colour;
use App\Support\CurrentBusiness;
use App\Support\Photos;
use App\Support\Plans;
use App\Support\Stock;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * What is shown in the store. Stock for a variant is added and removed through
 * the normal stock screens, so every change stays in the audit trail.
 */
class ListingController extends Controller
{
    private const MAX_VARIANTS = 100;

    private const MAX_PHOTOS = 8;

    public function __construct(private CurrentBusiness $current) {}

    private function listingInput(Request $request, bool $creating): array
    {
        $must = $creating ? ['required'] : ['sometimes', 'required'];
        $data = $request->validate([
            'name' => [...$must, 'string', 'max:150'],
            'category' => [...$must, 'string', 'max:100'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'details' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'condition' => ['sometimes', 'nullable', Rule::in(['NEW', 'UK_USED', 'USED', 'REFURBISHED'])],
            'warranty' => ['sometimes', 'nullable', 'string', 'max:120'],
            'fulfilment' => ['sometimes', Rule::in(['IN_STOCK', 'MADE_TO_ORDER'])],
            'leadDays' => ['sometimes', 'nullable', 'integer:strict', 'min:1', 'max:365'],
            'visible' => ['sometimes', 'boolean'],
        ]);
        $columns = ['condition' => 'item_condition', 'leadDays' => 'lead_days'];
        $out = [];
        foreach ($data as $field => $value) {
            $out[$columns[$field] ?? $field] = $value;
        }

        return $out;
    }

    private function variantRules(string $prefix = ''): array
    {
        $option = ['sometimes', 'nullable', 'string', 'max:40', 'not_regex:/\|/'];

        return [
            $prefix.'productId' => ['sometimes', 'nullable', 'string', Access::owned('products')],
            $prefix.'size' => $option,
            $prefix.'colour' => $option,
            $prefix.'colourHex' => ['sometimes', 'nullable', 'string', 'regex:'.Colour::HEX],
            $prefix.'price' => ['sometimes', 'integer:strict', 'min:0', 'max:100000000000'],
            $prefix.'sku' => ['sometimes', 'nullable', 'string', 'max:100'],
            $prefix.'published' => ['sometimes', 'boolean'],
        ];
    }

    private function variantName(Listing $listing, ?string $colour, ?string $size): string
    {
        $options = implode(' / ', array_filter([$colour, $size], fn ($v) => $v !== null && $v !== ''));

        return Str::limit($listing->name.($options === '' ? '' : " - {$options}"), 200, '');
    }

    private function requireFreeSku(?string $sku, ?string $exceptProductId = null): void
    {
        abort_if($sku && Product::where('sku', $sku)->when($exceptProductId, fn ($q) => $q->whereKeyNot($exceptProductId))->exists(),
            422, "The SKU {$sku} is already used by another product");
    }

    /** "black" joins an existing "Black", so shoppers see one colour. */
    private function spelling(Listing $listing, ?string $colour, ?string $exceptProductId = null): ?string
    {
        if ($colour === null || $colour === '') {
            return null;
        }

        return Product::where('listing_id', $listing->id)->where('colour', $colour) // the database ignores case here
            ->when($exceptProductId, fn ($q) => $q->whereKeyNot($exceptProductId))
            ->orderBy('created_at')->orderBy('id')->value('colour') ?? $colour;
    }

    /** Creates a product for this variant, or attaches one that already exists. */
    private function addVariant(Listing $listing, array $v): void
    {
        $options = ['listing_id' => $listing->id, 'size' => $v['size'] ?? null,
            'colour' => $this->spelling($listing, $v['colour'] ?? null), 'colour_hex' => $v['colourHex'] ?? null];
        $changes = array_intersect_key($v, array_flip(['price', 'sku', 'published']));

        if (! empty($v['productId'])) {
            $product = Stock::lockProduct($v['productId']);
            abort_if($product->archived_at, 422, 'That product is archived');
            abort_if($product->listing_id, 409, "\"{$product->name}\" is already in the store");
            $this->requireFreeSku($changes['sku'] ?? null, $product->id);
            $product->update($options + $changes);

            return;
        }

        abort_unless(array_key_exists('price', $v), 422, 'Every new variant needs a price');
        $this->requireFreeSku($changes['sku'] ?? null);
        Plans::adding($this->current->id(), 'products', fn () => Product::create($options + $changes + [
            'name' => $this->variantName($listing, $options['colour'], $options['size']),
            'category' => $listing->category, 'unit' => 'pc', 'low_stock_threshold' => 2, 'published' => true,
        ]));
    }

    /** Runs a change, turning a duplicate size and colour into a readable message. */
    private function atomically(\Closure $work): mixed
    {
        try {
            return DB::transaction($work, 3);
        } catch (UniqueConstraintViolationException) {
            abort(409, 'That size and colour, SKU or store item already exists');
        }
    }

    private function locked(string $id): Listing
    {
        return Listing::whereKey($id)->lockForUpdate()->firstOrFail();
    }

    private function presentAll($listings)
    {
        $ids = $listings->pluck('id');
        $products = Product::whereIn('listing_id', $ids)->whereNull('archived_at')->orderBy('created_at')->orderBy('id')->get();
        $photos = ListingPhoto::whereIn('listing_id', $ids)->orderBy('position')->orderBy('id')->get()->groupBy('listing_id');
        $stock = DB::table('inventory')->where('business_id', $this->current->id())->whereIn('product_id', $products->pluck('id'))
            ->groupBy('product_id')->selectRaw('product_id, SUM(quantity) AS units')->pluck('units', 'product_id');
        $variants = $products->groupBy('listing_id');

        return $listings->map(fn (Listing $l) => $l->present($variants[$l->id] ?? collect(), $photos[$l->id] ?? collect(), $stock))->values();
    }

    private function one(string $id, int $status = 200): JsonResponse
    {
        return response()->json($this->presentAll(collect([Listing::findOrFail($id)]))->first(), $status);
    }

    public function index(): JsonResponse
    {
        return response()->json($this->presentAll(Listing::orderBy('name')->orderBy('id')->get()));
    }

    public function show(string $id): JsonResponse
    {
        return $this->one($id);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->listingInput($request, true);
        $rules = $this->variantRules('variants.*.');
        $rules['variants.*.price'] = ['required_without:variants.*.productId', 'integer:strict', 'min:0', 'max:100000000000'];
        $variants = $request->validate(
            ['variants' => ['required', 'array', 'list', 'min:1', 'max:'.self::MAX_VARIANTS], 'variants.*' => ['required', 'array']] + $rules,
            ['variants.*.price.required_without' => 'Every new variant needs a price'],
        )['variants'];

        $listing = $this->atomically(function () use ($data, $variants) {
            $base = trim(Str::limit(Str::slug($data['name']) ?: 'item', 80, ''), '-');
            $slug = $base;
            while (Listing::where('slug', $slug)->exists()) {
                $slug = $base.'-'.Str::lower(Str::random(4));
            }
            $listing = Listing::create($data + ['slug' => $slug, 'fulfilment' => 'IN_STOCK', 'visible' => true]);
            foreach ($variants as $variant) {
                $this->addVariant($listing, $variant);
            }

            return $listing;
        });

        return $this->one($listing->id, 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $data = $this->listingInput($request, false);
        $this->atomically(function () use ($data, $id) {
            $listing = $this->locked($id);
            $listing->update($data); // the web address stays the same, so shared links keep working
            if ($listing->wasChanged(['name', 'category'])) {
                foreach (Product::where('listing_id', $listing->id)->orderBy('id')->lockForUpdate()->get() as $p) {
                    $p->update(['name' => $this->variantName($listing, $p->colour, $p->size), 'category' => $listing->category]);
                }
            }
        });

        return $this->one($id);
    }

    /** Removes the item from the store. Its products, stock and history stay. */
    public function destroy(string $id): JsonResponse
    {
        $paths = DB::transaction(function () use ($id) {
            $listing = $this->locked($id);
            $paths = ListingPhoto::where('listing_id', $listing->id)->pluck('path')->all();
            Product::where('listing_id', $listing->id)->update(['listing_id' => null, 'size' => null, 'colour' => null, 'colour_hex' => null]);
            $listing->delete(); // photo rows cascade

            return $paths;
        }, 3);
        Photos::delete(...$paths);

        return response()->json(['ok' => true]);
    }

    public function storeVariant(Request $request, string $id): JsonResponse
    {
        $variant = $request->validate($this->variantRules());
        $this->atomically(function () use ($variant, $id) {
            $listing = $this->locked($id);
            abort_if(Product::where('listing_id', $listing->id)->count() >= self::MAX_VARIANTS, 422, 'This item has the most variants allowed');
            $this->addVariant($listing, $variant);
        });

        return $this->one($id, 201);
    }

    public function updateVariant(Request $request, string $id, string $productId): JsonResponse
    {
        $rules = $this->variantRules();
        unset($rules['productId']);
        $data = $request->validate($rules);
        $this->atomically(function () use ($data, $id, $productId) {
            $listing = $this->locked($id);
            $product = Product::where('listing_id', $listing->id)->whereKey($productId)->lockForUpdate()->firstOrFail();
            $this->requireFreeSku($data['sku'] ?? null, $product->id);
            $changes = [];
            foreach (['size' => 'size', 'colour' => 'colour', 'colourHex' => 'colour_hex', 'price' => 'price', 'sku' => 'sku', 'published' => 'published'] as $field => $column) {
                if (array_key_exists($field, $data)) {
                    $changes[$column] = $data[$field];
                }
            }
            if (array_key_exists('colour', $changes)) {
                $changes['colour'] = $this->spelling($listing, $changes['colour'], $product->id);
            }
            $product->fill($changes);
            if ($product->isDirty(['size', 'colour'])) {
                $product->name = $this->variantName($listing, $product->colour, $product->size);
            }
            $product->save();
        });

        return $this->one($id);
    }

    /** Takes a variant out of the store. The product and its stock stay. */
    public function destroyVariant(string $id, string $productId): JsonResponse
    {
        DB::transaction(function () use ($id, $productId) {
            $listing = $this->locked($id);
            $product = Product::where('listing_id', $listing->id)->whereKey($productId)->lockForUpdate()->firstOrFail();
            $product->update(['listing_id' => null, 'size' => null, 'colour' => null, 'colour_hex' => null]);
        }, 3);

        return $this->one($id);
    }

    public function storePhoto(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['photo' => Photos::rules(), 'colour' => ['sometimes', 'nullable', 'string', 'max:40']]);
        Listing::findOrFail($id); // check before doing any picture work
        $saved = Photos::store($request->file('photo'), $this->current->id());
        try {
            DB::transaction(function () use ($id, $data, $saved) {
                $listing = $this->locked($id);
                $photos = ListingPhoto::where('listing_id', $listing->id);
                abort_if((clone $photos)->count() >= self::MAX_PHOTOS, 422, 'An item can have up to '.self::MAX_PHOTOS.' photos');
                $last = (clone $photos)->max('position');
                ListingPhoto::create($saved + ['listing_id' => $listing->id, 'colour' => $data['colour'] ?? null,
                    'position' => $last === null ? 0 : $last + 1]);
            }, 3);
        } catch (\Throwable $e) {
            Photos::delete($saved['path']);
            throw $e;
        }

        return $this->one($id, 201);
    }

    public function orderPhotos(Request $request, string $id): JsonResponse
    {
        $ids = $request->validate(['photoIds' => ['required', 'array', 'list', 'max:'.self::MAX_PHOTOS], 'photoIds.*' => ['string', 'distinct']])['photoIds'];
        DB::transaction(function () use ($ids, $id) {
            $listing = $this->locked($id);
            $photos = ListingPhoto::where('listing_id', $listing->id)->get()->keyBy('id');
            abort_unless(count($ids) === $photos->count() && $photos->only($ids)->count() === count($ids), 422, 'Send every photo of this item exactly once');
            foreach ($ids as $position => $photoId) {
                $photos[$photoId]->update(['position' => $position]);
            }
        }, 3);

        return $this->one($id);
    }

    public function destroyPhoto(string $id, string $photoId): JsonResponse
    {
        $photo = ListingPhoto::where('listing_id', Listing::findOrFail($id)->id)->findOrFail($photoId);
        $photo->delete();
        Photos::delete($photo->path);

        return $this->one($id);
    }
}
