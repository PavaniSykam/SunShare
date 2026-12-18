package com.sunshare.dto.insights;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Clearly labelled estimated avoided CO2 emissions metadata and assumptions.
 */
public record EmissionEstimateDto(
        BigDecimal estimatedAvoidedCo2Kg,
        BigDecimal factorKgCo2PerKwh,
        String factorSource,
        LocalDate effectiveFrom,
        String disclaimer
) {
}
