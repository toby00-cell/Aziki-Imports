<?php

namespace App\Console\Commands;

use App\Models\Subscription;
use App\Support\Billing;
use Illuminate\Console\Command;

class RenewSubscriptions extends Command
{
    protected $signature = 'billing:renew';

    protected $description = 'Renew plans that end within a day, retry failed ones, and send reminders';

    public function handle(): int
    {
        $due = Subscription::where('auto_renew', true)->whereNotNull('authorization_code')->whereIn('status', ['ACTIVE', 'PAST_DUE'])
            ->where('current_period_end', '<=', now()->addDay())->pluck('id');

        foreach ($due as $id) {
            try {
                Billing::renew($id);
            } catch (\Throwable $e) {
                report($e); // one business failing must not stop the rest
            }
        }
        Billing::remind();
        $this->info("Checked {$due->count()} plans.");

        return self::SUCCESS;
    }
}
