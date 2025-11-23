<?php

namespace App\Http\Controllers\Api;

use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;

class ClientController extends BaseController
{
    // Get all clients
    public function index(): JsonResponse
    {
        $clients = Client::all()->map(function ($client) {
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
                'created_at' => $client->created_at,
                'updated_at' => $client->updated_at,
            ];
        });

        return $this->sendResponse($clients, 'Clients retrieved successfully.');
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
            'membership_duration_months' => 'required|integer|min:1|max:24', // 1-24 months
            'status' => 'sometimes|in:active,inactive'
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        // Create client - dates will be set automatically
        $client = Client::create($request->only([
            'full_name',
            'sex',
            'phone',
            'address',
            'sport_type',
            'membership_duration_months',
            'status'
        ]));

        $response = [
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
            'status' => $client->status,
            'created_at' => $client->created_at,
        ];

        return $this->sendResponse($response, 'Client created successfully.');
    }

    // Get single client
    public function show($id): JsonResponse
    {
        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        $response = [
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
            'created_at' => $client->created_at,
            'updated_at' => $client->updated_at,
        ];

        return $this->sendResponse($response, 'Client retrieved successfully.');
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
            'status' => 'sometimes|required|in:active,inactive'
        ]);

        if($validator->fails()){
            return $this->sendError('Validation Error.', $validator->errors(), 422);       
        }

        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        // Update only allowed fields (not duration or dates)
        $client->update($request->only([
            'full_name',
            'sex',
            'phone',
            'address',
            'sport_type',
            'status'
        ]));

        $response = [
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
            'updated_at' => $client->updated_at,
        ];

        return $this->sendResponse($response, 'Client updated successfully.');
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

        $response = [
            'id' => $client->id,
            'full_name' => $client->full_name,
            'membership_duration_months' => $client->membership_duration_months,
            'membership_start_date' => $client->membership_start_date->format('Y-m-d'),
            'membership_end_date' => $client->membership_end_date->format('Y-m-d'),
            'days_remaining' => $client->daysRemaining(),
            'status' => $client->status,
        ];

        return $this->sendResponse($response, 'Membership renewed successfully.');
    }

    // Delete client
    public function destroy($id): JsonResponse
    {
        $client = Client::find($id);

        if (is_null($client)) {
            return $this->sendError('Client not found.');
        }

        $client->delete();

        return $this->sendResponse([], 'Client deleted successfully.');
    }
}
