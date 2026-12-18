package com.sunshare.dto.report;

import java.math.BigDecimal;

/**
 * Aggregate totals, participation, and reading completeness across a community energy report.
 */
public record ReportTotalsDto(
        BigDecimal totalGenerationKwh,
        BigDecimal totalConsumptionKwh,
        BigDecimal totalEstimatedAvoidedCo2Kg,
        long approvedReadingsCount,
        long participatingInstallationsCount,
        long totalActiveInstallationsCount,
        long participatingMetersCount,
        BigDecimal readingCompletenessPercent
) {
}
