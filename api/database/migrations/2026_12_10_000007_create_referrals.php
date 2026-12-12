<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('businesses', function (Blueprint $t) {
            $t->string('referral_code', 12)->nullable()->unique();
            $t->string('referred_by_business_id', 32)->nullable();
        });

        Schema::create('referrals', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('referrer_business_id', 32);
            $t->string('referred_business_id', 32)->unique();   // a business can only be referred once
            $t->string('status', 12)->default('JOINED');         // JOINED, then REWARDED (or VOID)
            $t->unsignedSmallInteger('referrer_days')->default(0);
            $t->unsignedSmallInteger('referred_days')->default(0);
            $t->timestamp('rewarded_at')->nullable();
            $t->timestamps();
            $t->foreign('referrer_business_id')->references('id')->on('businesses');
            $t->foreign('referred_business_id')->references('id')->on('businesses');
            $t->index(['referrer_business_id', 'status', 'rewarded_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referrals');
        Schema::table('businesses', function (Blueprint $t) {
            $t->dropColumn(['referral_code', 'referred_by_business_id']);
        });
    }
};
