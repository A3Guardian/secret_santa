<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Restriction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class RestrictionController extends Controller
{
    public function index(): JsonResponse
    {
        $restrictions = Restriction::query()
            ->with(['giver:id,name', 'receiver:id,name'])
            ->orderBy('id')
            ->get()
            ->map(fn (Restriction $r) => [
                'id' => $r->id,
                'giver_id' => $r->giver_id,
                'receiver_id' => $r->receiver_id,
                'giver_name' => $r->giver?->name,
                'receiver_name' => $r->receiver?->name,
                'label' => sprintf('%s nu poate oferi cadou lui %s', $r->giver?->name, $r->receiver?->name),
            ]);

        return response()->json(['data' => $restrictions]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'giver_id' => ['required', 'integer', 'exists:participants,id'],
            'receiver_id' => ['required', 'integer', 'exists:participants,id', 'different:giver_id'],
        ]);

        $exists = Restriction::query()
            ->where('giver_id', $validated['giver_id'])
            ->where('receiver_id', $validated['receiver_id'])
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'receiver_id' => ['Această restricție există deja.'],
            ]);
        }

        $restriction = Restriction::query()->create($validated);
        $restriction->load(['giver:id,name', 'receiver:id,name']);

        return response()->json([
            'message' => 'Restricție adăugată.',
            'data' => [
                'id' => $restriction->id,
                'giver_id' => $restriction->giver_id,
                'receiver_id' => $restriction->receiver_id,
                'giver_name' => $restriction->giver?->name,
                'receiver_name' => $restriction->receiver?->name,
                'label' => sprintf(
                    '%s nu poate oferi cadou lui %s',
                    $restriction->giver?->name,
                    $restriction->receiver?->name
                ),
            ],
        ], 201);
    }

    public function destroy(Restriction $restriction): JsonResponse
    {
        $restriction->delete();

        return response()->json([
            'message' => 'Restricție ștearsă.',
        ]);
    }
}
