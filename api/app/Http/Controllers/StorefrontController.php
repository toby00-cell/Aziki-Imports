<?php

namespace App\Http\Controllers;

use App\Support\Photos;
use App\Support\Storefront;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** The public website of a business. Read only, no sign-in, no cookies, no scripts. */
class StorefrontController extends PublicStoreController
{
    public function home(Request $request, string $store): Response
    {
        [$shop, $data] = $this->open($request, $store);
        $category = is_string($request->query('category')) ? $request->query('category') : '';
        $search = is_string($request->query('q')) ? mb_substr(trim($request->query('q')), 0, 80) : '';

        $listings = $shop->listings()
            ->when($category !== '', fn ($q) => $q->where('category', $category))
            ->when($search !== '', fn ($q) => $q->where('name', 'like', '%'.addcslashes($search, '%_\\').'%'))
            ->orderByDesc('created_at')->orderByDesc('id')
            ->simplePaginate(24)->withQueryString();
        $ids = collect($listings->items())->pluck('id')->all();

        return $this->page('store.home', $data + [
            'listings' => $listings, 'variants' => $shop->variants($ids), 'photos' => $shop->photos($ids),
            'category' => $category, 'search' => $search,
            'notice' => $this->notice($request),
        ]);
    }

    public function product(Request $request, string $store, string $listing): Response
    {
        [$shop, $data] = $this->open($request, $store);
        $item = $shop->listings()->where('slug', $listing)->firstOrFail();
        $variants = $shop->variants([$item->id])->get($item->id);

        $wanted = is_string($request->query('v')) ? $request->query('v') : '';
        $chosen = $variants->firstWhere('id', $wanted)
            ?? $variants->first(fn ($v) => Storefront::availability($item, $v->units)['available'])
            ?? $variants->first();

        // One link per colour, keeping the chosen size where that colour has it.
        $colours = $variants->whereNotNull('colour')->groupBy('colour')->map(fn ($group) => $group->firstWhere('size', $chosen->size)
            ?? $group->first(fn ($v) => Storefront::availability($item, $v->units)['available'])
            ?? $group->first());
        $sizes = $variants->where('colour', $chosen->colour)->whereNotNull('size')->values();

        $all = $shop->photos([$item->id])->get($item->id) ?? collect();
        $photos = $all->filter(fn ($p) => $p->colour === null || strcasecmp($p->colour, (string) $chosen->colour) === 0)
            ->sortBy(fn ($p) => [$p->colour === null ? 1 : 0, $p->position])->values();

        return $this->page('store.product', $data + [
            'item' => $item, 'chosen' => $chosen, 'colours' => $colours, 'sizes' => $sizes,
            'photos' => $photos->isEmpty() ? $all->values() : $photos,
            'stock' => Storefront::availability($item, $chosen->units),
            'notice' => $this->notice($request),
        ]);
    }
}
