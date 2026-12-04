<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    // No seeded accounts: businesses are created through sign up, so no
    // password is ever stored in the repository.
    public function run(): void {}
}
