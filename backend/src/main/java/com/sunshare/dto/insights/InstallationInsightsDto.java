package com.sunshare.dto.insights;

import java.math.BigDecimal;
import java.util.List;

/**
 * Approved energy summary and monthly time series for a single installation.
 */
public record InstallationInsightsDto(
        Long installationId,
        String installationName,
        BigDecimal capacityKw,
        String dataBasis,
        BigDecimal approvedGenerationKwh,
        BigDecimal approvedConsumptionKwh,
        List<MonthlyTrendPointDto> monthlySeries
) {
}
