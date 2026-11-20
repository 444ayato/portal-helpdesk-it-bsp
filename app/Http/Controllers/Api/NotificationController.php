<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class NotificationController extends Controller
{
    /**
     * GET /api/notifications
     *
     * Admin dapat melihat semua notifikasi.
     * User hanya dapat melihat notifikasi yang ditujukan ke profile_id miliknya.
     */
    public function index(Request $request)
    {
        $user = Auth::guard('web')->user();

        if (!$user || !$user->is_active) {
            return response()->json([
                'success' => false,
                'authenticated' => false,
                'user' => null,
                'message' => 'Sesi login tidak valid atau sudah berakhir.',
            ], 401);
        }

        $isAdmin = strtolower(trim((string) $user->role)) === 'admin';

        // Jika akun User belum terhubung ke profil, jangan tampilkan notifikasi akun lain.
        if (!$isAdmin && empty($user->profile_id)) {
            return response()->json([
                'success' => true,
                'notifications' => [],
            ]);
        }

        $query = Notification::query()
            ->with([
                'ticket:id,code,status,priority,technician_id',
                'ticket.technician.employee:id,name',
            ])
            ->orderByDesc('created_at')
            ->limit(100);

        if (!$isAdmin) {
            $query->where('user_id', $user->profile_id);
        }

        $notifications = $query->get()->map(function ($notification) {
            $ticket = $notification->ticket;

            return [
                'id' => $notification->id,
                'user_id' => $notification->user_id,
                'ticket_id' => $notification->ticket_id,
                'type' => $notification->type,
                'title' => $notification->title,
                'message' => $notification->message,
                'is_read' => (bool) $notification->is_read,
                'created_at' => $notification->created_at,
                'read_at' => $notification->read_at,
                'ticket_code' => $ticket?->code,
                'ticket_status' => $ticket?->status,
                'ticket_priority' => $ticket?->priority,
                'technician_name' => $ticket?->technician?->employee?->name,
            ];
        })->values();

        return response()->json([
            'success' => true,
            'notifications' => $notifications,
        ]);
    }

    /**
     * PATCH /api/notifications/read
     *
     * Mendukung:
     * { "id": "uuid-notifikasi", "is_read": true }
     * { "ids": ["uuid-1", "uuid-2"], "is_read": true }
     *
     * Jika is_read tidak dikirim, nilai default adalah true.
     */
    public function markRead(Request $request)
    {
        $user = Auth::guard('web')->user();

        if (!$user || !$user->is_active) {
            return response()->json([
                'success' => false,
                'authenticated' => false,
                'message' => 'Sesi login tidak valid atau sudah berakhir.',
            ], 401);
        }

        $body = $request->validate([
            'id' => ['nullable', 'string', 'max:100'],
            'ids' => ['nullable', 'array', 'max:100'],
            'ids.*' => ['required', 'string', 'max:100'],
            'is_read' => ['sometimes', 'boolean'],
        ]);

        $ids = [];

        if (!empty($body['id'])) {
            $ids[] = $body['id'];
        }

        foreach (($body['ids'] ?? []) as $id) {
            if (is_string($id) && trim($id) !== '') {
                $ids[] = trim($id);
            }
        }

        $ids = array_values(array_unique($ids));

        if (count($ids) === 0) {
            return response()->json([
                'success' => false,
                'message' => 'Kirim id atau ids notifikasi yang ingin diperbarui.',
            ], 422);
        }

        $isRead = (bool) ($body['is_read'] ?? true);
        $isAdmin = strtolower(trim((string) $user->role)) === 'admin';

        $query = Notification::query()->whereIn('id', $ids);

        // Pembatasan ini mencegah User mengubah status baca notifikasi orang lain.
        if (!$isAdmin) {
            if (empty($user->profile_id)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Profil pengguna belum terhubung. Hubungi administrator.',
                ], 403);
            }

            $query->where('user_id', $user->profile_id);
        }

        $updated = $query->update([
            'is_read' => $isRead,
            'read_at' => $isRead ? now() : null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Status notifikasi berhasil diperbarui.',
            'updated' => $updated,
        ]);
    }
}
