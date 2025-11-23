<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\JsonResponse;

class ProfileController extends BaseController
{
    // Get current user profile
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        
        return $this->sendResponse($user, 'Profile retrieved successfully.');
    }

    // Update profile (name, email)
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|string|email|max:255|unique:users,email,'.$user->id,
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        $user->update($request->only(['name', 'email']));

        return $this->sendResponse($user, 'Profile updated successfully.');
    }

    // Change password
    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'current_password' => 'required',
            'new_password' => 'required|string|min:8|confirmed',
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        // Check if current password is correct
        if (!Hash::check($request->current_password, $user->password)) {
            return $this->sendError('Current password is incorrect.', [], 401);
        }

        // Update password
        $user->password = Hash::make($request->new_password);
        $user->save();

        return $this->sendResponse([], 'Password changed successfully.');
    }

    // Delete own account (optional - with confirmation)
    public function deleteAccount(Request $request): JsonResponse
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'password' => 'required',
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        // Verify password before deletion
        if (!Hash::check($request->password, $user->password)) {
            return $this->sendError('Password is incorrect.', [], 401);
        }

        // Prevent superadmin from deleting themselves if they're the only one
        if ($user->role === 'superadmin') {
            $superadminCount = \App\Models\User::where('role', 'superadmin')->count();
            if ($superadminCount <= 1) {
                return $this->sendError('Cannot delete the only superadmin account.', [], 403);
            }
        }

        // Delete all tokens
        $user->tokens()->delete();
        
        // Delete user
        $user->delete();

        return $this->sendResponse([], 'Account deleted successfully.');
    }
}
