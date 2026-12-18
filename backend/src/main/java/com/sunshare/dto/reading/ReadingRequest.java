package com.sunshare.dto.reading;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request DTO for submitting a monthly generation/consumption reading.
 */
public record ReadingRequest(
        Long installationId,

        Long memberMeterId,

        @NotNull(message = "Period year is required")
        @Min(value = 2000, message = "Period year must be 2000 or later")
        @Max(value = 2100, message = "Period year must be 2100 or earlier")
        Integer periodYear,

        @NotNull(message = "Period month is required")
        @Min(value = 1, message = "Period month must be between 1 and 12")
        @Max(value = 12, message = "Period month must be between 1 and 12")
        Integer periodMonth,

        @NotNull(message = "Period start date is required")
        LocalDate periodStartDate,

        @NotNull(message = "Period end date is required")
        LocalDate periodEndDate,

        @NotNull(message = "Generation kWh is required (use 0 for consumption-only meters)")
        @DecimalMin(value = "0.000", message = "Generation kWh must be 0 or greater")
        BigDecimal generationKwh,

        @NotNull(message = "Consumption kWh is required")
        @DecimalMin(value = "0.000", message = "Consumption kWh must be 0 or greater")
        BigDecimal consumptionKwh,

        @Size(max = 500, message = "Notes must not exceed 500 characters")
        String notes,

        Long correctsReadingId
) {
}
