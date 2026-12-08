<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBusiness;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
    use BelongsToBusiness, HasUlids;

    protected $fillable = ['business_id', 'name', 'company', 'phone', 'email', 'address'];

    public function present(array $owes = []): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'company' => $this->company, 'phone' => $this->phone,
            'email' => $this->email, 'address' => $this->address, 'owes' => $owes[$this->id] ?? 0];
    }
}
