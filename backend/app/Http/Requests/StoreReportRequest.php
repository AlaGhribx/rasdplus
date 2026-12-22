<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReportRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:150'],
            'description' => ['required', 'string', 'max:2000'],
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'address' => ['nullable', 'string', 'max:255'],
            'image' => [
                'required', 'image', 'mimes:jpg,jpeg,png,webp',
                'max:'.config('rasdplus.photo.max_upload_kb'),
                Rule::dimensions()->maxWidth(8200)->maxHeight(8200),
            ],
            'confirm_duplicate' => ['nullable', 'boolean'],
        ];
    }
}
