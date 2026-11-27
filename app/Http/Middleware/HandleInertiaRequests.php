<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => function () use ($request) {
                    $user = $request->user();

                    if (! $user) {
                        return null;
                    }

                    $user->loadMissing(['profile', 'employee']);

                    return [
                        'id' => $user->id,
                        'username' => $user->username,
                        'role' => strtolower(trim((string) $user->role)),
                        'profile_id' => $user->profile_id,
                        'employee_id' => $user->employee_id,
                        'full_name' => $user->profile?->full_name ?? $user->employee?->name ?? $user->username,
                        'email' => $user->profile?->email ?? $user->employee?->email,
                        'badge' => $user->employee?->badge,
                        'jabatan' => $user->employee?->jabatan,
                        'department' => $user->employee?->department,
                        'area' => $user->employee?->area,
                        'profile' => $user->profile ? [
                            'id' => $user->profile->id,
                            'full_name' => $user->profile->full_name,
                            'email' => $user->profile->email,
                            'role' => $user->profile->role,
                            'avatar_url' => $user->profile->avatar_url,
                        ] : null,
                        'employee' => $user->employee ? [
                            'id' => $user->employee->id,
                            'name' => $user->employee->name,
                            'badge' => $user->employee->badge,
                            'department' => $user->employee->department,
                            'area' => $user->employee->area,
                            'jabatan' => $user->employee->jabatan,
                        ] : null,
                    ];
                },
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
