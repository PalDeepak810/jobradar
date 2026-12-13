package com.jobradar.backend.DTO;

public record AuthResponse(String token, String tokenType, long expiresIn, UserResponse user) {
}
