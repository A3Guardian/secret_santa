<?php

use App\Http\Controllers\Api\Admin\AuthController;
use App\Http\Controllers\Api\Admin\ParticipantController;
use App\Http\Controllers\Api\Admin\RestrictionController;
use App\Http\Controllers\Api\DrawController;
use App\Http\Middleware\AdminAuth;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::prefix('member')->group(function () {
        Route::post('/enter', [DrawController::class, 'enter']);
        Route::post('/draw', [DrawController::class, 'draw']);
    });

    Route::prefix('admin')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);

        Route::middleware(AdminAuth::class)->group(function () {
            Route::get('/participants', [ParticipantController::class, 'index']);
            Route::post('/participants', [ParticipantController::class, 'store']);
            Route::post('/participants/reset-all-draws', [ParticipantController::class, 'resetAllDraws']);
            Route::delete('/participants/{participant}', [ParticipantController::class, 'destroy']);
            Route::post('/participants/{participant}/regenerate-key', [ParticipantController::class, 'regenerateKey']);
            Route::post('/participants/{participant}/reset-draw', [ParticipantController::class, 'resetDraw']);

            Route::get('/restrictions', [RestrictionController::class, 'index']);
            Route::post('/restrictions', [RestrictionController::class, 'store']);
            Route::delete('/restrictions/{restriction}', [RestrictionController::class, 'destroy']);
        });
    });
});

Route::view('/{any?}', 'app')->where('any', '.*');
