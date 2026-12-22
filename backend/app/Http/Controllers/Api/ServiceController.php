<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ServiceController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return ServiceResource::collection(Service::withCount(['reports', 'agents'])->orderBy('id')->get());
    }

    public function store(ServiceRequest $request): JsonResponse
    {
        return (new ServiceResource(Service::create($request->validated())))->response()->setStatusCode(201);
    }

    public function update(ServiceRequest $request, Service $service): ServiceResource
    {
        $service->update($request->validated());

        return new ServiceResource($service);
    }

    /**
     * A service that already handled reports is part of the municipal history and cannot be removed.
     */
    public function destroy(Service $service): JsonResponse
    {
        abort_if($service->reports()->exists(), 409, __('messages.service_has_reports'));

        $service->delete();

        return response()->json(['message' => __('messages.deleted')]);
    }
}
