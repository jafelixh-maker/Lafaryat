<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Client extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'document',
        'phone',
        'email',
        'address',
        'province',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];
}
