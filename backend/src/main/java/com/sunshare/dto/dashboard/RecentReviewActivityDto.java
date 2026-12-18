package com.sunshare.dto.dashboard;

import com.sunshare.entity.ReadingReview;
import com.sunshare.entity.ReviewDecision;

import java.time.Instant;

/**
 * Summary of a recent coordinator reading review for the Coordinator Dashboard feed.
 */
public record RecentReviewActivityDto(
        Long reviewId,
        Long readingId,
        String sourceName,
        String period,
        String submittedByName,
        String reviewerName,
        ReviewDecision decision,
        String reviewComment,
        Instant reviewedAt
) {
    public static RecentReviewActivityDto from(ReadingReview review) {
        var r = review.getReading();
        String sourceName = r.getInstallation() != null
                ? r.getInstallation().getName()
                : r.getMemberMeter().getLabel();
        String period = String.format("%d-%02d", r.getPeriodYear(), r.getPeriodMonth());
        return new RecentReviewActivityDto(
                review.getId(),
                r.getId(),
                sourceName,
                period,
                r.getSubmittedBy().getFullName(),
                review.getReviewer().getFullName(),
                review.getDecision(),
                review.getReviewComment(),
                review.getReviewedAt()
        );
    }
}
