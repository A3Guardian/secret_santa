<?php

namespace App\Services;

use App\Models\Participant;
use App\Models\Restriction;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DrawService
{
    /**
     * Eligible receivers for a giver:
     * - not self
     * - not already assigned to someone else
     * - not blocked by a restriction
     */
    public function eligibleReceivers(Participant $giver): Collection
    {
        $restrictedIds = Restriction::query()
            ->where('giver_id', $giver->id)
            ->pluck('receiver_id')
            ->all();

        $alreadyTakenIds = Participant::query()
            ->whereNotNull('assigned_to_id')
            ->pluck('assigned_to_id')
            ->all();

        return Participant::query()
            ->where('id', '!=', $giver->id)
            ->whereNotIn('id', $restrictedIds)
            ->whereNotIn('id', $alreadyTakenIds)
            ->orderBy('name')
            ->get();
    }

    public function draw(Participant $giver): Participant
    {
        if ($giver->hasDrawn()) {
            throw new RuntimeException('Ai extras deja pe cineva. Extracția nu poate fi refăcută.');
        }

        return DB::transaction(function () use ($giver) {
            $lockedGiver = Participant::query()
                ->whereKey($giver->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedGiver->hasDrawn()) {
                throw new RuntimeException('Ai extras deja pe cineva. Extracția nu poate fi refăcută.');
            }

            $eligible = $this->eligibleReceivers($lockedGiver);

            if ($eligible->isEmpty()) {
                throw new RuntimeException(
                    'Nu mai există persoane disponibile pentru tine (restricții sau deja alocate). Contactează administratorul.'
                );
            }

            $receiver = $eligible->random();

            $lockedGiver->update([
                'assigned_to_id' => $receiver->id,
                'drawn_at' => now(),
            ]);

            return $receiver->fresh();
        });
    }
}
