<?php

namespace Tests\Feature;

use App\Models\Business;
use App\Models\Invite;
use App\Models\LoginChallenge;
use App\Models\Membership;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\LoginCodes;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;
use Tests\TestCase;

class FoundationTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{User, Business, Warehouse} */
    private function business(string $name): array
    {
        $user = User::create(['name' => $name, 'email' => Str::lower($name).'@example.com', 'password' => 'long-test-password']);
        $business = Business::create(['name' => $name, 'slug' => Str::lower($name)]);
        Membership::create(['business_id' => $business->id, 'user_id' => $user->id, 'role' => 'OWNER_ADMIN']);
        $warehouse = Warehouse::create(['business_id' => $business->id, 'name' => "$name store", 'location' => 'Abuja']);

        return [$user, $business, $warehouse];
    }

    private function staff(Business $business): User
    {
        $user = User::create(['name' => 'Staff', 'email' => Str::random(8).'@example.com', 'password' => 'long-test-password']);
        Membership::create(['business_id' => $business->id, 'user_id' => $user->id, 'role' => 'STAFF']);

        return $user;
    }

    private function asUser(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('t')->plainTextToken);
    }

    public function test_a_business_sees_only_its_own_warehouses(): void
    {
        [$ada, , $mine] = $this->business('Ada');
        [, , $theirs] = $this->business('Bola');

        $this->asUser($ada)->getJson('/api/warehouses')->assertOk()->assertJsonCount(1)->assertJsonPath('0.id', $mine->id);
        $this->asUser($ada)->getJson("/api/warehouses/{$theirs->id}/inventory")->assertNotFound();
    }

    public function test_signed_out_requests_are_rejected_without_a_redirect(): void
    {
        $this->get('/api/warehouses')->assertUnauthorized()->assertJsonStructure(['error']);
    }

    public function test_business_header_cannot_grant_access(): void
    {
        [$ada] = $this->business('Ada');
        [, $other] = $this->business('Bola');

        $this->asUser($ada)->withHeader('X-Business-Id', $other->id)->getJson('/api/warehouses')->assertForbidden();
    }

    public function test_cannot_assign_another_business_warehouse(): void
    {
        [$ada, $business] = $this->business('Ada');
        [, , $theirs] = $this->business('Bola');
        $staff = $this->staff($business);

        $this->asUser($ada)->putJson("/api/staff/{$staff->id}/warehouses", ['warehouseIds' => [$theirs->id]])->assertStatus(422);
    }

    public function test_cannot_manage_another_business_staff(): void
    {
        [$ada] = $this->business('Ada');
        [, $other] = $this->business('Bola');
        $staff = $this->staff($other);

        $this->asUser($ada)->deleteJson("/api/staff/{$staff->id}")->assertNotFound();
        $this->asUser($ada)->getJson('/api/staff')->assertOk()->assertJsonCount(0);
    }

    public function test_database_refuses_cross_business_links(): void
    {
        [, $business] = $this->business('Ada');
        [, , $theirs] = $this->business('Bola');
        $staff = $this->staff($business);

        $this->expectException(QueryException::class);
        DB::table('warehouse_staff')->insert(['business_id' => $business->id, 'user_id' => $staff->id, 'warehouse_id' => $theirs->id]);
    }

    public function test_queries_without_a_business_fail_closed(): void
    {
        $this->expectException(RuntimeException::class);
        Warehouse::all();
    }

    public function test_staff_see_assigned_warehouses_only_and_cannot_manage(): void
    {
        [, $business, $first] = $this->business('Ada');
        Warehouse::create(['business_id' => $business->id, 'name' => 'Second', 'location' => 'Lagos']);
        $staff = $this->staff($business);
        DB::table('warehouse_staff')->insert(['business_id' => $business->id, 'user_id' => $staff->id, 'warehouse_id' => $first->id]);

        $this->asUser($staff)->getJson('/api/warehouses')->assertJsonCount(1);
        $this->asUser($staff)->postJson('/api/warehouses', ['name' => 'x', 'location' => 'y'])->assertForbidden();
        $this->asUser($staff)->getJson('/api/staff')->assertForbidden();
    }

    public function test_register_then_verify_code(): void
    {
        Mail::fake();
        $res = $this->postJson('/api/auth/register', [
            'name' => 'Toby', 'businessName' => 'Shop', 'email' => 'New@Example.com',
            'password' => 'long-test-password', 'deviceId' => 'device-1',
        ])->assertCreated()->assertJsonMissingPath('devCode')->assertJsonMissingPath('token');

        // Mail is faked, so set a known code on the stored challenge.
        LoginChallenge::query()->update(['code_hash' => LoginCodes::hash('123456')]);

        $this->postJson('/api/auth/verify-code', ['challengeId' => $res->json('challengeId'), 'code' => '123456', 'deviceId' => 'device-1'])
            ->assertOk()->assertJsonPath('user.role', 'OWNER_ADMIN')->assertJsonStructure(['token'])->assertJsonMissingPath('user.password');
    }

    public function test_code_locks_after_five_wrong_tries(): void
    {
        Mail::fake();
        [$ada] = $this->business('Ada');
        $id = $this->postJson('/api/auth/start-login', ['email' => $ada->email, 'password' => 'long-test-password', 'deviceId' => 'd'])->json('challengeId');
        LoginChallenge::query()->update(['code_hash' => LoginCodes::hash('123456')]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/verify-code', ['challengeId' => $id, 'code' => '000000', 'deviceId' => 'd'])->assertUnauthorized();
        }
        $this->postJson('/api/auth/verify-code', ['challengeId' => $id, 'code' => '123456', 'deviceId' => 'd'])->assertUnauthorized();
    }

    public function test_accepting_an_invite_cannot_take_over_an_account(): void
    {
        [$ada] = $this->business('Ada');
        [, $other] = $this->business('Bola');
        Invite::create(['business_id' => $other->id, 'email' => $ada->email, 'role' => 'STAFF', 'warehouse_ids' => [],
            'token_hash' => hash('sha256', 'tok'), 'expires_at' => now()->addDay()]);

        $this->postJson('/api/invites/accept', ['token' => 'tok', 'name' => 'x', 'password' => 'a-different-password'])->assertUnauthorized();
        $this->postJson('/api/invites/accept', ['token' => 'tok', 'name' => 'x', 'password' => 'long-test-password'])->assertOk();
        $this->postJson('/api/invites/accept', ['token' => 'tok', 'name' => 'x', 'password' => 'long-test-password'])->assertStatus(410);
    }
}
