<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Invoices: customers, invoices with their lines and payments, and each business's invoice settings. */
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
        Schema::table('products', function (Blueprint $t) {
            $t->unsignedBigInteger('wholesale_price')->nullable(); // kobo; used when an invoice is for a wholesale buyer
        });

        Schema::create('customers', function (Blueprint $t) {
            $this->base($t);
            $t->string('name', 160);
            $t->string('company', 160)->nullable();
            $t->string('phone', 30)->nullable();
            $t->string('email', 255)->nullable();
            $t->string('address', 400)->nullable();
            $t->index(['business_id', 'name']);
        });

        Schema::create('invoice_settings', function (Blueprint $t) {
            $this->base($t);
            $t->unique('business_id');
            $t->string('prefix', 8)->default('INV');
            $t->unsignedInteger('next_number')->default(1);
            $t->string('business_name', 160)->nullable();
            $t->string('address', 400)->nullable();
            $t->string('phone', 30)->nullable();
            $t->string('email', 255)->nullable();
            $t->string('tax_id', 40)->nullable();
            $t->string('bank_name', 120)->nullable();
            $t->string('account_name', 160)->nullable();
            $t->string('account_number', 20)->nullable();
            $t->unsignedSmallInteger('vat_rate_bp')->default(750); // 750 = 7.5%
            $t->boolean('vat_default')->default(false);
            $t->unsignedSmallInteger('due_days')->default(7);
            $t->string('terms', 1000)->nullable();
        });

        Schema::create('invoices', function (Blueprint $t) {
            $this->base($t);
            $t->string('number', 20)->nullable();              // given when sent, so drafts leave no gaps
            $t->string('token', 40)->unique();                 // the customer's link
            $t->string('status', 6)->default('DRAFT');         // DRAFT, SENT, VOID
            $t->string('customer_id', 32)->nullable();
            $t->string('customer_name', 160);
            $t->string('customer_phone', 30)->nullable();
            $t->string('customer_email', 255)->nullable();
            $t->string('customer_address', 400)->nullable();
            $t->unsignedBigInteger('subtotal')->default(0);
            $t->unsignedBigInteger('discount')->default(0);
            $t->unsignedSmallInteger('vat_rate_bp')->default(0);
            $t->unsignedBigInteger('vat_amount')->default(0);
            $t->unsignedBigInteger('total')->default(0);
            $t->unsignedBigInteger('paid_total')->default(0);
            $t->date('due_date')->nullable();
            $t->string('note', 1000)->nullable();
            $t->boolean('stock_out')->default(false);
            $t->string('warehouse_id', 32)->nullable();
            $t->string('created_by_id', 32)->nullable();
            $t->timestamp('sent_at')->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamp('voided_at')->nullable();
            $t->string('void_reason', 300)->nullable();
            $t->unique(['business_id', 'number']);
            $t->index(['business_id', 'status', 'due_date']);
            $t->index(['business_id', 'customer_id']);
            $t->foreign(['business_id', 'customer_id'])->references(['business_id', 'id'])->on('customers');
            $t->foreign(['business_id', 'warehouse_id'])->references(['business_id', 'id'])->on('warehouses');
        });

        Schema::create('invoice_items', function (Blueprint $t) {
            $this->base($t);
            $t->string('invoice_id', 32);
            $t->string('product_id', 32)->nullable();
            $t->string('description', 300);
            $t->unsignedInteger('quantity');
            $t->unsignedBigInteger('unit_price');
            $t->unsignedBigInteger('total');
            $t->foreign(['business_id', 'invoice_id'])->references(['business_id', 'id'])->on('invoices')->cascadeOnDelete();
            $t->foreign(['business_id', 'product_id'])->references(['business_id', 'id'])->on('products');
        });

        Schema::create('invoice_payments', function (Blueprint $t) {
            $this->base($t);
            $t->string('invoice_id', 32);
            $t->unsignedBigInteger('amount');
            $t->string('method', 10);                          // CASH, TRANSFER, POS, ONLINE, OTHER
            $t->string('status', 8)->default('PAID');          // PENDING (online, not confirmed), PAID, REMOVED
            $t->string('reference', 60)->nullable()->unique(); // Paystack's
            $t->date('paid_on')->nullable();
            $t->string('note', 300)->nullable();
            $t->string('recorded_by_id', 32)->nullable();
            $t->foreign(['business_id', 'invoice_id'])->references(['business_id', 'id'])->on('invoices');
            $t->index(['business_id', 'invoice_id']);
        });

        // Stock taken for an invoice is logged like any other withdrawal, and points back at it.
        Schema::table('stock_transactions', function (Blueprint $t) {
            $t->string('invoice_id', 32)->nullable();
            $t->foreign(['business_id', 'invoice_id'])->references(['business_id', 'id'])->on('invoices');
        });
    }

    public function down(): void
    {
        Schema::table('stock_transactions', function (Blueprint $t) {
            $t->dropForeign(['business_id', 'invoice_id']);
            $t->dropIndex('stock_transactions_business_id_invoice_id_foreign');
            $t->dropColumn('invoice_id');
        });
        Schema::dropIfExists('invoice_payments');
        Schema::dropIfExists('invoice_items');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('invoice_settings');
        Schema::dropIfExists('customers');
        Schema::table('products', fn (Blueprint $t) => $t->dropColumn('wholesale_price'));
    }
};
