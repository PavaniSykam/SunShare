package com.sunshare.dto.reading;

import com.sunshare.entity.EnergyReading;
import com.sunshare.entity.ReadingStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Response DTO representing a monthly energy reading and its source metadata.
 */
public record ReadingDto(
        Long id,
        String sourceType,
        Long sourceId,
        String sourceName,
        Long submittedById,
        String submittedByName,
        Long correctsReadingId,
        Integer periodYear,
        Integer periodMonth,
        LocalDate periodStartDate,
        LocalDate periodEndDate,
        BigDecimal generationKwh,
        BigDecimal consumptionKwh,
        ReadingStatus status,
        String notes,
        Instant createdAt,
        Instant updatedAt
) {
    public static ReadingDto from(EnergyReading reading) {
        boolean isInstallation = reading.getInstallation() != null;
        String sourceType = isInstallation ? "INSTALLATION" : "METER";
        Long sourceId = isInstallation
                ? reading.getInstallation().getId()
                : reading.getMemberMeter().getId();
        String sourceName = isInstallation
                ? reading.getInstallation().getName()
                : reading.getMemberMeter().getLabel();

        return new ReadingDto(
                reading.getId(),
                sourceType,
                sourceId,
                sourceName,
                reading.getSubmittedBy().getId(),
                reading.getSubmittedBy().getFullName(),
                reading.getCorrectsReading() != null ? reading.getCorrectsReading().getId() : null,
                reading.getPeriodYear(),
                reading.getPeriodMonth(),
                reading.getPeriodStartDate(),
                reading.getPeriodEndDate(),
                reading.getGenerationKwh(),
                reading.getConsumptionKwh(),
                reading.getStatus(),
                reading.getNotes(),
                reading.getCreatedAt(),
                reading.getUpdatedAt()
        );
    }
}
