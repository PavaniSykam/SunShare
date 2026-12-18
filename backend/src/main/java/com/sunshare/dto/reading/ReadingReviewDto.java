package com.sunshare.dto.reading;

import com.sunshare.entity.ReadingReview;
import com.sunshare.entity.ReviewDecision;

import java.time.Instant;

/**
 * Response DTO representing an immutable review decision in a reading's audit history.
 */
public record ReadingReviewDto(
        Long id,
        Long readingId,
        Long reviewerId,
        String reviewerName,
        ReviewDecision decision,
        String reviewComment,
        Instant reviewedAt
) {
    public static ReadingReviewDto from(ReadingReview review) {
        return new ReadingReviewDto(
                review.getId(),
                review.getReading().getId(),
                review.getReviewer().getId(),
                review.getReviewer().getFullName(),
                review.getDecision(),
                review.getReviewComment(),
                review.getReviewedAt()
        );
    }
}
