package com.sunshare.dto.meter;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request DTO for registering a member consumption meter.
 */
public record MemberMeterRequest(
        @NotBlank(message = "Meter number is required")
        @Size(max = 60, message = "Meter number must not exceed 60 characters")
        String meterNumber,

        @NotBlank(message = "Meter label is required")
        @Size(max = 100, message = "Meter label must not exceed 100 characters")
        String label,

        @NotBlank(message = "Location area is required")
        @Size(max = 120, message = "Location area must not exceed 120 characters")
        String locationArea
) {
}
