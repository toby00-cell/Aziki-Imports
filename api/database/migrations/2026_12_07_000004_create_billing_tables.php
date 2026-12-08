<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/** Plans: one subscription per business, what they paid, and what Paystack told us. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32)->unique();
            $t->string('plan', 10);                 // FREE, STARTER, BUSINESS
            $t->string('interval', 10)->nullable();  // MONTHLY, YEARLY
            $t->string('status', 14);               // TRIALING, ACTIVE, PAST_DUE, EXPIRED, COMPLIMENTARY
            $t->timestamp('trial_ends_at')->nullable();
            $t->timestamp('current_period_end')->nullable();
            $t->timestamp('grace_ends_at')->nullable();
            $t->boolean('auto_renew')->default(false);
            $t->string('authorization_code', 80)->nullable(); // the saved card, never the card number
            $t->string('authorization_email', 255)->nullable();
            $t->string('card_last4', 4)->nullable();
            $t->string('card_brand', 30)->nullable();
            $t->timestamp('reminded_at')->nullable();
            $t->timestamps();
            $t->foreign('business_id')->references('id')->on('businesses');
        });

        Schema::create('billing_payments', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32);
            $t->string('reference', 60)->unique();
            $t->string('plan', 10);
            $t->string('interval', 10);
            $t->string('type', 10);                  // CHECKOUT, RENEWAL
            $t->unsignedBigInteger('amount');        // kobo
            $t->string('status', 10)->default('PENDING'); // PENDING, PAID, FAILED
            $t->timestamp('paid_at')->nullable();
            $t->string('failure', 200)->nullable();
            $t->timestamps();
            $t->index(['business_id', 'created_at']);
            $t->foreign('business_id')->references('id')->on('businesses');
        });

        Schema::create('billing_events', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('event_key', 190)->unique();        // Paystack event and transaction, so a repeat is skipped
            $t->string('type', 60);
            $t->timestamp('processed_at');
            $t->timestamps();
        });

        // Businesses that already exist (Aziki Imports) keep everything, free of charge.
        $now = now();
        DB::table('businesses')->pluck('id')->each(fn ($id) => DB::table('subscriptions')->insert([
            'id' => (string) Str::ulid(), 'business_id' => $id, 'plan' => 'BUSINESS', 'status' => 'COMPLIMENTARY',
            'created_at' => $now, 'updated_at' => $now,
        ]));
    }

    public function down(): void
    {
        Schema::dropIfExists('billing_events');
        Schema::dropIfExists('billing_payments');
        Schema::dropIfExists('subscriptions');
    }
};
