package com.sunshare.dto.dashboard;

/**
 * Database-derived data quality or moderation alert displayed on the Coordinator Dashboard.
 */
public record DataQualityAlertDto(
        String code,
        String title,
        String severity,
        String message,
        String actionPath
) {
}
