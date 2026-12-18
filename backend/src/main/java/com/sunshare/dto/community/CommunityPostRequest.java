package com.sunshare.dto.community;

import com.sunshare.entity.PostCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Request DTO for creating a community initiative post.
 */
public record CommunityPostRequest(
        @NotBlank(message = "Post title is required")
        @Size(max = 150, message = "Title must not exceed 150 characters")
        String title,

        @NotNull(message = "Category is required")
        PostCategory category,

        @NotBlank(message = "Content is required")
        @Size(max = 5000, message = "Content must not exceed 5000 characters")
        String content,

        @Size(max = 120, message = "Location area must not exceed 120 characters")
        String locationArea
) {
}
