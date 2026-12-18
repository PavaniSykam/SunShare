package com.sunshare.repository;

import com.sunshare.entity.CommunityPost;
import com.sunshare.entity.ModerationStatus;
import com.sunshare.entity.PostCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Repository for community initiative posts.
 */
public interface CommunityPostRepository extends JpaRepository<CommunityPost, Long> {

    @Query("""
        SELECT p FROM CommunityPost p
        WHERE (:status IS NULL OR p.moderationStatus = :status)
          AND (:category IS NULL OR p.category = :category)
          AND (:area IS NULL OR LOWER(p.locationArea) LIKE LOWER(CONCAT('%', :area, '%')))
        ORDER BY p.createdAt DESC
        """)
    Page<CommunityPost> searchPosts(
            @Param("status") ModerationStatus status,
            @Param("category") PostCategory category,
            @Param("area") String area,
            Pageable pageable);

    long countByModerationStatus(ModerationStatus status);

    boolean existsByTitleIgnoreCase(String title);
}
