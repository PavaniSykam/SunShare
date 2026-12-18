package com.sunshare.dto.reading;

import com.sunshare.entity.ReviewDecision;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Request DTO used by a cooperative coordinator to approve or reject a pending reading.
 */
public record ReviewRequest(
        @NotNull(message = "Review decision is required")
        ReviewDecision decision,

        @Size(max = 1000, message = "Review comment must not exceed 1000 characters")
        String reviewComment
) {
}
