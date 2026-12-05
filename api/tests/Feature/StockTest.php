<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\StockFixtures;
use Tests\TestCase;

class StockTest extends TestCase
{
    use RefreshDatabase, StockFixtures;

    private const RECEIPT = 'data:image/png;base64,AAAA';

    private function asUser($user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    private function line(object $shop, array $extra = []): array
    {
        return $extra + ['warehouseId' => $shop->warehouse->id, 'productId' => $shop->product->id, 'quantity' => 4, 'reason' => 'Sold'];
    }

    private function submit(object $shop, int $quantity = 4): string
    {
        return $this->asUser($shop->staff)->postJson('/api/requests', $this->line($shop, ['quantity' => $quantity, 'receiptImage' => self::RECEIPT]))
            ->assertCreated()->json('id');
    }

    public function test_products_stay_inside_their_business_and_hide_cost_from_staff(): void
    {
        $ada = $this->shop('Ada');
        $bola = $this->shop('Bola');

        $this->asUser($ada->owner)->getJson('/api/products')->assertOk()->assertJsonCount(1)->assertJsonPath('0.costPrice', 4000);
        $this->asUser($ada->staff)->getJson('/api/products')->assertOk()->assertJsonMissingPath('0.costPrice');
        $body = ['name' => 'x', 'category' => 'y', 'price' => 1];
        $this->asUser($ada->owner)->putJson("/api/products/{$bola->product->id}", $body)->assertNotFound();
        $this->asUser($ada->owner)->deleteJson("/api/products/{$bola->product->id}")->assertNotFound();
        $this->asUser($ada->staff)->postJson('/api/products', $body)->assertForbidden();
    }

    public function test_product_create_update_and_delete(): void
    {
        $ada = $this->shop();
        $id = $this->asUser($ada->owner)->postJson('/api/products', ['name' => 'Beans', 'category' => 'Food', 'price' => 900, 'sku' => 'B1'])
            ->assertCreated()->assertJsonPath('unit', 'pc')->assertJsonPath('lowStockThreshold', 100)->json('id');
        $this->asUser($ada->owner)->postJson('/api/products', ['name' => 'Other', 'category' => 'Food', 'price' => 1, 'sku' => 'B1'])->assertStatus(422);
        $this->asUser($ada->owner)->postJson('/api/products', ['name' => 'Bad', 'category' => 'Food', 'price' => -5])->assertStatus(422);
        $this->asUser($ada->owner)->putJson("/api/products/$id", ['name' => 'Brown beans', 'category' => 'Food', 'price' => 950])
            ->assertOk()->assertJsonPath('sku', 'B1');
        $this->asUser($ada->owner)->deleteJson("/api/products/$id")->assertOk();
    }

    public function test_product_with_history_cannot_be_deleted(): void
    {
        $ada = $this->shop();
        $this->asUser($ada->owner)->postJson('/api/transactions/withdrawals', $this->line($ada))->assertCreated();
        $this->asUser($ada->owner)->deleteJson("/api/products/{$ada->product->id}")->assertStatus(409);
    }

    public function test_withdrawal_rules(): void
    {
        $ada = $this->shop();
        $url = '/api/transactions/withdrawals';

        foreach ([-3, 0, 1.5, '4'] as $bad) {
            $this->asUser($ada->owner)->postJson($url, $this->line($ada, ['quantity' => $bad]))->assertStatus(422);
        }
        $this->asUser($ada->staff)->postJson($url, $this->line($ada))->assertForbidden();
        $this->asUser($ada->owner)->postJson($url, $this->line($ada, ['quantity' => 11]))->assertStatus(409);
        $this->assertSame(10, $this->units($ada));
        $this->asUser($ada->owner)->postJson($url, $this->line($ada))->assertCreated()->assertJsonPath('newLevel', 6);
        $this->assertSame(6, $this->units($ada));
    }

    public function test_cannot_move_another_business_stock(): void
    {
        $ada = $this->shop('Ada');
        $bola = $this->shop('Bola');

        $this->asUser($ada->owner)->postJson('/api/transactions/withdrawals', $this->line($bola))->assertStatus(422);
        $this->asUser($ada->owner)->postJson('/api/transactions/imports', ['supplierRef' => 'S', 'allocations' => [
            ['warehouseId' => $ada->warehouse->id, 'productId' => $bola->product->id, 'quantity' => 1],
        ]])->assertStatus(422);
        $this->asUser($ada->owner)->getJson("/api/transactions/current-stock?warehouseId={$bola->warehouse->id}&productId={$bola->product->id}")->assertForbidden();
        $this->assertSame(10, $this->units($bola));
    }

    public function test_a_repeated_offline_entry_is_recorded_once(): void
    {
        $ada = $this->shop();
        $body = $this->line($ada, ['clientRef' => 'phone-1']);

        $this->asUser($ada->owner)->postJson('/api/transactions/withdrawals', $body)->assertCreated();
        $this->asUser($ada->owner)->postJson('/api/transactions/withdrawals', $body)->assertOk()->assertJsonPath('newLevel', 6);
        $this->asUser($ada->owner)->postJson('/api/transactions/withdrawals', ['quantity' => 1] + $body)->assertStatus(409);
        $this->assertSame(1, DB::table('stock_transactions')->count());
    }

    public function test_import_adds_stock_and_logs_each_allocation(): void
    {
        $ada = $this->shop();
        $row = ['warehouseId' => $ada->warehouse->id, 'productId' => $ada->product->id, 'quantity' => 5];

        $this->asUser($ada->owner)->postJson('/api/transactions/imports', ['supplierRef' => 'SH-1', 'allocations' => [$row, $row]])->assertCreated();
        $this->assertSame(20, $this->units($ada));
        $this->asUser($ada->owner)->getJson('/api/transactions?q=SH-1')->assertOk()->assertJsonCount(2)
            ->assertJsonPath('0.source', 'IMPORT')->assertJsonMissingPath('0.recordedBy.password');
    }

    public function test_staff_only_see_their_warehouses_history(): void
    {
        $ada = $this->shop();
        $this->asUser($ada->owner)->postJson('/api/transactions/withdrawals', $this->line($ada))->assertCreated();
        DB::table('warehouse_staff')->where('user_id', $ada->staff->id)->delete();

        $this->asUser($ada->staff)->getJson('/api/transactions')->assertOk()->assertJsonCount(0);
        $this->asUser($ada->staff)->getJson("/api/transactions?warehouseId={$ada->warehouse->id}")->assertForbidden();
        $this->asUser($ada->staff)->postJson('/api/requests', $this->line($ada, ['receiptImage' => self::RECEIPT]))->assertForbidden();
    }

    public function test_request_is_approved_once(): void
    {
        $ada = $this->shop();
        $this->asUser($ada->owner)->postJson('/api/requests', $this->line($ada, ['receiptImage' => self::RECEIPT]))->assertForbidden();
        $id = $this->submit($ada);
        $this->assertSame(10, $this->units($ada));

        $this->asUser($ada->staff)->postJson("/api/requests/$id/approve")->assertForbidden();
        $this->asUser($ada->owner)->postJson("/api/requests/$id/approve")->assertOk()->assertJsonPath('newLevel', 6);
        $this->asUser($ada->owner)->postJson("/api/requests/$id/approve")->assertStatus(409);
        $this->asUser($ada->owner)->postJson("/api/requests/$id/reject")->assertStatus(409);
        $this->assertSame(6, $this->units($ada));
        $this->asUser($ada->staff)->getJson('/api/notifications')->assertJsonCount(1)->assertJsonPath('0.type', 'REQUEST_APPROVED');
    }

    public function test_request_stays_pending_when_stock_is_short(): void
    {
        $ada = $this->shop();
        $id = $this->submit($ada, 20);

        $this->asUser($ada->owner)->postJson("/api/requests/$id/approve")->assertStatus(409);
        $this->asUser($ada->owner)->getJson('/api/requests/pending')->assertJsonCount(1);
        $this->asUser($ada->owner)->postJson("/api/requests/$id/reject", ['note' => 'Short'])->assertOk();
        $this->asUser($ada->staff)->getJson('/api/requests/mine')->assertJsonPath('0.status', 'REJECTED')->assertJsonPath('0.decisionNote', 'Short');
    }

    public function test_requests_and_notifications_stay_inside_their_business(): void
    {
        $ada = $this->shop('Ada');
        $bola = $this->shop('Bola');
        $id = $this->submit($bola);
        $note = DB::table('notifications')->value('id');

        $this->asUser($ada->owner)->getJson('/api/requests')->assertJsonCount(0);
        $this->asUser($ada->owner)->postJson("/api/requests/$id/approve")->assertNotFound();
        $this->asUser($ada->owner)->getJson('/api/notifications')->assertJsonCount(0);
        $this->asUser($ada->owner)->postJson("/api/notifications/$note/read")->assertNotFound();
        $this->asUser($bola->staff)->postJson("/api/notifications/$note/read")->assertNotFound();
        $this->asUser($bola->owner)->postJson("/api/notifications/$note/read")->assertOk();
    }

    public function test_reconciliation_corrects_stock_and_logs_the_difference(): void
    {
        $ada = $this->shop();
        $body = ['warehouseId' => $ada->warehouse->id, 'productId' => $ada->product->id, 'countedQty' => 7];

        $this->asUser($ada->owner)->postJson('/api/reconciliation', $body)->assertCreated()
            ->assertJsonPath('systemQty', 10)->assertJsonPath('variance', -3);
        $this->assertSame(7, $this->units($ada));
        $this->asUser($ada->owner)->getJson('/api/transactions')->assertJsonCount(1)->assertJsonPath('0.direction', 'OUT')->assertJsonPath('0.quantity', 3);
        $this->asUser($ada->staff)->postJson('/api/reconciliation', $body)->assertForbidden();
    }

    public function test_low_stock_and_unusual_withdrawals_raise_alerts(): void
    {
        $ada = $this->shop('Ada', 100, 80);
        $url = '/api/transactions/withdrawals';
        foreach ([2, 2, 2, 20] as $quantity) {
            $this->asUser($ada->owner)->postJson($url, $this->line($ada, ['quantity' => $quantity]))->assertCreated();
        }

        $types = $this->asUser($ada->owner)->getJson('/api/alerts')->assertOk()->json('*.type');
        $this->assertEqualsCanonicalizing(['LOW_STOCK', 'UNUSUAL_WITHDRAWAL'], $types);
        $id = DB::table('alerts')->value('id');
        $this->asUser($ada->staff)->postJson("/api/alerts/$id/review")->assertForbidden();
        $this->asUser($ada->owner)->postJson("/api/alerts/$id/review")->assertOk();
    }
}
