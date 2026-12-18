package com.sunshare.dto.emission;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request DTO for configuring a CO2 grid emission factor.
 */
public record EmissionFactorRequest(
        @NotNull(message = "kgCo2PerKwh is required")
        @DecimalMin(value = "0.0001", message = "Emission factor must be greater than 0")
        BigDecimal kgCo2PerKwh,

        @NotBlank(message = "Source name is required")
        @Size(max = 200, message = "Source name must not exceed 200 characters")
        String sourceName,

        @NotBlank(message = "Region is required")
        @Size(max = 100, message = "Region must not exceed 100 characters")
        String region,

        @NotNull(message = "Effective from date is required")
        LocalDate effectiveFrom,

        LocalDate effectiveTo
) {
}
