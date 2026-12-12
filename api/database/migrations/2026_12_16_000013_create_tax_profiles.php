<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tax_profiles', function (Blueprint $t) {
            $t->string('business_id', 32)->primary();
            $t->string('structure', 10);                       // SOLE (business name, own return) or COMPANY
            $t->boolean('vat_registered')->default(false);
            $t->boolean('pays_staff')->default(false);
            $t->boolean('withholds')->default(false);          // holds back tax when paying suppliers
            $t->unsignedTinyInteger('year_end_month')->default(12);
            $t->json('checks')->nullable();                    // {"registered": "2026-12-10", "vat:2026-11": "2026-12-18"}
            $t->json('reminded')->nullable();                  // {"vat:2026-11:soon": "2026-12-17"}
            $t->timestamps();
            $t->foreign('business_id')->references('id')->on('businesses');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tax_profiles');
    }
};
