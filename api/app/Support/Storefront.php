<?php

namespace App\Support;

use App\Models\DeliveryArea;
use App\Models\Listing;
use App\Models\ListingPhoto;
use App\Models\Product;
use App\Models\StoreSite;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Everything a shopper is allowed to read. Shoppers aren't signed in, so each
 * query here names the store's business itself. Nothing outside this class
 * should read business data for a public page.
 */
class Storefront
{
    private const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL'];

    public function __construct(public readonly StoreSite $site) {}

    public static function find(string $slug): ?StoreSite
    {
        return StoreSite::withoutGlobalScope('business')->where('slug', $slug)->first();
    }

    /** Visible listings with at least one variant on sale. */
    public function listings(): Builder
    {
        return Listing::withoutGlobalScope('business')
            ->where('listings.business_id', $this->site->business_id)
            ->where('visible', true)
            ->whereExists(fn ($q) => $q->selectRaw('1')->from('products')
                ->whereColumn('products.listing_id', 'listings.id')
                ->where('products.business_id', $this->site->business_id)
                ->where('products.published', true)->whereNull('products.archived_at'));
    }

    /** Which of this store's listings the given variants belong to. */
    public function listingIdsFor(array $productIds): array
    {
        return Product::withoutGlobalScope('business')->where('business_id', $this->site->business_id)
            ->whereIn('id', array_map('strval', $productIds))->whereNotNull('listing_id')->pluck('listing_id')->unique()->values()->all();
    }

    public function deliveryAreas(): Collection
    {
        return DeliveryArea::withoutGlobalScope('business')->where('business_id', $this->site->business_id)
            ->orderBy('position')->orderBy('name')->get();
    }

    public function categories(): Collection
    {
        return $this->listings()->select('category')->distinct()->orderBy('category')->pluck('category');
    }

    /** Variants on sale, grouped by listing, each with its total stock. */
    public function variants(array $listingIds): Collection
    {
        $products = Product::withoutGlobalScope('business')->where('business_id', $this->site->business_id)
            ->whereIn('listing_id', $listingIds)->where('published', true)->whereNull('archived_at')
            ->get(['id', 'listing_id', 'price', 'size', 'colour', 'colour_hex']);
        $stock = DB::table('inventory')->where('business_id', $this->site->business_id)
            ->whereIn('product_id', $products->pluck('id'))->groupBy('product_id')
            ->selectRaw('product_id, SUM(quantity) AS units')->pluck('units', 'product_id');
        // Units someone else is buying right now aren't offered again.
        $held = Holds::quantities($this->site->business_id, $products->pluck('id')->all());
        $products->each(fn (Product $p) => $p->setAttribute('units', max(0, (int) ($stock[$p->id] ?? 0) - ($held[$p->id] ?? 0))));

        return $products->sort(fn ($a, $b) => [$a->colour ?? '', self::sizeRank($a->size), $a->id]
            <=> [$b->colour ?? '', self::sizeRank($b->size), $b->id])->values()->groupBy('listing_id');
    }

    public function photos(array $listingIds): Collection
    {
        return ListingPhoto::withoutGlobalScope('business')->where('business_id', $this->site->business_id)
            ->whereIn('listing_id', $listingIds)->orderBy('position')->orderBy('id')->get()->groupBy('listing_id');
    }

    /**
     * What shoppers are told about availability. Exact numbers are shown only
     * when few are left.
     *
     * @return array{text: string, available: bool, low: bool}
     */
    public static function availability(Listing $listing, int $units): array
    {
        if ($listing->fulfilment === 'MADE_TO_ORDER') {
            $text = 'Made to order'.($listing->lead_days ? ": about {$listing->lead_days} ".($listing->lead_days === 1 ? 'day' : 'days') : '');

            return ['text' => $text, 'available' => true, 'low' => false];
        }
        if ($units < 1) {
            return ['text' => 'Out of stock', 'available' => false, 'low' => false];
        }

        return $units <= 3
            ? ['text' => "Only {$units} left", 'available' => true, 'low' => true]
            : ['text' => 'In stock', 'available' => true, 'low' => false];
    }

    private static function sizeRank(?string $size): string
    {
        $size = strtoupper(trim((string) $size));
        $known = array_search($size, self::SIZE_ORDER, true);
        if ($known !== false) {
            return sprintf('0-%03d', $known);
        }

        return preg_match('/^\d+/', $size, $m) ? sprintf('1-%012d-%s', (int) $m[0], $size) : '2-'.$size;
    }
}
