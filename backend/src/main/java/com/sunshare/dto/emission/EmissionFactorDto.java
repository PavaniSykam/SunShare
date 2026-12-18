package com.sunshare.dto.emission;

import com.sunshare.entity.EmissionFactor;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Response DTO representing a documented CO2 emission factor.
 */
public record EmissionFactorDto(
        Long id,
        BigDecimal kgCo2PerKwh,
        String sourceName,
        String region,
        LocalDate effectiveFrom,
        LocalDate effectiveTo,
        boolean active
) {
    public static EmissionFactorDto from(EmissionFactor factor) {
        return new EmissionFactorDto(
                factor.getId(),
                factor.getKgCo2PerKwh(),
                factor.getSourceName(),
                factor.getRegion(),
                factor.getEffectiveFrom(),
                factor.getEffectiveTo(),
                factor.isActive()
        );
    }
}
