package com.sunshare.controller;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.community.CommunityPostDto;
import com.sunshare.dto.community.CommunityPostRequest;
import com.sunshare.dto.community.ModerationRequest;
import com.sunshare.entity.ModerationStatus;
import com.sunshare.entity.PostCategory;
import com.sunshare.service.CommunityPostService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for creating, browsing, and moderating community initiative posts.
 */
@RestController
@RequestMapping("/api/community-posts")
public class CommunityPostController {

    private final CommunityPostService communityPostService;

    public CommunityPostController(CommunityPostService communityPostService) {
        this.communityPostService = communityPostService;
    }

    @PostMapping
    public ResponseEntity<CommunityPostDto> create(@Valid @RequestBody CommunityPostRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(communityPostService.create(request));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<CommunityPostDto>> list(
            @RequestParam(name = "category", required = false) PostCategory category,
            @RequestParam(name = "area", required = false) String area,
            @RequestParam(name = "status", required = false) ModerationStatus status,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(communityPostService.list(category, area, status, page, size));
    }

    @PatchMapping("/{id}/moderate")
    public ResponseEntity<CommunityPostDto> moderate(
            @PathVariable("id") Long id,
            @Valid @RequestBody ModerationRequest request) {
        return ResponseEntity.ok(communityPostService.moderate(id, request));
    }
}
