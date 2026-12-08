<?php

namespace App\Http\Controllers;

use App\Models\Business;
use App\Models\StoreSite;
use App\Support\Colour;
use App\Support\CurrentBusiness;
use App\Support\Plans;
use App\Support\Photos;
use App\Support\PreviewLink;
use App\Support\Storefront;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** The owner's side of the website: settings, pictures, publishing. */
class StoreController extends Controller
{
    private const RESERVED = ['www', 'api', 'app', 'admin', 'mail', 'help', 'support', 'status', 'stockwise', 'store', 'shop', 'paystack'];

    public function __construct(private CurrentBusiness $current) {}

    /** The saved store, or a new unsaved one with sensible starting values. */
    private function site(): StoreSite
    {
        if ($site = StoreSite::first()) {
            return $site;
        }
        $business = Business::findOrFail($this->current->id());
        $slug = Str::limit(Str::slug($business->slug) ?: 'store', 40, '');
        $slug = trim($slug, '-');
        while (strlen($slug) < 3 || in_array($slug, self::RESERVED, true) || Storefront::find($slug)) {
            $slug = trim($slug.'-'.Str::lower(Str::random(4)), '-');
        }

        return new StoreSite(['business_id' => $business->id, 'slug' => $slug, 'name' => Str::limit($business->name, 120, ''), 'template' => 'MARKET']);
    }

    private function saved(): StoreSite
    {
        $site = $this->site();
        if (! $site->exists) {
            $this->persist($site);
        }

        return $site;
    }

    /** One change to the store's settings or status at a time. Call inside a transaction. */
    private function locked(StoreSite $site): StoreSite
    {
        return $site->exists ? StoreSite::whereKey($site->id)->lockForUpdate()->firstOrFail() : $site;
    }

    private function persist(StoreSite $site): void
    {
        try {
            $site->save();
        } catch (UniqueConstraintViolationException) {
            abort(409, 'That store address was just taken. Try again.');
        }
    }

    private function respond(StoreSite $site): JsonResponse
    {
        return response()->json($site->present() + [
            'saved' => $site->exists,
            'previewUrl' => $site->exists ? PreviewLink::url($site) : null,
            'templates' => collect(config('store_themes'))->map(fn ($t, $key) => ['id' => $key, 'name' => $t['name'], 'accent' => $t['accent'],
                'locked' => ! Plans::templateAllowed($this->current->id(), $key)])->values(),
        ]);
    }

    public function show(): JsonResponse
    {
        return $this->respond($this->site());
    }

    public function update(Request $request): JsonResponse
    {
        $site = $this->site();
        $text = fn (int $max) => ['sometimes', 'nullable', 'string', 'max:'.$max];

        if (is_string($request->input('whatsapp'))) {
            $digits = preg_replace('/[\s()+\-.]/', '', $request->input('whatsapp'));
            if (preg_match('/^0\d{10}$/D', $digits)) {
                $digits = '234'.substr($digits, 1); // Nigerian local format
            }
            $request->merge(['whatsapp' => $digits === '' ? null : $digits]);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'slug' => ['sometimes', 'required', 'string', 'regex:/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/D', Rule::notIn(self::RESERVED),
                Rule::unique('store_sites', 'slug')->ignore($site->exists ? $site->id : null)],
            'template' => ['sometimes', 'required', Rule::in(array_keys(config('store_themes')))],
            'accent' => ['sometimes', 'nullable', 'string', 'regex:'.Colour::HEX, function (string $attribute, mixed $value, \Closure $fail) {
                if (is_string($value) && preg_match(Colour::HEX, $value) && Colour::contrastWithWhite($value) < 4.5) {
                    $fail('That colour is too light for white text. Pick a darker one.');
                }
            }],
            'announcement' => $text(160), 'bannerTitle' => $text(120), 'bannerText' => $text(240),
            'whatsapp' => ['sometimes', 'nullable', 'string', 'regex:/^[1-9]\d{9,14}$/D'],
            'whatsappEnabled' => ['sometimes', 'boolean'],
            'phone' => $text(40), 'address' => $text(300), 'hours' => $text(160),
            'deliveryInfo' => $text(3000), 'returnsInfo' => $text(3000),
        ], [
            'slug.regex' => 'Use 3 to 50 small letters, numbers and dashes for the store address.',
            'slug.unique' => 'That store address is taken.',
            'slug.not_in' => 'That store address is reserved.',
            'whatsapp.regex' => 'Enter a WhatsApp number such as 08012345678 or 2348012345678.',
        ]);

        $site = DB::transaction(function () use ($site, $data) {
            $site = $this->locked($site);
            // Once shared, an address is never released, so nobody else can take over a store's links.
            abort_if(isset($data['slug']) && $site->first_published_at && $data['slug'] !== $site->slug,
                422, "The store address can't change after the store has been published");
            // Changing to a paid template needs a paid plan. Keeping the one already chosen is always fine.
            abort_if(isset($data['template']) && $data['template'] !== ($site->template ?: 'MARKET')
                && ! Plans::templateAllowed($this->current->id(), $data['template']), 402, 'That template is on the Starter and Business plans. Upgrade to use it.');
            $columns = ['bannerTitle' => 'banner_title', 'bannerText' => 'banner_text', 'deliveryInfo' => 'delivery_info', 'returnsInfo' => 'returns_info'];
            foreach ($data as $field => $value) {
                $site->{$columns[$field] ?? Str::snake($field)} = $value;
            }
            abort_if($site->whatsapp_enabled && ! $site->whatsapp, 422, 'Add a WhatsApp number to show WhatsApp on the store');
            abort_if($site->published_at && ! $site->canTakeOrders(), 422, 'The store needs a way to take orders: pay on delivery, online payment or WhatsApp');
            $this->persist($site);

            return $site;
        });

        return $this->respond($site);
    }

    public function publish(): JsonResponse
    {
        $saved = $this->saved();
        $site = DB::transaction(function () use ($saved) {
            $site = $this->locked($saved);
            abort_unless($site->canTakeOrders(), 422, 'Turn on pay on delivery or online payment first, so shoppers can order');
            abort_unless((new Storefront($site))->listings()->exists(), 422, 'Add at least one product to the store first');
            $site->update(['published_at' => $site->published_at ?? now(), 'first_published_at' => $site->first_published_at ?? now()]);

            return $site;
        });

        return $this->respond($site);
    }

    public function unpublish(): JsonResponse
    {
        $site = $this->saved();
        $site->update(['published_at' => null]);

        return $this->respond($site);
    }

    public function uploadImage(Request $request, string $kind): JsonResponse
    {
        $request->validate(['photo' => Photos::rules()]);
        $site = $this->saved();
        $column = $kind.'_path';
        $old = $site->{$column};
        $site->update([$column => Photos::store($request->file('photo'), $this->current->id())['path']]);
        Photos::delete($old);

        return $this->respond($site);
    }

    public function removeImage(string $kind): JsonResponse
    {
        $site = $this->saved();
        $column = $kind.'_path';
        $old = $site->{$column};
        $site->update([$column => null]);
        Photos::delete($old);

        return $this->respond($site);
    }
}
