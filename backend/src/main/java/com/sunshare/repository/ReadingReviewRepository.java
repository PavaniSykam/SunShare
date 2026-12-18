package com.sunshare.repository;

import com.sunshare.entity.ReadingReview;
import com.sunshare.entity.ReviewDecision;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

/**
 * Repository for immutable coordinator ReadingReview history.
 */
public interface ReadingReviewRepository extends JpaRepository<ReadingReview, Long> {

    List<ReadingReview> findByReadingIdOrderByReviewedAtAsc(Long readingId);

    List<ReadingReview> findTop5ByOrderByReviewedAtDesc();

    List<ReadingReview> findByReadingIdInOrderByReviewedAtDesc(Collection<Long> readingIds);

    @Query("""
        SELECT rr FROM ReadingReview rr
        JOIN rr.reading r
        LEFT JOIN r.installation i
        LEFT JOIN r.memberMeter m
        WHERE (:decision IS NULL OR rr.decision = :decision)
          AND (:searchPattern = ''
               OR LOWER(r.submittedBy.fullName) LIKE :searchPattern
               OR LOWER(rr.reviewer.fullName) LIKE :searchPattern
               OR (i IS NOT NULL AND LOWER(i.name) LIKE :searchPattern)
               OR (m IS NOT NULL AND LOWER(m.label) LIKE :searchPattern)
               OR (rr.reviewComment IS NOT NULL AND LOWER(rr.reviewComment) LIKE :searchPattern))
        ORDER BY rr.reviewedAt DESC
        """)
    Page<ReadingReview> searchReviewHistory(
            @Param("decision") ReviewDecision decision,
            @Param("searchPattern") String searchPattern,
            Pageable pageable);
}
