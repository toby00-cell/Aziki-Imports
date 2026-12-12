<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stock_transactions', fn (Blueprint $t) => $t->index(['business_id', 'created_at'], 'stock_transactions_business_time'));
    }

    public function down(): void
    {
        Schema::table('stock_transactions', fn (Blueprint $t) => $t->dropIndex('stock_transactions_business_time'));
    }
};
