<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Who visits a business's public website. One row per visitor per day: no cookies and no IP address
 * are kept, only a daily hash that cannot be followed from one day to the next.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_visits', function (Blueprint $t) {
            $t->id();
            $t->string('business_id', 32);
            $t->date('day');                              // Lagos date
            $t->string('visitor', 40);                    // daily hash
            $t->char('country', 2)->nullable();
            $t->string('region', 80)->nullable();
            $t->string('city', 80)->nullable();
            $t->decimal('lat', 5, 1)->nullable();         // rounded to about 11 km on purpose
            $t->decimal('lng', 5, 1)->nullable();
            $t->string('device', 10);                     // MOBILE or DESKTOP
            $t->string('source', 60);                     // Direct, Google, WhatsApp, a site name ...
            $t->unsignedSmallInteger('views')->default(1);
            $t->unique(['business_id', 'day', 'visitor']);
            $t->index(['business_id', 'day']);
            $t->foreign('business_id')->references('id')->on('businesses');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_visits');
    }
};
