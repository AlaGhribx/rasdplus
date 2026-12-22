<?php

namespace App\Http\Resources;

use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public view of a report. Contact details are added only for the staff in charge of it.
 *
 * @mixin Report
 */
class ReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $viewer = $request->user('sanctum');
        $canManage = $viewer?->can('manage', $this->resource) ?? false;

        return [
            'id' => $this->id,
            'reference_code' => $this->reference_code,
            'title' => $this->title,
            'description' => $this->description,
            // Built from the request host, so the address also works from an emulator or a phone.
            'image_url' => $this->image_path ? url('storage/'.$this->image_path) : null,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'address' => $this->address,
            'status' => $this->status,
            'priority' => $this->priority,
            'upvotes_count' => $this->upvotes_count,
            'has_upvoted' => (bool) ($this->has_upvoted ?? false),
            'is_mine' => $viewer !== null && $viewer->id === $this->user_id,
            'user' => $this->user ? [
                'name' => $canManage ? $this->user->name : $this->user->publicName(),
                'phone' => $this->when($canManage, $this->user->phone),
                'email' => $this->when($canManage, $this->user->email),
            ] : null,
            'service_id' => $this->service_id,
            'service' => new ServiceResource($this->whenLoaded('service')),
            'assigned_agent' => $this->when($canManage, fn () => $this->assignedAgent?->only(['id', 'name'])),
            'duplicate_of' => $this->duplicateOf?->only(['id', 'reference_code']),
            'duplicates_count' => $this->whenCounted('duplicates'),
            'can_manage' => $canManage,
            'allowed_transitions' => $canManage ? $this->status->transitionsFor($viewer->role) : [],
            'logs' => ReportLogResource::collection($this->whenLoaded('logs')),
            'resolved_at' => $this->resolved_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
