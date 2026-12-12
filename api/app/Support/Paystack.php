<?php

namespace App\Support;

use App\Models\StoreSite;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/** The only place that talks to Paystack. */
class Paystack
{
    private const BASE = 'https://api.paystack.co';

    public static function secret(): string
    {
        return (string) config('stockwise.paystack_secret');
    }

    public static function configured(): bool
    {
        return self::secret() !== '';
    }

    /**
     * Online payment needs the seller's payout account. On your own computer with
     * test keys it is allowed without one, so checkout can be tried.
     */
    public static function acceptsFor(StoreSite $site): bool
    {
        return self::configured() && ($site->paystack_subaccount
            || (app()->environment('local') && str_starts_with(self::secret(), 'sk_test_')));
    }

    private function call(string $method, string $path, array $data = []): array
    {
        return (array) $this->send($method, $path, $data)['data'];
    }

    private function send(string $method, string $path, array $data = []): array
    {
        if (! self::configured()) {
            throw new PaystackFailure('Online payment is not set up yet.');
        }
        try {
            $response = Http::withToken(self::secret())->acceptJson()->timeout(20)->{$method}(self::BASE.$path, $data);
        } catch (ConnectionException) {
            throw new PaystackFailure("Couldn't reach Paystack. Try again.");
        }
        if (! $response->successful() || $response->json('status') !== true) {
            throw new PaystackFailure('Paystack: '.($response->json('message') ?: 'the request failed'));
        }

        return ['data' => $response->json('data'), 'next' => $response->json('meta.next')];
    }

    /** @return array<int, array{code: string, name: string}> */
    public function banks(): array
    {
        return Cache::remember('paystack.banks', now()->addDay(), function () {
            // Paystack hands out at most 100 at a time.
            $banks = [];
            $query = ['country' => 'nigeria', 'currency' => 'NGN', 'perPage' => 100, 'use_cursor' => 'true'];
            for ($page = 0; $page < 20; $page++) {
                $result = $this->send('get', '/bank', $query);
                $banks = array_merge($banks, (array) $result['data']);
                if (! $result['next']) {
                    break;
                }
                $query['next'] = $result['next'];
            }

            return collect($banks)->map(fn ($b) => ['code' => (string) $b['code'], 'name' => (string) $b['name']])
                ->unique('code')->sortBy('name')->values()->all();
        });
    }

    public function accountName(string $bankCode, string $accountNumber): string
    {
        return (string) ($this->call('get', '/bank/resolve', ['account_number' => $accountNumber, 'bank_code' => $bankCode])['account_name'] ?? '');
    }

    /** Creates or updates the seller's subaccount and returns its code. We take no share. */
    public function saveSubaccount(?string $code, string $businessName, string $bankCode, string $accountNumber): string
    {
        $data = ['business_name' => $businessName, 'bank_code' => $bankCode, 'settlement_bank' => $bankCode,
            'account_number' => $accountNumber, 'percentage_charge' => 0];
        if ($code) {
            $this->call('put', '/subaccount/'.rawurlencode($code), $data + ['description' => 'Thousnd Business store']);

            return $code;
        }
        $created = (string) ($this->call('post', '/subaccount', $data)['subaccount_code'] ?? '');
        if ($created === '') {
            throw new PaystackFailure("Paystack didn't return a payout account.");
        }

        return $created;
    }

    /** Returns the Paystack page where the shopper pays. The seller bears Paystack's fee. */
    public function initialize(int $amount, string $email, string $reference, string $callback, ?string $subaccount, string $cancel): string
    {
        $data = ['amount' => $amount, 'email' => $email, 'reference' => $reference, 'callback_url' => $callback, 'currency' => 'NGN',
            'metadata' => ['cancel_action' => $cancel]];
        if ($subaccount) {
            $data += ['subaccount' => $subaccount, 'bearer' => 'subaccount'];
        }
        $url = (string) ($this->call('post', '/transaction/initialize', $data)['authorization_url'] ?? '');
        if (! str_starts_with($url, 'https://checkout.paystack.com/')) {
            throw new PaystackFailure("Paystack didn't return a payment page.");
        }

        return $url;
    }

    /** A payment to Thousnd Business itself, for a plan. Any way of paying; a card also lets the plan renew by itself. */
    public function checkout(int $amount, string $email, string $reference, string $callback): string
    {
        $url = (string) ($this->call('post', '/transaction/initialize', ['amount' => $amount, 'email' => $email,
            'reference' => $reference, 'callback_url' => $callback, 'currency' => 'NGN'])['authorization_url'] ?? '');
        if (! str_starts_with($url, 'https://checkout.paystack.com/')) {
            throw new PaystackFailure("Paystack didn't return a payment page.");
        }

        return $url;
    }

    /** Charges a card the owner already paid with. Returns Paystack's record of the attempt. */
    public function chargeAuthorization(int $amount, string $email, string $authorizationCode, string $reference): array
    {
        return $this->call('post', '/transaction/charge_authorization', ['amount' => $amount, 'email' => $email,
            'authorization_code' => $authorizationCode, 'reference' => $reference, 'currency' => 'NGN']);
    }

    public function verify(string $reference): array
    {
        return $this->call('get', '/transaction/verify/'.rawurlencode($reference));
    }
}
