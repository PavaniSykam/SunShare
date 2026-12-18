package com.sunshare.dto.notification;

import com.sunshare.entity.Notification;

import java.time.Instant;

/**
 * Response DTO representing a user notification.
 */
public record NotificationDto(
        Long id,
        Long relatedReadingId,
        String title,
        String message,
        boolean read,
        Instant createdAt
) {
    public static NotificationDto from(Notification notification) {
        return new NotificationDto(
                notification.getId(),
                notification.getRelatedReading() != null ? notification.getRelatedReading().getId() : null,
                notification.getTitle(),
                notification.getMessage(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }
}
