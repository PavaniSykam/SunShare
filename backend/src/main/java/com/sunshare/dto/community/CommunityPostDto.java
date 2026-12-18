package com.sunshare.dto.community;

import com.sunshare.entity.CommunityPost;
import com.sunshare.entity.ModerationStatus;
import com.sunshare.entity.PostCategory;

import java.time.Instant;

/**
 * Response DTO representing a community initiative post.
 */
public record CommunityPostDto(
        Long id,
        Long authorId,
        String authorName,
        String title,
        PostCategory category,
        String content,
        String locationArea,
        ModerationStatus moderationStatus,
        String moderationNote,
        Instant createdAt,
        Instant updatedAt
) {
    public static CommunityPostDto from(CommunityPost post) {
        return new CommunityPostDto(
                post.getId(),
                post.getAuthor().getId(),
                post.getAuthor().getFullName(),
                post.getTitle(),
                post.getCategory(),
                post.getContent(),
                post.getLocationArea(),
                post.getModerationStatus(),
                post.getModerationNote(),
                post.getCreatedAt(),
                post.getUpdatedAt()
        );
    }
}
