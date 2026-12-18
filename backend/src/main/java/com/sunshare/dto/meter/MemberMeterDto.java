package com.sunshare.dto.meter;

import com.sunshare.entity.MemberMeter;

import java.time.Instant;

/**
 * Response DTO representing a member electricity consumption meter.
 */
public record MemberMeterDto(
        Long id,
        Long ownerId,
        String ownerName,
        String meterNumber,
        String label,
        String locationArea,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
    public static MemberMeterDto from(MemberMeter meter) {
        return new MemberMeterDto(
                meter.getId(),
                meter.getOwner().getId(),
                meter.getOwner().getFullName(),
                meter.getMeterNumber(),
                meter.getLabel(),
                meter.getLocationArea(),
                meter.isActive(),
                meter.getCreatedAt(),
                meter.getUpdatedAt()
        );
    }
}
