package com.sunshare.dto.insights;

import java.math.BigDecimal;
import java.util.List;

/**
 * Aggregated community comparison across areas and installation types, computed strictly from APPROVED readings.
 */
public record CommunityComparisonDto(
        String dataBasis,
        List<AreaComparisonItem> byArea,
        List<TypeComparisonItem> byInstallationType,
        long participatingInstallationsCount,
        long totalActiveInstallationsCount,
        long participatingMetersCount,
        long totalActiveMetersCount,
        BigDecimal installationCompletenessPercent
) {
    public record AreaComparisonItem(
            String area,
            long participatingInstallationsCount,
            BigDecimal approvedGenerationKwh,
            BigDecimal approvedConsumptionKwh,
            BigDecimal estimatedSelfConsumptionKwh,
            long approvedReadingsCount
    ) {
    }

    public record TypeComparisonItem(
            String installationType,
            long participatingInstallationsCount,
            BigDecimal approvedGenerationKwh,
            BigDecimal approvedConsumptionKwh,
            long approvedReadingsCount
    ) {
    }
}
