<?php

namespace Tests\Feature;

use App\Models\Invite;
use App\Models\Membership;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\OrderFixtures;
use Tests\TestCase;

class TeamTest extends TestCase
{
    use OrderFixtures, RefreshDatabase;

    private function invite(object $shop, string $email = 'new@example.com', string $role = 'STAFF'): void
    {
        $this->asUser($shop->owner)->postJson('/api/invites', ['email' => $email, 'role' => $role, 'warehouseIds' => []])->assertCreated();
    }

    public function test_pending_invitations_are_listed_and_can_be_cancelled(): void
    {
        $shop = $this->shop();
        $this->invite($shop);
        $this->invite($shop, 'boss@example.com', 'MANAGER');

        $list = $this->asUser($shop->owner)->getJson('/api/invites')->assertOk()->json();
        $this->assertEqualsCanonicalizing(['new@example.com', 'boss@example.com'], array_column($list, 'email'));

        $this->asUser($shop->owner)->deleteJson('/api/invites/'.$list[0]['id'])->assertOk();
        $this->assertCount(1, $this->asUser($shop->owner)->getJson('/api/invites')->json());

        Invite::withoutGlobalScope('business')->update(['expires_at' => now()->subMinute()]);
        $this->assertSame([], $this->asUser($shop->owner)->getJson('/api/invites')->json());
    }

    public function test_a_manager_cannot_cancel_a_manager_invitation_and_staff_see_no_invitations(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');
        $this->invite($shop, 'boss@example.com', 'MANAGER');
        $id = $this->asUser($shop->owner)->getJson('/api/invites')->json('0.id');

        $this->asUser($manager)->deleteJson("/api/invites/$id")->assertForbidden();
        $this->asUser($shop->staff)->getJson('/api/invites')->assertForbidden();
    }

    public function test_only_the_owner_changes_roles_and_assignments_follow(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');

        $this->asUser($manager)->putJson("/api/staff/{$shop->staff->id}/role", ['role' => 'MANAGER'])->assertForbidden();

        $this->asUser($shop->owner)->putJson("/api/staff/{$shop->staff->id}/role", ['role' => 'MANAGER'])->assertOk();
        $this->assertSame('MANAGER', Membership::where('user_id', $shop->staff->id)->value('role'));
        $this->assertSame(0, DB::table('warehouse_staff')->where('user_id', $shop->staff->id)->count());

        $this->asUser($shop->owner)->putJson("/api/staff/{$shop->staff->id}/role", ['role' => 'STAFF', 'warehouseIds' => [$shop->warehouse->id]])->assertOk();
        $this->assertSame('STAFF', Membership::where('user_id', $shop->staff->id)->value('role'));
        $this->assertSame(1, DB::table('warehouse_staff')->where('user_id', $shop->staff->id)->count());
    }

    public function test_the_owner_role_and_other_businesses_people_are_out_of_reach(): void
    {
        $a = $this->shop('Ada');
        $b = $this->shop('Bola');

        $this->asUser($a->owner)->putJson("/api/staff/{$a->owner->id}/role", ['role' => 'STAFF'])->assertForbidden();
        $this->asUser($a->owner)->putJson("/api/staff/{$b->staff->id}/role", ['role' => 'MANAGER'])->assertStatus(404);
        $this->asUser($a->owner)->putJson("/api/staff/{$a->staff->id}/role", ['role' => 'STAFF', 'warehouseIds' => [$b->warehouse->id]])->assertStatus(422);
        $this->asUser($a->owner)->putJson("/api/staff/{$a->staff->id}/role", ['role' => 'OWNER_ADMIN'])->assertStatus(422);
    }

    public function test_the_team_list_says_when_each_person_was_last_active(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');
        $this->asUser($manager)->postJson('/api/invoices', ['customerName' => 'X', 'send' => true, 'payment' => ['method' => 'CASH'],
            'lines' => [['productId' => $shop->product->id, 'quantity' => 1, 'unitPrice' => 5000]]])->assertCreated();

        $rows = collect($this->asUser($shop->owner)->getJson('/api/staff')->assertOk()->json())->keyBy('id');
        $this->assertNotNull($rows[$manager->id]['lastActiveAt']);
        $this->assertNull($rows[$shop->staff->id]['lastActiveAt']);
    }
}
