package com.sunshare.dto.report;

import java.math.BigDecimal;

/**
 * Monthly row in the community energy and estimated avoided emissions report.
 */
public record ReportMonthRowDto(
        String period,
        BigDecimal approvedGenerationKwh,
        BigDecimal approvedConsumptionKwh,
        BigDecimal estimatedAvoidedCo2Kg,
        long approvedReadingsCount
) {
}
