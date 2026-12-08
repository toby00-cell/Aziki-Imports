<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** WhatsApp on the store pages becomes an option, off unless the seller turns it on. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_sites', function (Blueprint $t) {
            $t->boolean('whatsapp_enabled')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('store_sites', function (Blueprint $t) {
            $t->dropColumn('whatsapp_enabled');
        });
    }
};
