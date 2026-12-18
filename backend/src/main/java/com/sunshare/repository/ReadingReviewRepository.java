package com.sunshare.repository;

import com.sunshare.entity.ReadingReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

/**
 * Repository for immutable coordinator ReadingReview history.
 */
public interface ReadingReviewRepository extends JpaRepository<ReadingReview, Long> {

    List<ReadingReview> findByReadingIdOrderByReviewedAtAsc(Long readingId);

    List<ReadingReview> findTop5ByOrderByReviewedAtDesc();

    List<ReadingReview> findByReadingIdInOrderByReviewedAtDesc(Collection<Long> readingIds);
}
