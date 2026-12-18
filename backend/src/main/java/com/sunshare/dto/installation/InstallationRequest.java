package com.sunshare.dto.installation;

import com.sunshare.entity.InstallationType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request DTO for creating or updating a renewable energy installation.
 */
public record InstallationRequest(
        @NotBlank(message = "Installation name is required")
        @Size(max = 120, message = "Installation name must not exceed 120 characters")
        String name,

        @NotNull(message = "Installation type is required")
        InstallationType installationType,

        @NotNull(message = "Capacity in kW is required")
        @DecimalMin(value = "0.01", message = "Capacity must be greater than 0 kW")
        BigDecimal capacityKw,

        @NotNull(message = "Commissioning date is required")
        @PastOrPresent(message = "Commissioning date cannot be in the future")
        LocalDate commissioningDate,

        @NotBlank(message = "Location area is required")
        @Size(max = 120, message = "Location area must not exceed 120 characters")
        String locationArea,

        Boolean active
) {
}
