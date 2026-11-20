<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Employee extends Model
{
    protected $table = 'employees';

    protected $primaryKey = 'id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'name',
        'badge',
        'ext',
        'hp',
        'email',
        'jabatan',
        'department',
        'area',
        'is_active',
        'auth_user_id',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function technician(): HasOne
    {
        return $this->hasOne(
            Technician::class,
            'employee_id',
            'id'
        );
    }
}