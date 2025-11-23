<?php

use App\Http\Controllers\Api\DashboardController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\ProfileController;


// Public routes
Route::post('register', [AuthController::class, 'register']);
Route::post('login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    
    // Auth routes
    Route::post('logout', [AuthController::class, 'logout']);
    
    Route::get('user', function (Request $request) {
        return response()->json([
            'success' => true,
            'user' => $request->user()
        ]);
    });

    // Profile routes (any authenticated user)
    Route::prefix('profile')->group(function () {
        Route::get('/', [ProfileController::class, 'show']);
        Route::put('/', [ProfileController::class, 'update']);
        Route::put('/password', [ProfileController::class, 'changePassword']);
        Route::delete('/', [ProfileController::class, 'deleteAccount']);
    });
    
    // Admin management routes (only superadmin)
    Route::middleware('role:superadmin')->group(function () {
        Route::apiResource('admins', AdminController::class);
    });
    
    // Client management routes (superadmin and admin)
    Route::middleware('role:superadmin,admin')->group(function () {
    Route::apiResource('clients', ClientController::class);
    Route::post('clients/{id}/renew', [ClientController::class, 'renew']);
    Route::post('clients/{id}/photo', [ClientController::class, 'uploadPhoto']);
    Route::delete('clients/{id}/photo', [ClientController::class, 'deletePhoto']);
    });

    // Dashboard routes (only superadmin)
    Route::middleware(['auth:sanctum', 'role:superadmin'])->prefix('dashboard')->group(function () {
    Route::get('overview', [DashboardController::class, 'overview']);
    Route::get('today', [DashboardController::class, 'todayStats']);
    Route::get('stats', [DashboardController::class, 'statsByDate']);
    Route::get('admin-activity-today', [DashboardController::class, 'adminActivityToday']);
    Route::get('admin-activity', [DashboardController::class, 'adminActivityByDate']);
    });

});
