<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Support\CurrentBusiness;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(private CurrentBusiness $current) {}

    private function visible(Request $request)
    {
        return Notification::query()->visibleTo($request->user(), $this->current->role());
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->visible($request)->orderByDesc('created_at')->orderByDesc('id')->limit(50)->get()->map->present());
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $this->visible($request)->findOrFail($id)->update(['read' => true]);

        return response()->json(['ok' => true]);
    }
}
