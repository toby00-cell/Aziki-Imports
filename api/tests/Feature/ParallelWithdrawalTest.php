<?php

namespace Tests\Feature;

use App\Models\Membership;
use App\Support\CurrentBusiness;
use App\Support\Stock;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Tests\StockFixtures;
use Tests\TestCase;
use Throwable;

/** Real simultaneous processes against MySQL: stock must never be taken twice. */
class ParallelWithdrawalTest extends TestCase
{
    use DatabaseMigrations, StockFixtures;

    public function test_simultaneous_withdrawals_never_oversell(): void
    {
        if (! function_exists('pcntl_fork') || ! function_exists('posix_kill')) {
            $this->markTestSkipped('This PHP cannot start parallel processes.');
        }
        $shop = $this->shop('Ada', 10);
        app(CurrentBusiness::class)->set(Membership::where('user_id', $shop->owner->id)->firstOrFail());
        DB::disconnect(); // each process must open its own connection

        $start = microtime(true) + 0.5;
        $children = [];
        for ($i = 0; $i < 8; $i++) {
            $pid = pcntl_fork();
            $this->assertNotSame(-1, $pid);
            if ($pid === 0) {
                try {
                    DB::reconnect();
                    time_sleep_until($start);
                    Stock::withdraw($shop->warehouse->id, $shop->product->id, 4, 'Parallel', $shop->owner->id);
                } catch (Throwable) {
                    // Losing the race is expected.
                } finally {
                    posix_kill(getmypid(), SIGKILL); // leave without running the test runner's shutdown
                }
            }
            $children[] = $pid;
        }
        foreach ($children as $pid) {
            pcntl_waitpid($pid, $status);
        }
        DB::reconnect();

        // 10 units, 8 attempts at 4 each: exactly two can succeed.
        $this->assertSame(2, DB::table('stock_transactions')->count());
        $this->assertSame(2, $this->units($shop));
    }
}
