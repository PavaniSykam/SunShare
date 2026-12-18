package com.sunshare.dto.community;

import com.sunshare.entity.ModerationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Request DTO for coordinator moderation of a community post.
 */
public record ModerationRequest(
        @NotNull(message = "Moderation status is required")
        ModerationStatus moderationStatus,

        @Size(max = 500, message = "Moderation note must not exceed 500 characters")
        String moderationNote
) {
}
