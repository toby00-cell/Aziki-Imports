<?php

namespace App\Console\Commands;

use App\Support\Finance;
use App\Support\Tax;
use App\Support\Monitor;
use Illuminate\Console\Command;

class MonitorTick extends Command
{
    protected $signature = 'monitor:tick';

    protected $description = 'Write the daily summaries that are due and clear activity older than 90 days';

    public function handle(): int
    {
        Monitor::dailySummaries();
        Finance::cashWarnings();
        Tax::reminders();
        if (now()->minute < 15 && now()->hour === 3) {
            $this->info('Cleared '.Monitor::prune().' old entries.');
        }

        return self::SUCCESS;
    }
}
