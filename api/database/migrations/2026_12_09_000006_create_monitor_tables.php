<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Owner monitoring: a log of what happens in the business, and the owner's alert settings. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activity_log', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32);
            $t->string('user_id', 32)->nullable();
            $t->string('user_name', 120)->nullable();   // snapshot, so history reads right after someone leaves
            $t->string('type', 30);
            $t->string('summary', 300);
            $t->unsignedBigInteger('amount')->nullable(); // kobo
            $t->boolean('watch')->default(false);         // something the owner should look at
            $t->string('ref', 40)->nullable();            // id of the invoice, product, ...
            $t->timestamp('created_at')->useCurrent();
            $t->foreign('business_id')->references('id')->on('businesses');
            $t->index(['business_id', 'created_at']);
            $t->index(['business_id', 'user_id', 'created_at']);
            $t->index(['business_id', 'watch', 'created_at']);
        });

        Schema::create('monitor_settings', function (Blueprint $t) {
            $t->string('business_id', 32)->primary();
            $t->unsignedTinyInteger('discount_percent')->default(20);   // alert at or above this discount
            $t->unsignedBigInteger('big_amount')->default(0);           // kobo; alert on sales/payments at or above; 0 = off
            $t->string('opens', 5)->default('07:00');
            $t->string('closes', 5)->default('20:00');
            $t->boolean('after_hours')->default(true);
            $t->boolean('daily_summary')->default(true);
            $t->timestamps();
            $t->foreign('business_id')->references('id')->on('businesses');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('monitor_settings');
        Schema::dropIfExists('activity_log');
    }
};
