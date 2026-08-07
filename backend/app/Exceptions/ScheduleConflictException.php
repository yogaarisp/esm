<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Support\Collection;

class ScheduleConflictException extends Exception
{
    protected $conflictingBookings;

    public function __construct(string $message, $conflictingBookings = null)
    {
        parent::__construct($message);
        $this->conflictingBookings = $conflictingBookings;
    }

    public function getConflictingBookings()
    {
        return $this->conflictingBookings;
    }
}
