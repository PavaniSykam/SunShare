package com.sunshare.dto.report;

import com.sunshare.dto.emission.EmissionFactorDto;

import java.time.Instant;
import java.util.List;

/**
 * Full monthly community energy report with documented emission factor assumptions and disclaimer.
 */
public record EnergyReportDto(
        String reportPeriod,
        Instant generatedAt,
        String dataBasis,
        EmissionFactorDto emissionFactor,
        String disclaimer,
        List<ReportMonthRowDto> monthlyBreakdown,
        ReportTotalsDto totals
) {
}
