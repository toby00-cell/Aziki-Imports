<?php

namespace Tests\Feature;

use App\Models\BillingPayment;
use App\Models\Business;
use App\Models\Notification;
use App\Models\Referral;
use App\Models\Subscription;
use App\Support\Referrals;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\OrderFixtures;
use Tests\TestCase;

class ReferralTest extends TestCase
{
    use OrderFixtures, RefreshDatabase;

    private array $verify = [];

    protected function setUp(): void
    {
        parent::setUp();
        config(['stockwise.paystack_secret' => 'sk_test_x']);
        Http::fake([
            'api.paystack.co/transaction/initialize' => Http::response(['status' => true, 'data' => ['authorization_url' => 'https://checkout.paystack.com/plan']]),
            'api.paystack.co/transaction/verify/*' => fn () => Http::response(['status' => true, 'data' => $this->verify]),
        ]);
    }

    private function pay(object $shop, string $plan = 'STARTER'): void
    {
        $this->asUser($shop->owner)->postJson('/api/billing/checkout', ['plan' => $plan, 'interval' => 'MONTHLY'])->assertOk();
        $payment = BillingPayment::where('business_id', $shop->business->id)->orderByDesc('id')->firstOrFail();
        $this->verify = ['status' => 'success', 'currency' => 'NGN', 'amount' => $payment->amount, 'customer' => ['email' => $shop->owner->email],
            'authorization' => ['reusable' => false]];
        $this->asUser($shop->owner)->postJson('/api/billing/confirm', ['reference' => $payment->reference])->assertOk();
    }

    private function sub(object $shop): Subscription
    {
        return Subscription::where('business_id', $shop->business->id)->firstOrFail();
    }

    private function referred(object $referrer, string $name = 'Bola'): object
    {
        $shop = $this->shop($name);
        Referrals::attach($shop->business->id, Referrals::codeFor($referrer->business->id));

        return $shop;
    }

    public function test_every_business_has_one_stable_code_and_a_link(): void
    {
        $shop = $this->shop();
        $first = $this->asUser($shop->owner)->getJson('/api/referral')->assertOk()->json();
        $again = $this->asUser($shop->owner)->getJson('/api/referral')->json();

        $this->assertMatchesRegularExpression('/^[A-HJ-NP-Z2-9]{8}$/', $first['code']);
        $this->assertSame($first['code'], $again['code']);
        $this->assertStringContainsString('/register?ref='.$first['code'], $first['link']);
        $this->assertSame([0, 0, 0], [$first['joined'], $first['rewarded'], $first['daysEarned']]);
        $this->assertNotSame($first['code'], Referrals::codeFor($this->shop('Bola')->business->id));
    }

    public function test_only_the_owner_sees_the_page(): void
    {
        $shop = $this->shop();
        $manager = $this->member($shop->business, 'MANAGER');
        $this->asUser($manager)->getJson('/api/referral')->assertForbidden();
        $this->asUser($shop->staff)->getJson('/api/referral')->assertForbidden();
    }

    public function test_signing_up_with_a_code_links_the_two_and_a_bad_code_is_ignored(): void
    {
        Mail::fake();
        $referrer = $this->shop('Ada');
        $code = Referrals::codeFor($referrer->business->id);

        $this->postJson('/api/auth/register', ['name' => 'Bola', 'businessName' => 'Bola Stores', 'email' => 'bola@example.com',
            'password' => 'long-test-password', 'deviceId' => 'd1', 'ref' => ' '.strtolower(substr($code, 0, 4)).'-'.strtolower(substr($code, 4)).' '])->assertCreated();
        $this->postJson('/api/auth/register', ['name' => 'Chi', 'businessName' => 'Chi Shop', 'email' => 'chi@example.com',
            'password' => 'long-test-password', 'deviceId' => 'd2', 'ref' => 'NOSUCH99'])->assertCreated();

        $referral = Referral::firstOrFail();
        $this->assertSame($referrer->business->id, $referral->referrer_business_id);
        $this->assertSame('JOINED', $referral->status);
        $this->assertSame(1, Referral::count());
        $this->assertSame($referral->referrer_business_id, Business::where('name', 'Bola Stores')->value('referred_by_business_id'));
        $this->assertNull(Business::where('name', 'Chi Shop')->value('referred_by_business_id'));
        $this->assertSame(1, Notification::withoutGlobalScope('business')->where('business_id', $referrer->business->id)->where('target_user_id', $referrer->owner->id)->count());
    }

    public function test_a_long_or_odd_code_never_blocks_a_sign_up(): void
    {
        Mail::fake();
        $this->postJson('/api/auth/register', ['name' => 'Bola', 'businessName' => 'Bola Stores', 'email' => 'bola@example.com',
            'password' => 'long-test-password', 'deviceId' => 'd1', 'ref' => 'https://app.example.com/register?ref='.str_repeat('X', 300)])->assertCreated();
        $this->postJson('/api/auth/register', ['name' => 'Chi', 'businessName' => 'Chi Shop', 'email' => 'chi@example.com',
            'password' => 'long-test-password', 'deviceId' => 'd2', 'ref' => ['x']])->assertCreated();
        $this->assertSame(0, Referral::count());
    }

    public function test_a_referrer_in_grace_keeps_the_plan_they_have(): void
    {
        $a = $this->shop('Ada');
        Subscription::where('business_id', $a->business->id)->update(['plan' => 'BUSINESS', 'interval' => 'MONTHLY', 'status' => 'PAST_DUE',
            'current_period_end' => now()->subDay(), 'grace_ends_at' => now()->addDays(2), 'trial_ends_at' => null]);
        $b = $this->referred($a);

        $this->pay($b);

        $sub = $this->sub($a)->fresh();
        $this->assertSame(['BUSINESS', 'ACTIVE'], [$sub->plan, $sub->status]);
        $this->assertNull($sub->grace_ends_at);
        $this->assertTrue($sub->current_period_end->between(now()->addDays(29), now()->addDays(31)));
    }

    public function test_a_sign_up_alone_earns_nothing(): void
    {
        $a = $this->shop('Ada');
        $before = $this->sub($a)->trial_ends_at;
        $this->referred($a);
        $this->assertTrue($before->equalTo($this->sub($a)->fresh()->trial_ends_at));
    }

    public function test_the_first_paid_plan_gives_both_sides_days_and_only_once(): void
    {
        $a = $this->shop('Ada');
        $b = $this->referred($a);
        $trialEnd = $this->sub($a)->trial_ends_at->copy();

        $this->pay($b);
        $paidEnd = $this->sub($b)->current_period_end->copy();
        $this->assertTrue($paidEnd->greaterThan(now()->addDays(55)), 'a month paid plus 30 days'); // 1 month + 30 days
        $this->assertTrue($this->sub($a)->fresh()->trial_ends_at->equalTo($trialEnd->addDays(30)));
        $this->assertSame(['REWARDED', 30, 30], [($r = Referral::firstOrFail())->status, $r->referrer_days, $r->referred_days]);

        $this->pay($b); // paying again adds only the month
        $this->assertTrue($this->sub($b)->fresh()->current_period_end->lessThan($paidEnd->copy()->addDays(35)));
        $this->assertTrue($this->sub($a)->fresh()->trial_ends_at->equalTo($trialEnd));

        $summary = $this->asUser($a->owner)->getJson('/api/referral')->json();
        $this->assertSame([1, 1, 30], [$summary['joined'], $summary['rewarded'], $summary['daysEarned']]);
        $this->assertSame('PAID', $summary['people'][0]['status']);
        $this->assertSame('Bol…', $summary['people'][0]['name']);
    }

    public function test_a_referrer_with_no_paid_plan_gets_a_month_of_starter_that_does_not_renew(): void
    {
        $a = $this->shop('Ada');
        Subscription::where('business_id', $a->business->id)->update(['plan' => 'FREE', 'status' => 'EXPIRED', 'trial_ends_at' => null]);
        $b = $this->referred($a);

        $this->pay($b);

        $sub = $this->sub($a)->fresh();
        $this->assertSame(['STARTER', 'ACTIVE', false], [$sub->plan, $sub->status, $sub->auto_renew]);
        $this->assertTrue($sub->current_period_end->between(now()->addDays(29), now()->addDays(31)));
    }

    public function test_a_running_paid_plan_is_extended(): void
    {
        $a = $this->shop('Ada');
        $end = now()->addDays(10)->startOfSecond();
        Subscription::where('business_id', $a->business->id)->update(['plan' => 'BUSINESS', 'interval' => 'MONTHLY', 'status' => 'ACTIVE', 'current_period_end' => $end, 'trial_ends_at' => null]);
        $b = $this->referred($a);

        $this->pay($b);

        $this->assertTrue($this->sub($a)->fresh()->current_period_end->equalTo($end->copy()->addDays(30)));
        $this->assertSame('BUSINESS', $this->sub($a)->fresh()->plan);
    }

    public function test_a_referrer_stops_earning_at_the_yearly_cap_but_the_new_business_still_gets_its_days(): void
    {
        $a = $this->shop('Ada');
        for ($i = 0; $i < 12; $i++) {
            $other = Business::create(['name' => "Old $i", 'slug' => "old$i".Business::count()]);
            Referral::create(['referrer_business_id' => $a->business->id, 'referred_business_id' => $other->id, 'status' => 'REWARDED',
                'referrer_days' => 30, 'referred_days' => 30, 'rewarded_at' => now()->subDays(20)]);
        }
        $trialEnd = $this->sub($a)->trial_ends_at->copy();
        $b = $this->referred($a, 'New');

        $this->pay($b);

        $this->assertTrue($this->sub($a)->fresh()->trial_ends_at->equalTo($trialEnd));
        $this->assertSame([0, 30], [Referral::where('referred_business_id', $b->business->id)->value('referrer_days'), Referral::where('referred_business_id', $b->business->id)->value('referred_days')]);
        $this->assertTrue($this->sub($b)->fresh()->current_period_end->greaterThan(now()->addDays(55)));
    }

    public function test_a_business_that_was_not_referred_pays_normally(): void
    {
        $b = $this->shop('Solo');
        $this->pay($b);
        $this->assertTrue($this->sub($b)->fresh()->current_period_end->between(now()->addDays(27), now()->addDays(32)));
        $this->assertSame(0, Referral::count());
    }
}
