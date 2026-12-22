<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\AgentRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Administration of municipal agents. Citizens and administrators are never reachable from here.
 */
class AgentController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return UserResource::collection(User::where('role', UserRole::Agent)->with('service')->orderBy('name')->get());
    }

    public function store(AgentRequest $request): JsonResponse
    {
        $agent = new User($request->safe()->only(['name', 'email', 'phone', 'password']));
        $agent->role = UserRole::Agent;
        $agent->service_id = $request->integer('service_id');
        $agent->save();

        return (new UserResource($agent->load('service')))->response()->setStatusCode(201);
    }

    public function update(AgentRequest $request, User $agent): UserResource
    {
        $this->ensureAgent($agent);

        DB::transaction(function () use ($request, $agent): void {
            $agent->fill($request->safe()->only(['name', 'email', 'phone']));
            $agent->service_id = $request->integer('service_id');

            if ($request->filled('password')) {
                $agent->password = $request->validated('password');
                $agent->tokens()->delete();
            }

            if ($agent->isDirty('service_id')) {
                // Work already in charge stays with the former service.
                DB::table('reports')->where('assigned_agent_id', $agent->id)
                    ->whereIn('status', ['received', 'in_progress'])->update(['assigned_agent_id' => null]);
            }

            $agent->save();
        });

        return new UserResource($agent->load('service'));
    }

    public function destroy(User $agent): JsonResponse
    {
        $this->ensureAgent($agent);

        DB::transaction(function () use ($agent): void {
            $agent->tokens()->delete();
            $agent->notifications()->delete();
            $agent->delete();
        });

        return response()->json(['message' => __('messages.deleted')]);
    }

    private function ensureAgent(User $user): void
    {
        abort_unless($user->isAgent(), 404);
    }
}
