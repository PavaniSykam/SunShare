package com.sunshare.dto.auth;

/**
 * Response DTO containing the issued JWT and authenticated user summary.
 */
public record AuthResponse(
        String token,
        String tokenType,
        long expiresInSeconds,
        UserSummaryDto user
) {
}
