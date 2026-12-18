package com.sunshare.dto.dashboard;

import com.sunshare.dto.emission.EmissionFactorDto;
import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.dto.reading.ReadingDto;

import java.util.List;

/**
 * Aggregated real-time summary for the Cooperative Coordinator Dashboard.
 */
public record CoordinatorDashboardDto(
        long totalRegisteredMembers,
        long totalInstallations,
        long activeInstallations,
        long totalSubmittedReadings,
        long pendingApprovalsCount,
        long approvedReadingsCount,
        long rejectedReadingsCount,
        long flaggedPostsCount,
        CommunityInsightsDto communityInsights,
        EmissionFactorDto activeEmissionFactor,
        List<ReadingDto> oldestPendingReadings,
        List<RecentReviewActivityDto> recentReviews,
        List<DataQualityAlertDto> dataQualityAlerts
) {
}
