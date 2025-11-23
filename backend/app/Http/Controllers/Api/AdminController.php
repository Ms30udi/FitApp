<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\JsonResponse;

class AdminController extends BaseController
{
    // Get all admins (superadmin only)
    public function index(): JsonResponse
    {
        $admins = User::whereIn('role', ['admin', 'superadmin'])->get();
        return $this->sendResponse($admins, 'Admins retrieved successfully.');
    }

    // Create new admin (superadmin only)
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'role' => 'required|in:admin,superadmin'
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        $admin = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
        ]);

        return $this->sendResponse($admin, 'Admin created successfully.');
    }

    // Get single admin (superadmin only)
    public function show($id): JsonResponse
    {
        $admin = User::find($id);

        if (is_null($admin) || !in_array($admin->role, ['admin', 'superadmin'])) {
            return $this->sendError('Admin not found.');
        }

        return $this->sendResponse($admin, 'Admin retrieved successfully.');
    }

    // Update admin (superadmin only)
    public function update(Request $request, $id): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|string|email|max:255|unique:users,email,'.$id,
            'password' => 'sometimes|required|string|min:8',
            'role' => 'sometimes|required|in:admin,superadmin'
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        $admin = User::find($id);

        if (is_null($admin) || !in_array($admin->role, ['admin', 'superadmin'])) {
            return $this->sendError('Admin not found.');
        }

        $data = $request->only(['name', 'email', 'role']);
        if($request->has('password')) {
            $data['password'] = Hash::make($request->password);
        }

        $admin->update($data);

        return $this->sendResponse($admin, 'Admin updated successfully.');
    }

    // Delete admin (superadmin only)
    public function destroy($id): JsonResponse
    {
        $admin = User::find($id);

        if (is_null($admin) || !in_array($admin->role, ['admin', 'superadmin'])) {
            return $this->sendError('Admin not found.');
        }

        // Prevent deleting yourself
        if ($admin->id === auth()->id()) {
            return $this->sendError('You cannot delete yourself.', [], 403);
        }

        $admin->delete();

        return $this->sendResponse([], 'Admin deleted successfully.');
    }
}
