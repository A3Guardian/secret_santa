<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use App\Models\Restriction;
use App\Services\DrawService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class DrawController extends Controller
{
    public function __construct(private readonly DrawService $drawService) {}

    public function enter(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'private_key' => ['required', 'string'],
        ]);

        $participant = Participant::query()
            ->where('private_key', strtoupper(trim($validated['private_key'])))
            ->with('assignedTo:id,name')
            ->first();

        if (! $participant) {
            return response()->json([
                'message' => 'Cheie invalidă. Verifică și încearcă din nou.',
            ], 422);
        }

        return response()->json([
            'data' => $this->memberPayload($participant),
        ]);
    }

    public function draw(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'private_key' => ['required', 'string'],
        ]);

        $participant = Participant::query()
            ->where('private_key', strtoupper(trim($validated['private_key'])))
            ->first();

        if (! $participant) {
            return response()->json([
                'message' => 'Cheie invalidă. Verifică și încearcă din nou.',
            ], 422);
        }

        try {
            $receiver = $this->drawService->draw($participant);
        } catch (RuntimeException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }

        $participant->refresh()->load('assignedTo:id,name');

        return response()->json([
            'message' => 'Extracție reușită!',
            'data' => $this->memberPayload($participant),
            'drawn' => [
                'id' => $receiver->id,
                'name' => $receiver->name,
            ],
        ]);
    }

    private function memberPayload(Participant $participant): array
    {
        $participants = Participant::query()
            ->orderBy('name')
            ->get(['id', 'name']);

        $restrictions = Restriction::query()
            ->with(['giver:id,name', 'receiver:id,name'])
            ->get()
            ->map(fn (Restriction $r) => [
                'id' => $r->id,
                'label' => sprintf('%s nu poate oferi cadou lui %s', $r->giver?->name, $r->receiver?->name),
            ]);

        return [
            'me' => [
                'id' => $participant->id,
                'name' => $participant->name,
                'has_drawn' => $participant->hasDrawn(),
                'assigned_to' => $participant->assignedTo?->name,
            ],
            'participants' => $participants,
            'restrictions' => $restrictions,
        ];
    }
}
