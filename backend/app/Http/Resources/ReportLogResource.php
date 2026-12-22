<?php

namespace App\Http\Resources;

use App\Models\ReportLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ReportLog
 */
class ReportLogResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'old_status' => $this->old_status,
            'new_status' => $this->new_status,
            'comment' => $this->comment,
            'resolution_image_url' => $this->resolution_image_path ? url('storage/'.$this->resolution_image_path) : null,
            'author' => $this->user ? ['name' => $this->user->publicName(), 'role' => $this->user->role] : null,
            'created_at' => $this->created_at,
        ];
    }
}
