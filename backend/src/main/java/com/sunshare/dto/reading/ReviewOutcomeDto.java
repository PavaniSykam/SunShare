package com.sunshare.dto.reading;

/**
 * Combined response DTO returned after a coordinator approves or rejects a reading.
 */
public record ReviewOutcomeDto(
        ReadingDto reading,
        ReadingReviewDto latestReview
) {
}
