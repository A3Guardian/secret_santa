<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('participants', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('private_key', 32)->unique();
            $table->unsignedBigInteger('assigned_to_id')->nullable();
            $table->timestamp('drawn_at')->nullable();
            $table->timestamps();
        });

        Schema::table('participants', function (Blueprint $table) {
            $table->foreign('assigned_to_id')
                ->references('id')
                ->on('participants')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('participants');
    }
};
