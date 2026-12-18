package com.sunshare.controller;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.dashboard.RecentReviewActivityDto;
import com.sunshare.dto.reading.ReadingDto;
import com.sunshare.dto.reading.ReadingRequest;
import com.sunshare.dto.reading.ReadingReviewDto;
import com.sunshare.dto.reading.ReviewOutcomeDto;
import com.sunshare.dto.reading.ReviewRequest;
import com.sunshare.entity.ReadingStatus;
import com.sunshare.entity.ReviewDecision;
import com.sunshare.service.ReadingService;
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

import java.util.List;

/**
 * REST endpoints for submitting monthly readings, viewing history, and coordinator reviews.
 */
@RestController
@RequestMapping("/api/readings")
public class ReadingController {

    private final ReadingService readingService;

    public ReadingController(ReadingService readingService) {
        this.readingService = readingService;
    }

    @PostMapping
    public ResponseEntity<ReadingDto> submit(@Valid @RequestBody ReadingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(readingService.submit(request));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<ReadingDto>> list(
            @RequestParam(name = "status", required = false) ReadingStatus status,
            @RequestParam(name = "year", required = false) Integer year,
            @RequestParam(name = "month", required = false) Integer month,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(readingService.list(status, year, month, page, size));
    }

    @GetMapping("/pending")
    public ResponseEntity<PagedResponse<ReadingDto>> listPending(
            @RequestParam(name = "year", required = false) Integer year,
            @RequestParam(name = "month", required = false) Integer month,
            @RequestParam(name = "sourceType", required = false) String sourceType,
            @RequestParam(name = "search", required = false) String search,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(readingService.listPending(year, month, sourceType, search, page, size));
    }

    @GetMapping("/reviews")
    public ResponseEntity<PagedResponse<RecentReviewActivityDto>> listReviewHistory(
            @RequestParam(name = "decision", required = false) ReviewDecision decision,
            @RequestParam(name = "search", required = false) String search,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(readingService.listReviewHistory(decision, search, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReadingDto> getById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(readingService.getById(id));
    }

    @PatchMapping("/{id}/review")
    public ResponseEntity<ReviewOutcomeDto> review(
            @PathVariable("id") Long id,
            @Valid @RequestBody ReviewRequest request) {
        return ResponseEntity.ok(readingService.review(id, request));
    }

    @GetMapping("/{id}/reviews")
    public ResponseEntity<List<ReadingReviewDto>> getReviews(@PathVariable("id") Long id) {
        return ResponseEntity.ok(readingService.getReviewHistory(id));
    }
}
