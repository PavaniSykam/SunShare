package com.sunshare.dto.insights;

import java.math.BigDecimal;

/**
 * Single monthly point in an energy generation vs consumption trend series.
 */
public record MonthlyTrendPointDto(
        String period,
        Integer periodYear,
        Integer periodMonth,
        BigDecimal generationKwh,
        BigDecimal consumptionKwh,
        long approvedReadingsCount
) {
}
