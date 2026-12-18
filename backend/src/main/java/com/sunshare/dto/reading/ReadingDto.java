package com.sunshare.dto.reading;

import com.sunshare.entity.EnergyReading;
import com.sunshare.entity.ReadingReview;
import com.sunshare.entity.ReadingStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Response DTO representing a monthly energy reading, its source metadata,
 * and optional latest coordinator review summary.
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
        String latestReviewComment,
        String latestReviewerName,
        Instant latestReviewedAt,
        Instant createdAt,
        Instant updatedAt
) {
    public static ReadingDto from(EnergyReading reading) {
        return from(reading, null);
    }

    public static ReadingDto from(EnergyReading reading, ReadingReview latestReview) {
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
                latestReview != null ? latestReview.getReviewComment() : null,
                latestReview != null ? latestReview.getReviewer().getFullName() : null,
                latestReview != null ? latestReview.getReviewedAt() : null,
                reading.getCreatedAt(),
                reading.getUpdatedAt()
        );
    }
}
