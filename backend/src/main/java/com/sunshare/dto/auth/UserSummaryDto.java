package com.sunshare.dto.auth;

import com.sunshare.entity.Role;

/**
 * Safe public user profile DTO returned by /api/auth/* endpoints.
 */
public record UserSummaryDto(
        Long id,
        String fullName,
        String email,
        Role role,
        String locality,
        boolean prosumer,
        long installationCount,
        long meterCount
) {
}
