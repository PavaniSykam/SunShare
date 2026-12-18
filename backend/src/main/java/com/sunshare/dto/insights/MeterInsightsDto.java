package com.sunshare.dto.insights;

import java.math.BigDecimal;
import java.util.List;

/**
 * Approved consumption summary and monthly time series for a single member meter.
 */
public record MeterInsightsDto(
        Long meterId,
        String meterNumber,
        String label,
        String dataBasis,
        BigDecimal approvedConsumptionKwh,
        List<MonthlyTrendPointDto> monthlySeries
) {
}
