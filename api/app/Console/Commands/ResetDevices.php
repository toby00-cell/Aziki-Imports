<?php

namespace App\Console\Commands;

use App\Models\TrustedDevice;
use App\Models\User;
use Illuminate\Console\Command;

class ResetDevices extends Command
{
    protected $signature = 'stockwise:reset-devices {email}';

    protected $description = 'Unlock an owner who changed device: forget trusted devices and sign them out';

    public function handle(): int
    {
        $user = User::where('email', strtolower($this->argument('email')))->first();
        if (! $user) {
            $this->error('No such user');

            return self::FAILURE;
        }
        TrustedDevice::where('user_id', $user->id)->delete();
        $user->tokens()->delete();
        $user->forceFill(['owner_device_hash' => null])->save();
        $this->info('Devices reset');

        return self::SUCCESS;
    }
}
