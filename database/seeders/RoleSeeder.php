<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $adminRole = Role::firstOrCreate(['name' => 'Admin', 'description' => 'Administrator with full access']);
        $cashierRole = Role::firstOrCreate(['name' => 'Kasir', 'description' => 'Cashier access only']);
        $ownerRole = Role::firstOrCreate(['name' => 'Owner', 'description' => 'Business Owner access']);

        // Create Admin user
        User::firstOrCreate(
            ['email' => 'admin@admin.com'],
            [
                'name' => 'Admin',
                'password' => Hash::make('password'),
                'role_id' => $adminRole->id,
            ]
        );

        // Create new user@mail.com Kasir as requested
        User::firstOrCreate(
            ['email' => 'user@mail.com'],
            [
                'name' => 'Kasir User',
                'password' => Hash::make('user123'),
                'role_id' => $cashierRole->id,
            ]
        );
    }
}
