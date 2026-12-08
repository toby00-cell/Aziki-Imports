<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The public store. A "listing" is what a shopper sees (a tracksuit); each of
 * its variants is an ordinary product (black, size M), so stock, requests,
 * imports and alerts work for variants without any change.
 */
return new class extends Migration
{
    private function base(Blueprint $t): void
    {
        $t->string('id', 32)->primary();
        $t->string('business_id', 32);
        $t->timestamps();
        $t->unique(['business_id', 'id']);
        $t->foreign('business_id')->references('id')->on('businesses');
    }

    public function up(): void
    {
        Schema::create('store_sites', function (Blueprint $t) {
            $this->base($t);
            $t->unique('business_id'); // one store per business
            $t->string('slug', 50)->unique();
            $t->string('name', 120);
            $t->enum('template', ['MARKET', 'FASHION', 'COUNTER', 'GADGETS', 'BEAUTY', 'HOME'])->default('MARKET');
            $t->string('accent', 7)->nullable();
            $t->string('announcement', 160)->nullable();
            $t->string('banner_title', 120)->nullable();
            $t->string('banner_text', 240)->nullable();
            $t->string('banner_path')->nullable();
            $t->string('logo_path')->nullable();
            $t->string('whatsapp', 20)->nullable();
            $t->string('phone', 40)->nullable();
            $t->string('address', 300)->nullable();
            $t->string('hours', 160)->nullable();
            $t->text('delivery_info')->nullable();
            $t->text('returns_info')->nullable();
            $t->timestamp('published_at')->nullable(); // null means draft
            $t->timestamp('first_published_at')->nullable(); // from then on the address is fixed
        });

        Schema::create('listings', function (Blueprint $t) {
            $this->base($t);
            $t->string('name', 150);
            $t->string('slug', 100);
            $t->string('category', 100);
            $t->text('description')->nullable();
            $t->text('details')->nullable(); // size guide, ingredients, dimensions
            $t->enum('item_condition', ['NEW', 'UK_USED', 'USED', 'REFURBISHED'])->nullable();
            $t->string('warranty', 120)->nullable();
            $t->enum('fulfilment', ['IN_STOCK', 'MADE_TO_ORDER'])->default('IN_STOCK');
            $t->unsignedSmallInteger('lead_days')->nullable();
            $t->boolean('visible')->default(true);
            $t->unique(['business_id', 'slug']);
            $t->index(['business_id', 'visible', 'category']);
        });

        Schema::create('listing_photos', function (Blueprint $t) {
            $this->base($t);
            $t->string('listing_id', 32);
            $t->string('path');
            $t->string('colour', 40)->nullable();
            $t->unsignedSmallInteger('position')->default(0);
            $t->unsignedSmallInteger('width');
            $t->unsignedSmallInteger('height');
            $t->foreign(['business_id', 'listing_id'])->references(['business_id', 'id'])->on('listings')->cascadeOnDelete();
        });

        Schema::table('products', function (Blueprint $t) {
            $t->string('listing_id', 32)->nullable();
            $t->string('size', 40)->nullable();
            $t->string('colour', 40)->nullable();
            $t->string('colour_hex', 7)->nullable();
            // One variant per size and colour in a listing, enforced by MySQL.
            $t->string('variant_key', 81)->virtualAs("CONCAT(IFNULL(size, ''), '|', IFNULL(colour, ''))");
            $t->unique(['listing_id', 'variant_key']);
            $t->foreign(['business_id', 'listing_id'])->references(['business_id', 'id'])->on('listings');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $t) {
            $t->dropForeign(['business_id', 'listing_id']);
            $t->dropUnique(['listing_id', 'variant_key']);
            $t->dropColumn(['variant_key', 'listing_id', 'size', 'colour', 'colour_hex']);
        });
        foreach (['listing_photos', 'listings', 'store_sites'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
