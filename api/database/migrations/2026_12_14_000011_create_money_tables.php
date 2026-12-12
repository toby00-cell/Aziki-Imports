<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Expenses, bills still to pay (suppliers, rent) and the figures the cash forecast starts from. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bills', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32);
            $t->string('payee', 120);
            $t->string('description', 200)->nullable();
            $t->string('kind', 10);                          // SUPPLIER, RENT, OTHER
            $t->unsignedBigInteger('amount');                // kobo still to pay
            $t->date('due_on');                              // for a repeating bill, the next one due
            $t->string('repeat', 8)->nullable();             // WEEKLY, MONTHLY, YEARLY
            $t->unsignedTinyInteger('anchor_day')->nullable(); // day of the month a monthly or yearly bill falls on
            $t->date('paid_on')->nullable();                 // set once a one-off bill is settled
            $t->timestamps();
            $t->unique(['business_id', 'id']);
            $t->foreign('business_id')->references('id')->on('businesses');
            $t->index(['business_id', 'paid_on', 'due_on']);
        });

        Schema::create('expenses', function (Blueprint $t) {
            $t->string('id', 32)->primary();
            $t->string('business_id', 32);
            $t->date('spent_on');
            $t->unsignedBigInteger('amount');                // kobo
            $t->string('category', 12);
            $t->string('payee', 120)->nullable();
            $t->string('note', 300)->nullable();
            $t->string('bill_id', 32)->nullable();           // set when it came from paying a bill
            $t->string('recorded_by_id', 32)->nullable();
            $t->timestamps();
            $t->unique(['business_id', 'id']);
            $t->foreign('business_id')->references('id')->on('businesses');
            $t->index(['business_id', 'spent_on']);
            $t->index(['business_id', 'bill_id']);
        });

        Schema::create('money_settings', function (Blueprint $t) {
            $t->string('business_id', 32)->primary();
            $t->unsignedBigInteger('cash_on_hand')->nullable(); // kobo, as the owner last typed it
            $t->date('cash_as_of')->nullable();
            $t->unsignedBigInteger('min_cash')->default(0);     // warn when the forecast goes below this
            $t->timestamp('warned_at')->nullable();
            $t->timestamps();
            $t->foreign('business_id')->references('id')->on('businesses');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('money_settings');
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('bills');
    }
};
