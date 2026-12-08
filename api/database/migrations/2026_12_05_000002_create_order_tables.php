<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Online orders: checkout details, stock holds, payments and delivery areas. */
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
        Schema::table('store_sites', function (Blueprint $t) {
            $t->boolean('pickup_enabled')->default(true);
            $t->boolean('pay_on_delivery')->default(false);
            $t->string('payout_bank_code', 20)->nullable();
            $t->string('payout_bank_name', 120)->nullable();
            $t->string('payout_account_name', 160)->nullable();
            $t->string('payout_last4', 4)->nullable(); // the full number stays with Paystack
            $t->string('paystack_subaccount', 60)->nullable();
        });

        Schema::create('delivery_areas', function (Blueprint $t) {
            $this->base($t);
            $t->string('name', 80);
            $t->unsignedBigInteger('fee'); // kobo
            $t->unsignedSmallInteger('position')->default(0);
            $t->unique(['business_id', 'name']);
        });

        Schema::table('orders', function (Blueprint $t) {
            $t->string('number', 12);
            $t->string('token', 48)->unique(); // the buyer's private link to this order
            $t->string('client_key', 40)->nullable(); // stops a double tap ordering twice
            $t->enum('payment_method', ['ONLINE', 'ON_DELIVERY']);
            $t->enum('delivery_type', ['PICKUP', 'DELIVERY']);
            $t->string('delivery_area', 80)->nullable();
            $t->unsignedBigInteger('subtotal');
            $t->unsignedBigInteger('delivery_fee')->default(0);
            $t->string('note', 500)->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamp('cancelled_at')->nullable();
            $t->string('cancel_reason', 300)->nullable();
            $t->unique(['business_id', 'number']);
            $t->unique(['business_id', 'client_key']);
            $t->index(['business_id', 'created_at']);
        });
        DB::statement('ALTER TABLE orders MODIFY email VARCHAR(255) NULL, MODIFY address VARCHAR(500) NULL');
        DB::statement("ALTER TABLE orders MODIFY fulfillment_status ENUM('NEW','PAID','PREPARING','READY','COMPLETED') NOT NULL DEFAULT 'NEW'");

        Schema::table('order_items', function (Blueprint $t) {
            $t->string('name', 200); // as it was when ordered
            $t->boolean('made_to_order')->default(false);
            $t->boolean('taken')->default(false); // true once stock has been deducted
            $t->index(['business_id', 'taken', 'product_id']);
        });

        Schema::create('order_payments', function (Blueprint $t) {
            $this->base($t);
            $t->string('order_id', 32);
            $t->string('reference', 60)->unique();
            $t->timestamp('paid_at')->nullable();
            $t->foreign(['business_id', 'order_id'])->references(['business_id', 'id'])->on('orders')->cascadeOnDelete();
        });

        Schema::table('stock_transactions', function (Blueprint $t) {
            $t->string('order_id', 32)->nullable();
            $t->foreign(['business_id', 'order_id'])->references(['business_id', 'id'])->on('orders');
        });
    }

    public function down(): void
    {
        Schema::table('stock_transactions', function (Blueprint $t) {
            $t->dropForeign(['business_id', 'order_id']);
            $t->dropIndex('stock_transactions_business_id_order_id_foreign');
            $t->dropColumn('order_id');
        });
        Schema::dropIfExists('order_payments');
        Schema::table('order_items', function (Blueprint $t) {
            $t->dropIndex(['business_id', 'taken', 'product_id']);
            $t->dropColumn(['name', 'made_to_order', 'taken']);
        });
        Schema::table('orders', function (Blueprint $t) {
            $t->dropUnique(['business_id', 'number']);
            $t->dropUnique(['business_id', 'client_key']);
            $t->dropUnique(['token']);
            $t->dropIndex(['business_id', 'created_at']);
            $t->dropColumn(['number', 'token', 'client_key', 'payment_method', 'delivery_type', 'delivery_area',
                'subtotal', 'delivery_fee', 'note', 'paid_at', 'cancelled_at', 'cancel_reason']);
        });
        Schema::dropIfExists('delivery_areas');
        Schema::table('store_sites', function (Blueprint $t) {
            $t->dropColumn(['pickup_enabled', 'pay_on_delivery', 'payout_bank_code', 'payout_bank_name',
                'payout_account_name', 'payout_last4', 'paystack_subaccount']);
        });
    }
};
