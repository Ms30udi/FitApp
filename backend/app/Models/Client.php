<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class Client extends Model
{
    use HasFactory;

    protected $fillable = [
        'full_name',
        'sex',
        'phone',
        'address',
        'photo',
        'sport_type',
        'membership_duration_months',
        'membership_start_date',
        'membership_end_date',
        'status',
        'created_by'
    ];

    protected function casts(): array
    {
        return [
            'membership_start_date' => 'date',
            'membership_end_date' => 'date',
            'membership_duration_months' => 'integer',
        ];
    }

    // Relationship: Client created by a user (admin/superadmin)
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    // Automatically set dates and creator when creating a client
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($client) {
            // Set start date to today
            $client->membership_start_date = Carbon::today();
            
            // Calculate end date based on duration
            $client->membership_end_date = Carbon::today()
                ->addMonths($client->membership_duration_months)
                ->subDay();
            
            // Set who created this client
            if (auth()->check()) {
                $client->created_by = auth()->id();
            }
        });
    }

    // Check if membership is expired
    public function isExpired(): bool
    {
        return Carbon::today()->greaterThan($this->membership_end_date);
    }

    // Get days remaining in membership
    public function daysRemaining(): int
    {
        $today = Carbon::today();
        if ($today->greaterThan($this->membership_end_date)) {
            return 0;
        }
        return $today->diffInDays($this->membership_end_date);
    }
}
