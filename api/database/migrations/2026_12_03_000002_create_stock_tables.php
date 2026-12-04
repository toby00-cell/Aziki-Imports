<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Every row belongs to a business, and references between rows include
 * business_id. MySQL itself therefore refuses to link one business's data to
 * another's, even if application code gets it wrong.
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

    private function link(Blueprint $t, string $column, string $table, bool $cascade = false): void
    {
        $fk = $t->foreign(['business_id', $column])->references(['business_id', 'id'])->on($table);
        if ($cascade) {
            $fk->cascadeOnDelete();
        }
    }

    private function member(Blueprint $t, string $column): void
    {
        // Users can leave a business while their history stays, so history
        // points at the user, not the membership.
        $t->foreign($column)->references('id')->on('users');
    }

    public function up(): void
    {
        Schema::create('warehouses', function (Blueprint $t) {
            $this->base($t);
            $t->string('name');
            $t->string('location');
        });

        Schema::create('warehouse_staff', function (Blueprint $t) {
            $t->string('business_id', 32);
            $t->string('user_id', 32);
            $t->string('warehouse_id', 32);
            $t->primary(['user_id', 'warehouse_id']);
            $t->foreign(['business_id', 'user_id'])->references(['business_id', 'user_id'])->on('memberships')->cascadeOnDelete();
            $this->link($t, 'warehouse_id', 'warehouses', true);
        });

        Schema::create('products', function (Blueprint $t) {
            $this->base($t);
            $t->string('name');
            $t->string('sku')->nullable();
            $t->string('unit', 30)->default('pc');
            $t->unsignedBigInteger('price'); // kobo
            $t->unsignedBigInteger('cost_price')->nullable();
            $t->string('category');
            $t->text('description')->nullable();
            $t->mediumText('image')->nullable(); // becomes a storage URL in the products phase
            $t->unsignedInteger('low_stock_threshold')->default(100);
            $t->boolean('published')->default(true);
            $t->timestamp('archived_at')->nullable();
            $t->unique(['business_id', 'sku']);
        });

        Schema::create('inventory', function (Blueprint $t) {
            $t->string('business_id', 32);
            $t->string('warehouse_id', 32);
            $t->string('product_id', 32);
            $t->unsignedInteger('quantity')->default(0);
            $t->primary(['warehouse_id', 'product_id']);
            $this->link($t, 'warehouse_id', 'warehouses', true);
            $this->link($t, 'product_id', 'products', true);
        });
        DB::statement('ALTER TABLE inventory ADD CONSTRAINT inventory_quantity_nonnegative CHECK (quantity >= 0)');

        Schema::create('import_shipments', function (Blueprint $t) {
            $this->base($t);
            $t->string('supplier_ref');
            $t->string('recorded_by_id', 32);
            $this->member($t, 'recorded_by_id');
        });

        Schema::create('allocations', function (Blueprint $t) {
            $this->base($t);
            $t->string('shipment_id', 32);
            $t->string('product_id', 32);
            $t->string('warehouse_id', 32);
            $t->unsignedInteger('quantity');
            $this->link($t, 'shipment_id', 'import_shipments', true);
            $this->link($t, 'product_id', 'products');
            $this->link($t, 'warehouse_id', 'warehouses');
        });

        Schema::create('withdrawal_requests', function (Blueprint $t) {
            $this->base($t);
            $t->string('warehouse_id', 32);
            $t->string('product_id', 32);
            $t->unsignedInteger('quantity');
            $t->string('reason', 500);
            $t->mediumText('receipt_image');
            $t->string('requested_by_id', 32);
            $t->enum('status', ['PENDING', 'APPROVED', 'REJECTED'])->default('PENDING');
            $t->string('decided_by_id', 32)->nullable();
            $t->timestamp('decided_at')->nullable();
            $t->string('decision_note', 500)->nullable();
            $this->link($t, 'warehouse_id', 'warehouses');
            $this->link($t, 'product_id', 'products');
            $this->member($t, 'requested_by_id');
            $this->member($t, 'decided_by_id');
        });

        Schema::create('stock_transactions', function (Blueprint $t) {
            $this->base($t);
            $t->string('warehouse_id', 32);
            $t->string('product_id', 32);
            $t->enum('direction', ['IN', 'OUT']);
            $t->unsignedInteger('quantity');
            $t->string('reason', 500);
            $t->enum('source', ['MANUAL', 'ONLINE_ORDER', 'IMPORT', 'STAFF_REQUEST']);
            $t->string('recorded_by_id', 32)->nullable();
            $t->string('requested_by_id', 32)->nullable();
            $t->string('approved_by_id', 32)->nullable();
            $t->mediumText('receipt_image')->nullable();
            $t->string('request_id', 32)->nullable()->unique();
            $t->string('client_ref', 64)->nullable(); // stops offline retries recording twice
            $t->unique(['business_id', 'client_ref']);
            $t->index(['business_id', 'warehouse_id', 'created_at']);
            $this->link($t, 'warehouse_id', 'warehouses');
            $this->link($t, 'product_id', 'products');
            $this->link($t, 'request_id', 'withdrawal_requests');
            $this->member($t, 'recorded_by_id');
            $this->member($t, 'requested_by_id');
            $this->member($t, 'approved_by_id');
        });

        Schema::create('orders', function (Blueprint $t) {
            $this->base($t);
            $t->string('customer_name');
            $t->string('phone', 40);
            $t->string('email');
            $t->string('address', 500);
            $t->unsignedBigInteger('total');
            $t->enum('payment_status', ['PENDING', 'PAID', 'FAILED'])->default('PENDING');
            $t->enum('fulfillment_status', ['PAID', 'PREPARING', 'READY', 'COMPLETED'])->default('PAID');
            $t->string('paystack_ref')->nullable()->unique();
            $t->timestamp('reserved_until')->nullable();
            $t->boolean('stock_issue')->default(false);
        });

        Schema::create('order_items', function (Blueprint $t) {
            $this->base($t);
            $t->string('order_id', 32);
            $t->string('product_id', 32);
            $t->unsignedInteger('quantity');
            $t->unsignedBigInteger('price');
            $this->link($t, 'order_id', 'orders', true);
            $this->link($t, 'product_id', 'products');
        });

        Schema::create('reconciliations', function (Blueprint $t) {
            $this->base($t);
            $t->string('warehouse_id', 32);
            $t->string('product_id', 32);
            $t->unsignedInteger('system_qty');
            $t->unsignedInteger('counted_qty');
            $t->integer('variance');
            $t->string('note', 500);
            $t->string('recorded_by_id', 32);
            $this->link($t, 'warehouse_id', 'warehouses');
            $this->link($t, 'product_id', 'products');
            $this->member($t, 'recorded_by_id');
        });

        Schema::create('notifications', function (Blueprint $t) {
            $this->base($t);
            $t->string('type', 30);
            $t->string('message', 500);
            $t->boolean('read')->default(false);
            $t->string('target_user_id', 32)->nullable();
            $t->string('request_id', 32)->nullable();
            $this->member($t, 'target_user_id');
        });

        Schema::create('alerts', function (Blueprint $t) {
            $this->base($t);
            $t->enum('type', ['LOW_STOCK', 'UNUSUAL_WITHDRAWAL']);
            $t->string('message', 500);
            $t->string('warehouse_id', 32)->nullable();
            $t->string('product_id', 32)->nullable();
            $t->boolean('reviewed')->default(false);
            $this->link($t, 'warehouse_id', 'warehouses');
            $this->link($t, 'product_id', 'products');
        });
    }

    public function down(): void
    {
        foreach (['alerts', 'notifications', 'reconciliations', 'order_items', 'orders', 'stock_transactions',
            'withdrawal_requests', 'allocations', 'import_shipments', 'inventory', 'products', 'warehouse_staff', 'warehouses'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
