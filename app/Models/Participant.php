<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Participant extends Model
{
    protected $fillable = [
        'name',
        'private_key',
        'assigned_to_id',
        'drawn_at',
    ];

    protected function casts(): array
    {
        return [
            'drawn_at' => 'datetime',
        ];
    }

    public static function generatePrivateKey(): string
    {
        do {
            $key = Str::upper(Str::random(8));
        } while (static::query()->where('private_key', $key)->exists());

        return $key;
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(self::class, 'assigned_to_id');
    }

    public function assignedFrom(): HasMany
    {
        return $this->hasMany(self::class, 'assigned_to_id');
    }

    public function restrictionsAsGiver(): HasMany
    {
        return $this->hasMany(Restriction::class, 'giver_id');
    }

    public function restrictionsAsReceiver(): HasMany
    {
        return $this->hasMany(Restriction::class, 'receiver_id');
    }

    public function hasDrawn(): bool
    {
        return $this->assigned_to_id !== null;
    }
}
