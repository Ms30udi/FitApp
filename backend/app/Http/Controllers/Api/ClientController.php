<?php

namespace App\Http\Controllers\Api;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;

class ClientController extends BaseController
{
    // Get all clients with search and filters
    public function index(Request $request): JsonResponse
    {
        $query = Client::query()->with('creator:id,name,email,role');

        // Search by name or phone
        if ($request->has('search') && $request->search != '') {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        // Filter by sex
        if ($request->has('sex') && $request->sex != '') {
            $query->where('sex', $request->sex);
        }

        // Filter by sport type
        if ($request->has('sport_type') && $request->sport_type != '') {
            $query->where('sport_type', $request->sport_type);
        }

        // Filter by status
        if ($request->has('status') && $request->status != '') {
            $query->where('status', $request->status);
        }

        // Filter by membership status (expired or active)
        if ($request->has('membership_status')) {
            $today = Carbon::today();
            if ($request->membership_status === 'expired') {
                $query->where('membership_end_date', '<', $today);
            } elseif ($request->membership_status === 'active') {
                $query->where('membership_end_date', '>=', $today);
            }
        }

        // Sort by
        $sortBy = $request->input('sort_by', 'created_at');
        $sortOrder = $request->input('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Pagination
        $perPage = $request->input('per_page', 15);
        
        if ($request->has('paginate') && $request->paginate == 'false') {
            // Return all results without pagination
            $clients = $query->get()->map(function ($client) {
                return $this->formatClientResponse($client);
            });
            
            return $this->sendResponse([
                'clients' => $clients,
                'total' => $clients->count()
            ], 'Clients retrieved successfully.');
        }

        // Paginated results
        $clients = $query->paginate($perPage);
        
        $response = [
            'clients' => $clients->map(function ($client) {
                return $this->formatClientResponse($client);
            }),
            'pagination' => [
                'total' => $clients->total(),
                'per_page' => $clients->perPage(),
                'current_page' => $clients->currentPage(),
                'last_page' => $clients->lastPage(),
                'from' => $clients->firstItem(),
                'to' => $clients->lastItem(),
            ]
        ];

        return $this->sendResponse($response, 'Clients retrieved successfully.');
    }

    // Create new client
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'full_name' => 'required|string|max:255',
            'sex' => 'required|in:male,female',
            'phone' => 'required|string|max:20',
            'address' => 'nullable|string',
            'sport_type' => 'required|in:karate,kickboxing,both',
            'membership_duration_months' => 'required|integer|min:1|max:24',
            'status' => 'sometimes|in:active,inactive',
            'photo' => 'nullable|image|mimes:jpeg,png,jpg|max:2048', // Max 2MB
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        // Handle photo upload
        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('clients/photos', 'public');
        }

        // Create client
        $client = Client::create([
            'full_name' => $request->full_name,
            'sex' => $request->sex,
            'phone' => $request->phone,
            'address' => $request->address,
            'sport_type' => $request->sport_type,
            'membership_duration_months' => $request->membership_duration_months,
            'status' => $request->status ?? 'active',
            'photo' => $photoPath,
        ]);

        return $this->sendResponse($this->formatClientResponse($client), 'Client created successfully.');
    }

    // Get single client
    public function show($id): JsonResponse
    {
        $client = Client::with('creator:id,name,email,role')->find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        return $this->sendResponse($this->formatClientResponse($client), 'Client retrieved successfully.');
    }

    // Update client
    public function update(Request $request, $id): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'full_name' => 'sometimes|required|string|max:255',
            'sex' => 'sometimes|required|in:male,female',
            'phone' => 'sometimes|required|string|max:20',
            'address' => 'nullable|string',
            'sport_type' => 'sometimes|required|in:karate,kickboxing,both',
            'status' => 'sometimes|required|in:active,inactive',
            'photo' => 'nullable|image|mimes:jpeg,png,jpg|max:2048',
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        // Handle photo upload
        if ($request->hasFile('photo')) {
            // Delete old photo if exists
            if ($client->photo) {
                \Storage::disk('public')->delete($client->photo);
            }
            $client->photo = $request->file('photo')->store('clients/photos', 'public');
        }

        // Update other fields
        $client->update($request->only([
            'full_name',
            'sex',
            'phone',
            'address',
            'sport_type',
            'status'
        ]));

        return $this->sendResponse($this->formatClientResponse($client), 'Client updated successfully.');
    }

    // Upload/Update client photo
    public function uploadPhoto(Request $request, $id): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'photo' => 'required|image|mimes:jpeg,png,jpg|max:2048',
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        // Delete old photo if exists
        if ($client->photo) {
            \Storage::disk('public')->delete($client->photo);
        }

        // Upload new photo
        $photoPath = $request->file('photo')->store('clients/photos', 'public');
        $client->photo = $photoPath;
        $client->save();

        return $this->sendResponse($this->formatClientResponse($client), 'Photo uploaded successfully.');
    }

    // Delete client photo
    public function deletePhoto($id): JsonResponse
    {
        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        if ($client->photo) {
            \Storage::disk('public')->delete($client->photo);
            $client->photo = null;
            $client->save();
        }

        return $this->sendResponse($this->formatClientResponse($client), 'Photo deleted successfully.');
    }

    // Renew membership
    public function renew(Request $request, $id): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'membership_duration_months' => 'required|integer|min:1|max:24',
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        // Renew from today or from end date if not expired
        $startDate = $client->isExpired() 
            ? Carbon::today() 
            : $client->membership_end_date->addDay();

        $client->membership_start_date = $startDate;
        $client->membership_duration_months = $request->membership_duration_months;
        $client->membership_end_date = $startDate->copy()
            ->addMonths($request->membership_duration_months)
            ->subDay();
        $client->status = 'active';
        $client->save();

        return $this->sendResponse($this->formatClientResponse($client), 'Membership renewed successfully.');
    }

    // Delete client
    public function destroy($id): JsonResponse
    {
        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        // Delete photo if exists
        if ($client->photo) {
            \Storage::disk('public')->delete($client->photo);
        }

        $client->delete();

        return $this->sendResponse([], 'Client deleted successfully.');
    }

    // Helper method to format client response
    private function formatClientResponse($client): array
    {
        return [
            'id' => $client->id,
            'full_name' => $client->full_name,
            'sex' => $client->sex,
            'phone' => $client->phone,
            'address' => $client->address,
            'sport_type' => $client->sport_type,
            'membership_duration_months' => $client->membership_duration_months,
            'membership_start_date' => $client->membership_start_date->format('Y-m-d'),
            'membership_end_date' => $client->membership_end_date->format('Y-m-d'),
            'days_remaining' => $client->daysRemaining(),
            'is_expired' => $client->isExpired(),
            'status' => $client->status,
            'photo' => $client->photo ? url('storage/' . $client->photo) : null,
            'created_by' => $client->creator ? [
                'id' => $client->creator->id,
                'name' => $client->creator->name,
                'email' => $client->creator->email,
                'role' => $client->creator->role,
            ] : null,
            'created_at' => $client->created_at,
            'updated_at' => $client->updated_at,
        ];
    }
}
