<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('businesses', fn (Blueprint $t) => $t->string('business_type', 20)->nullable());
        Schema::table('products', function (Blueprint $t) {
            $t->date('expires_on')->nullable();
            $t->index(['business_id', 'expires_on']);
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $t) {
            $t->dropIndex(['business_id', 'expires_on']);
            $t->dropColumn('expires_on');
        });
        Schema::table('businesses', fn (Blueprint $t) => $t->dropColumn('business_type'));
    }
};
