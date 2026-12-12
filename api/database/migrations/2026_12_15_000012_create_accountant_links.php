<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('accountant_links', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32);
            $t->string('label', 80);                          // who it is for; "_print" marks a short-lived link made to print a report
            $t->char('token_hash', 64)->unique();             // sha256 of the link's secret: the secret itself is shown once
            $t->timestamp('expires_at')->nullable();
            $t->timestamp('revoked_at')->nullable();
            $t->timestamp('last_viewed_at')->nullable();
            $t->unsignedInteger('views')->default(0);
            $t->string('created_by_id', 32)->nullable();
            $t->timestamps();
            $t->unique(['business_id', 'id']);
            $t->foreign('business_id')->references('id')->on('businesses');
            $t->index(['business_id', 'revoked_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('accountant_links');
    }
};
