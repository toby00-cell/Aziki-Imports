<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('personal_access_tokens', function (Blueprint $t) {
            $t->id();
            $t->string('tokenable_type');
            $t->string('tokenable_id', 32);
            $t->text('name');
            $t->string('token', 64)->unique();
            $t->text('abilities')->nullable();
            $t->timestamp('last_used_at')->nullable();
            $t->timestamp('expires_at')->nullable()->index();
            $t->timestamps();
            $t->index(['tokenable_type', 'tokenable_id']);
        });

        Schema::create('businesses', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('name');
            $t->string('slug')->unique();
            $t->string('currency', 3)->default('NGN');
            $t->timestamps();
        });

        Schema::create('memberships', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32);
            $t->string('user_id', 32);
            $t->enum('role', ['OWNER_ADMIN', 'MANAGER', 'STAFF']);
            $t->timestamps();
            $t->unique(['business_id', 'user_id']);
            $t->foreign('business_id')->references('id')->on('businesses')->cascadeOnDelete();
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::create('invites', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32);
            $t->string('email');
            $t->enum('role', ['MANAGER', 'STAFF']);
            $t->string('token_hash', 64)->unique();
            $t->json('warehouse_ids')->nullable();
            $t->timestamp('expires_at');
            $t->timestamp('accepted_at')->nullable();
            $t->timestamps();
            $t->foreign('business_id')->references('id')->on('businesses')->cascadeOnDelete();
        });

        Schema::create('trusted_devices', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('user_id', 32);
            $t->string('device_hash', 64);
            $t->timestamps();
            $t->unique(['user_id', 'device_hash']);
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::create('login_challenges', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('user_id', 32);
            $t->string('code_hash', 64);
            $t->string('device_hash', 64);
            $t->unsignedTinyInteger('attempts')->default(0);
            $t->timestamp('expires_at');
            $t->timestamps();
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        foreach (['login_challenges', 'trusted_devices', 'invites', 'memberships', 'businesses', 'personal_access_tokens'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
