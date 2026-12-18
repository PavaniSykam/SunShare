package com.sunshare.service;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.community.CommunityPostDto;
import com.sunshare.dto.community.CommunityPostRequest;
import com.sunshare.dto.community.ModerationRequest;
import com.sunshare.entity.CommunityPost;
import com.sunshare.entity.ModerationStatus;
import com.sunshare.entity.PostCategory;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.exception.ResourceNotFoundException;
import com.sunshare.repository.CommunityPostRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles community initiative post creation, visibility filtering, and coordinator moderation.
 */
@Service
public class CommunityPostService {

    private final CommunityPostRepository postRepository;
    private final CurrentUserService currentUserService;

    public CommunityPostService(
            CommunityPostRepository postRepository,
            CurrentUserService currentUserService) {
        this.postRepository = postRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public CommunityPostDto create(CommunityPostRequest request) {
        User author = currentUserService.getCurrentUser();

        CommunityPost post = new CommunityPost();
        post.setAuthor(author);
        post.setTitle(request.title().trim());
        post.setCategory(request.category());
        post.setContent(request.content().trim());
        post.setLocationArea(request.locationArea() != null ? request.locationArea().trim() : null);
        post.setModerationStatus(ModerationStatus.VISIBLE);

        return CommunityPostDto.from(postRepository.save(post));
    }

    @Transactional(readOnly = true)
    public PagedResponse<CommunityPostDto> list(
            PostCategory category, String area, ModerationStatus status, int page, int size) {
        User currentUser = currentUserService.getCurrentUser();
        ModerationStatus effectiveStatus = currentUser.getRole() == Role.COORDINATOR
                ? status
                : ModerationStatus.VISIBLE;
        String normalizedArea = (area != null && !area.isBlank()) ? area.trim() : null;

        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<CommunityPostDto> result = postRepository
                .searchPosts(effectiveStatus, category, normalizedArea, pageable)
                .map(CommunityPostDto::from);

        return PagedResponse.from(result);
    }

    @Transactional
    @PreAuthorize("hasRole('COORDINATOR')")
    public CommunityPostDto moderate(Long id, ModerationRequest request) {
        User coordinator = currentUserService.getCurrentUser();
        CommunityPost post = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Community post not found with id: " + id));

        post.setModerationStatus(request.moderationStatus());
        post.setModeratedBy(coordinator);
        post.setModerationNote(request.moderationNote() != null ? request.moderationNote().trim() : null);

        return CommunityPostDto.from(postRepository.save(post));
    }
}
