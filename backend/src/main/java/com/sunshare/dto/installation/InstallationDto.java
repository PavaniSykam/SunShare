package com.sunshare.dto.installation;

import com.sunshare.entity.Installation;
import com.sunshare.entity.InstallationType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Response DTO representing a renewable energy installation.
 */
public record InstallationDto(
        Long id,
        Long ownerId,
        String ownerName,
        String name,
        InstallationType installationType,
        BigDecimal capacityKw,
        LocalDate commissioningDate,
        String locationArea,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
    public static InstallationDto from(Installation installation) {
        return new InstallationDto(
                installation.getId(),
                installation.getOwner().getId(),
                installation.getOwner().getFullName(),
                installation.getName(),
                installation.getInstallationType(),
                installation.getCapacityKw(),
                installation.getCommissioningDate(),
                installation.getLocationArea(),
                installation.isActive(),
                installation.getCreatedAt(),
                installation.getUpdatedAt()
        );
    }
}
