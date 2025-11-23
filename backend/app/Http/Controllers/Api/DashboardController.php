<?php

namespace App\Http\Controllers\Api;

use App\Models\Client;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends BaseController
{
    // Get today's statistics
    public function todayStats(): JsonResponse
    {
        $today = Carbon::today();

        $stats = [
            'date' => $today->format('Y-m-d'),
            'total_clients_created_today' => Client::whereDate('created_at', $today)->count(),
            'active_memberships_created_today' => Client::whereDate('created_at', $today)
                ->where('status', 'active')
                ->count(),
            'total_revenue_today' => $this->calculateRevenue($today),
            'clients_by_sport' => Client::whereDate('created_at', $today)
                ->select('sport_type', DB::raw('count(*) as count'))
                ->groupBy('sport_type')
                ->get(),
            'clients_by_admin' => $this->getClientsByAdmin($today),
        ];

        return $this->sendResponse($stats, 'Today statistics retrieved successfully.');
    }

    // Get statistics for a specific date
    public function statsByDate(Request $request): JsonResponse
    {
        $date = $request->input('date', Carbon::today()->format('Y-m-d'));
        $carbonDate = Carbon::parse($date);

        $stats = [
            'date' => $carbonDate->format('Y-m-d'),
            'total_clients_created' => Client::whereDate('created_at', $carbonDate)->count(),
            'active_memberships_created' => Client::whereDate('created_at', $carbonDate)
                ->where('status', 'active')
                ->count(),
            'total_revenue' => $this->calculateRevenue($carbonDate),
            'clients_by_sport' => Client::whereDate('created_at', $carbonDate)
                ->select('sport_type', DB::raw('count(*) as count'))
                ->groupBy('sport_type')
                ->get(),
            'clients_by_admin' => $this->getClientsByAdmin($carbonDate),
        ];

        return $this->sendResponse($stats, 'Statistics retrieved successfully.');
    }

    // Get admin activity for today
    public function adminActivityToday(): JsonResponse
    {
        $today = Carbon::today();
        $admins = User::whereIn('role', ['admin', 'superadmin'])->get();

        $activities = $admins->map(function ($admin) use ($today) {
            $clientsToday = Client::where('created_by', $admin->id)
                ->whereDate('created_at', $today)
                ->get();

            return [
                'admin_id' => $admin->id,
                'admin_name' => $admin->name,
                'admin_email' => $admin->email,
                'admin_role' => $admin->role,
                'clients_created_today' => $clientsToday->count(),
                'clients' => $clientsToday->map(function ($client) {
                    return [
                        'id' => $client->id,
                        'full_name' => $client->full_name,
                        'sport_type' => $client->sport_type,
                        'membership_duration_months' => $client->membership_duration_months,
                        'status' => $client->status,
                        'created_at' => $client->created_at->format('H:i:s'),
                    ];
                }),
            ];
        });

        return $this->sendResponse($activities, 'Admin activity retrieved successfully.');
    }

    // Get admin activity for specific date
    public function adminActivityByDate(Request $request): JsonResponse
    {
        $date = $request->input('date', Carbon::today()->format('Y-m-d'));
        $carbonDate = Carbon::parse($date);
        
        $admins = User::whereIn('role', ['admin', 'superadmin'])->get();

        $activities = $admins->map(function ($admin) use ($carbonDate) {
            $clients = Client::where('created_by', $admin->id)
                ->whereDate('created_at', $carbonDate)
                ->get();

            return [
                'admin_id' => $admin->id,
                'admin_name' => $admin->name,
                'admin_email' => $admin->email,
                'admin_role' => $admin->role,
                'clients_created' => $clients->count(),
                'clients' => $clients->map(function ($client) {
                    return [
                        'id' => $client->id,
                        'full_name' => $client->full_name,
                        'sport_type' => $client->sport_type,
                        'membership_duration_months' => $client->membership_duration_months,
                        'status' => $client->status,
                        'created_at' => $client->created_at->format('H:i:s'),
                    ];
                }),
            ];
        });

        return $this->sendResponse([
            'date' => $carbonDate->format('Y-m-d'),
            'activities' => $activities
        ], 'Admin activity retrieved successfully.');
    }

    // Get overall dashboard statistics
    public function overview(): JsonResponse
    {
        $today = Carbon::today();
        $thisMonth = Carbon::now()->startOfMonth();

        $overview = [
            'today' => [
                'clients_created' => Client::whereDate('created_at', $today)->count(),
                'active_memberships' => Client::where('status', 'active')
                    ->whereDate('created_at', $today)->count(),
            ],
            'this_month' => [
                'clients_created' => Client::whereDate('created_at', '>=', $thisMonth)->count(),
                'active_memberships' => Client::where('status', 'active')
                    ->whereDate('created_at', '>=', $thisMonth)->count(),
            ],
            'total' => [
                'all_clients' => Client::count(),
                'active_clients' => Client::where('status', 'active')->count(),
                'inactive_clients' => Client::where('status', 'inactive')->count(),
                'expired_memberships' => Client::where('status', 'active')
                    ->whereDate('membership_end_date', '<', $today)->count(),
            ],
            'admins' => [
                'total_admins' => User::where('role', 'admin')->count(),
                'total_superadmins' => User::where('role', 'superadmin')->count(),
            ],
        ];

        return $this->sendResponse($overview, 'Dashboard overview retrieved successfully.');
    }

    // Helper: Get clients grouped by admin for a specific date
    private function getClientsByAdmin($date)
    {
        return Client::whereDate('created_at', $date)
            ->with('creator:id,name,email,role')
            ->get()
            ->groupBy('created_by')
            ->map(function ($clients, $adminId) {
                $admin = $clients->first()->creator;
                return [
                    'admin_id' => $adminId,
                    'admin_name' => $admin ? $admin->name : 'Unknown',
                    'admin_email' => $admin ? $admin->email : 'Unknown',
                    'clients_count' => $clients->count(),
                ];
            })
            ->values();
    }

    // Helper: Calculate revenue (you can customize pricing logic)
    private function calculateRevenue($date)
    {
        // Example: Assume pricing based on duration
        // 1 month = 200 MAD, 3 months = 500 MAD, 6 months = 900 MAD, 12 months = 1500 MAD
        $pricing = [
            1 => 200,
            2 => 350,
            3 => 500,
            6 => 900,
            12 => 1500,
        ];

        $clients = Client::whereDate('created_at', $date)->get();
        
        $revenue = $clients->sum(function ($client) use ($pricing) {
            return $pricing[$client->membership_duration_months] ?? ($client->membership_duration_months * 150);
        });

        return $revenue;
    }
}
