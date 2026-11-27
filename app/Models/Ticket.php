<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class Ticket extends Model
{
    protected $table = 'tickets';

    protected $primaryKey = 'id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'code',
        'title',
        'reporter',
        'reporter_employee_id',
        'department',
        'area',
        'category_id',
        'technician_id',
        'priority',
        'status',
        'description',
        'attachment_path',
        'created_by',
        'closed_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    protected $appends = [
        'sla_target_hours',
        'sla_due_at',
        'sla_resolved_at',
        'sla_status',
        'sla_remaining_minutes',
        'sla_overdue_minutes',
    ];

    /**
     * Relasi kategori permasalahan.
     */
    public function category()
    {
        return $this->belongsTo(
            ProblemCategory::class,
            'category_id',
            'id'
        );
    }

    /**
     * Target SLA berdasarkan prioritas.
     * Perhitungan menggunakan jam kalender (24/7).
     */
    public function getSlaTargetHoursAttribute(): int
    {
        return match (strtolower((string) $this->priority)) {
            'critical' => 4,
            'high' => 8,
            'medium' => 24,
            'low' => 48,
            default => 24,
        };
    }

    /**
     * Batas waktu penyelesaian SLA.
     */
    public function getSlaDueAtAttribute(): ?Carbon
    {
        if (!$this->created_at) {
            return null;
        }

        return $this->created_at
            ->copy()
            ->addHours($this->sla_target_hours);
    }

    /**
     * Waktu penyelesaian tiket.
     */
    public function getSlaResolvedAtAttribute(): ?Carbon
    {
        $status = strtolower((string) $this->status);

        if ($status === 'close') {
            return $this->closed_at
                ? $this->closed_at->copy()
                : ($this->updated_at?->copy() ?? null);
        }

        if ($status === 'done') {
            return $this->updated_at?->copy()
                ?? $this->created_at?->copy();
        }

        return null;
    }

    /**
     * Status SLA.
     */
    public function getSlaStatusAttribute(): ?string
    {
        $dueAt = $this->sla_due_at;

        if (!$dueAt) {
            return null;
        }

        $status = strtolower((string) $this->status);
        $resolvedAt = $this->sla_resolved_at;

        if (in_array($status, ['done', 'close'], true)) {
            if (!$resolvedAt) {
                return 'Selesai';
            }

            return $resolvedAt->greaterThan($dueAt)
                ? 'Selesai Terlambat'
                : 'Tepat Waktu';
        }

        $now = now();

        if ($now->greaterThan($dueAt)) {
            return 'Terlambat';
        }

        $remainingSeconds = $dueAt->timestamp - $now->timestamp;
        $targetSeconds = $this->sla_target_hours * 3600;

        if ($remainingSeconds <= ($targetSeconds * 0.2)) {
            return 'Hampir Terlambat';
        }

        return 'Aman';
    }

    /**
     * Sisa SLA dalam menit.
     */
    public function getSlaRemainingMinutesAttribute(): ?int
    {
        $status = strtolower((string) $this->status);

        if (in_array($status, ['done', 'close'], true)) {
            return null;
        }

        $dueAt = $this->sla_due_at;

        if (!$dueAt) {
            return null;
        }

        $seconds = $dueAt->timestamp - now()->timestamp;

        return max(0, (int) ceil($seconds / 60));
    }

    /**
     * Jumlah menit keterlambatan SLA.
     */
    public function getSlaOverdueMinutesAttribute(): int
    {
        $dueAt = $this->sla_due_at;

        if (!$dueAt) {
            return 0;
        }

        $status = strtolower((string) $this->status);

        $referenceTime = in_array($status, ['done', 'close'], true)
            ? $this->sla_resolved_at
            : now();

        if (!$referenceTime || !$referenceTime->greaterThan($dueAt)) {
            return 0;
        }

        return (int) floor(
            ($referenceTime->timestamp - $dueAt->timestamp) / 60
        );
    }

    public function technician()
    {
        return $this->belongsTo(
            Technician::class,
            'technician_id',
            'id'
        );
    }

    public function reporterEmployee()
    {
        return $this->belongsTo(
            Employee::class,
            'reporter_employee_id',
            'id'
        );
    }

    public function logs()
    {
        return $this->hasMany(
            TicketLog::class,
            'ticket_id',
            'id'
        );
    }
}
