<?php

use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\BookingController;
use App\Http\Controllers\API\CustomerController;
use App\Http\Controllers\API\CustomerPortalController;
use App\Http\Controllers\API\DashboardController;
use App\Http\Controllers\API\FieldController;
use App\Http\Controllers\API\InvoiceController;
use App\Http\Controllers\API\LocationController;
use App\Http\Controllers\API\PaymentController;
use App\Http\Controllers\API\ProjectTrackingController;
use App\Http\Controllers\API\ReportController;
use App\Http\Controllers\API\ServicePackageController;
use App\Http\Controllers\API\ServiceTypeController;
use App\Http\Controllers\API\VideoResultController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Authentication Routes
|--------------------------------------------------------------------------
*/

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'adminLogin']);
    Route::post('/customer/login', [AuthController::class, 'customerLogin']);
});

/*
|--------------------------------------------------------------------------
| Admin Routes (requires auth + admin role)
|--------------------------------------------------------------------------
*/

Route::middleware(['auth:sanctum', 'admin'])->group(function () {

    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Customers
    Route::apiResource('customers', CustomerController::class);
    Route::get('customers/{customer}/bookings', [CustomerController::class, 'bookingHistory']);

    // Locations
    Route::apiResource('locations', LocationController::class);

    // Fields
    Route::apiResource('fields', FieldController::class);

    // Service Packages
    Route::apiResource('packages', ServicePackageController::class);

    // Service Types
    Route::get('service-types/active', [ServiceTypeController::class, 'active']);
    Route::apiResource('service-types', ServiceTypeController::class);

    // Bookings
    Route::get('/bookings/check-conflict', [BookingController::class, 'checkConflict']);
    Route::get('/bookings/calendar', [BookingController::class, 'calendar']);
    Route::apiResource('bookings', BookingController::class);

    // Invoices
    Route::get('/invoices', [InvoiceController::class, 'index']);
    Route::get('/invoices/{invoice}', [InvoiceController::class, 'show']);
    Route::patch('/invoices/{invoice}', [InvoiceController::class, 'update']);

    // Payments
    Route::get('/payments', [PaymentController::class, 'index']);
    Route::post('/payments', [PaymentController::class, 'store']);
    Route::get('/payments/{payment}', [PaymentController::class, 'show']);

    // Project Tracking
    Route::get('/projects/{booking}/tracking', [ProjectTrackingController::class, 'index']);
    Route::post('/projects/{booking}/tracking', [ProjectTrackingController::class, 'store']);

    // Video Results
    Route::get('/projects/{booking}/results', [VideoResultController::class, 'index']);
    Route::post('/projects/{booking}/results', [VideoResultController::class, 'store']);
    Route::patch('/projects/{booking}/results/{videoResult}', [VideoResultController::class, 'update']);
    Route::delete('/projects/{booking}/results/{videoResult}', [VideoResultController::class, 'destroy']);
    Route::get('/projects/{booking}/copy-message', [VideoResultController::class, 'copyMessage']);

    // Reports
    Route::prefix('reports')->group(function () {
        Route::get('/bookings', [ReportController::class, 'bookings']);
        Route::get('/payments', [ReportController::class, 'payments']);
        Route::get('/revenue', [ReportController::class, 'revenue']);
        Route::get('/projects', [ReportController::class, 'projects']);
    });
});

/*
|--------------------------------------------------------------------------
| Customer Portal Routes (requires auth + customer role)
|--------------------------------------------------------------------------
*/

Route::middleware(['auth:sanctum', 'customer'])->prefix('customer')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::get('/dashboard', [CustomerPortalController::class, 'dashboard']);
    Route::get('/bookings', [CustomerPortalController::class, 'bookings']);
    Route::get('/bookings/{booking}', [CustomerPortalController::class, 'bookingDetail']);
    Route::get('/invoices', [CustomerPortalController::class, 'invoices']);
    Route::get('/invoices/{invoice}', [CustomerPortalController::class, 'invoiceDetail']);
    Route::get('/projects/{booking}/tracking', [CustomerPortalController::class, 'projectTracking']);
    Route::get('/results', [CustomerPortalController::class, 'results']);
});
