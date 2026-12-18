package com.sunshare.dto.report;

import java.math.BigDecimal;

/**
 * Aggregate totals across all months included in a community energy report.
 */
public record ReportTotalsDto(
        BigDecimal totalGenerationKwh,
        BigDecimal totalConsumptionKwh,
        BigDecimal totalEstimatedAvoidedCo2Kg
) {
}
