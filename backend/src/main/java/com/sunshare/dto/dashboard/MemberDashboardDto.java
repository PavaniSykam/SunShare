package com.sunshare.dto.dashboard;

import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.dto.insights.MonthlyTrendPointDto;
import com.sunshare.dto.notification.NotificationDto;
import com.sunshare.dto.reading.ReadingDto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Aggregated real-time summary for the Member / Prosumer Dashboard.
 */
public record MemberDashboardDto(
        long totalInstallations,
        long totalMeters,
        BigDecimal totalRecordedGenerationKwh,
        BigDecimal totalRecordedConsumptionKwh,
        long totalReadingsCount,
        long approvedReadingsCount,
        long pendingReadingsCount,
        long rejectedReadingsCount,
        long unreadNotificationsCount,
        List<ReadingDto> recentReadings,
        List<NotificationDto> recentNotifications,
        CommunityInsightsDto communityInsights,
        List<MonthlyTrendPointDto> communityTrends
) {
}
