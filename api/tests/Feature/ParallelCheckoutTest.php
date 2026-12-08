<?php

namespace Tests\Feature;

use App\Support\Checkout;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\OrderFixtures;
use Tests\TestCase;
use Throwable;

/** Eight shoppers pressing "Place order" at the same moment for the last two units. */
class ParallelCheckoutTest extends TestCase
{
    use DatabaseMigrations, OrderFixtures;

    public function test_simultaneous_checkouts_never_oversell(): void
    {
        if (! function_exists('pcntl_fork') || ! function_exists('posix_kill')) {
            $this->markTestSkipped('This PHP cannot start parallel processes.');
        }
        $shop = $this->selling(2);
        DB::disconnect();

        $start = microtime(true) + 0.5;
        $children = [];
        for ($i = 0; $i < 8; $i++) {
            $pid = pcntl_fork();
            $this->assertNotSame(-1, $pid);
            if ($pid === 0) {
                try {
                    DB::reconnect();
                    time_sleep_until($start);
                    Checkout::place($shop->site, [$shop->product->id => 1], ['name' => 'Buyer', 'phone' => "0801000000{$i}",
                        'email' => null, 'address' => null, 'note' => null, 'delivery_area_id' => null,
                        'payment_method' => 'ON_DELIVERY', 'client_key' => Str::random(32)]);
                } catch (Throwable) {
                    // Losing the race is expected.
                } finally {
                    posix_kill(getmypid(), SIGKILL);
                }
            }
            $children[] = $pid;
        }
        foreach ($children as $pid) {
            pcntl_waitpid($pid, $status);
        }
        DB::reconnect();

        $this->assertSame(2, DB::table('orders')->count());
        $this->assertSame(2, (int) DB::table('order_items')->sum('quantity'));
    }
}
