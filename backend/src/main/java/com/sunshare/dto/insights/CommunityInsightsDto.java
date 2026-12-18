package com.sunshare.dto.insights;

import java.math.BigDecimal;

/**
 * Aggregated community-wide statistics derived strictly from APPROVED readings.
 */
public record CommunityInsightsDto(
        String dataBasis,
        BigDecimal totalApprovedGenerationKwh,
        BigDecimal totalApprovedConsumptionKwh,
        long participatingInstallationsCount,
        long participatingMetersCount,
        long approvedReadingsCount,
        BigDecimal estimatedSelfConsumptionKwh,
        String selfConsumptionEstimateNote,
        EmissionEstimateDto emissionEstimate
) {
}
