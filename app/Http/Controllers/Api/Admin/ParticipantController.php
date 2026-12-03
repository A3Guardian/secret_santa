<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ParticipantController extends Controller
{
    public function index(): JsonResponse
    {
        $participants = Participant::query()
            ->with('assignedTo:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn (Participant $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'private_key' => $p->private_key,
                'has_drawn' => $p->hasDrawn(),
                'assigned_to' => $p->assignedTo?->name,
                'drawn_at' => $p->drawn_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $participants]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $participant = Participant::query()->create([
            'name' => trim($validated['name']),
            'private_key' => Participant::generatePrivateKey(),
        ]);

        return response()->json([
            'message' => 'Participant adăugat.',
            'data' => [
                'id' => $participant->id,
                'name' => $participant->name,
                'private_key' => $participant->private_key,
                'has_drawn' => false,
                'assigned_to' => null,
                'drawn_at' => null,
            ],
        ], 201);
    }

    public function destroy(Participant $participant): JsonResponse
    {
        $participant->delete();

        return response()->json([
            'message' => 'Participant șters.',
        ]);
    }

    public function regenerateKey(Participant $participant): JsonResponse
    {
        $participant->update([
            'private_key' => Participant::generatePrivateKey(),
        ]);

        return response()->json([
            'message' => 'Cheie regenerată.',
            'data' => [
                'id' => $participant->id,
                'private_key' => $participant->private_key,
            ],
        ]);
    }

    public function resetDraw(Participant $participant): JsonResponse
    {
        $participant->update([
            'assigned_to_id' => null,
            'drawn_at' => null,
        ]);

        return response()->json([
            'message' => 'Extracția a fost resetată.',
        ]);
    }

    public function resetAllDraws(): JsonResponse
    {
        Participant::query()->update([
            'assigned_to_id' => null,
            'drawn_at' => null,
        ]);

        return response()->json([
            'message' => 'Toate extracțiile au fost resetate.',
        ]);
    }
}
