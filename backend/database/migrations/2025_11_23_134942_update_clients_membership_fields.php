<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            // Remove old date fields
            $table->dropColumn(['membership_start_date', 'membership_end_date']);
            
            // Add new fields
            $table->integer('membership_duration_months')->after('sport_type'); // 1, 2, 3, 6, 12, etc.
            $table->date('membership_start_date')->after('membership_duration_months');
            $table->date('membership_end_date')->after('membership_start_date');
        });
    }

    public function down(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->dropColumn(['membership_duration_months', 'membership_start_date', 'membership_end_date']);
            $table->date('membership_start_date');
            $table->date('membership_end_date')->nullable();
        });
    }
};
