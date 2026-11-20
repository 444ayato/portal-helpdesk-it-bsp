<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PhoneLog extends Model
{
    protected $table = 'phone_logs';

    protected $primaryKey = 'id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'log_date',
        'log_time',
        'caller',
        'caller_number',
        'destination',
        'destination_number',
        'description',
        'officer_id',
    ];

    protected $casts = [
        'log_date' => 'date',
        'created_at' => 'datetime',
    ];

    public function officer(): BelongsTo
    {
        return $this->belongsTo(
            Employee::class,
            'officer_id',
            'id'
        );
    }
}