package com.sunshare.controller;

import com.sunshare.dto.insights.CommunityComparisonDto;
import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.dto.insights.InstallationInsightsDto;
import com.sunshare.dto.insights.MeterInsightsDto;
import com.sunshare.dto.insights.SolarWindowConfigDto;
import com.sunshare.dto.insights.TrendsResponseDto;
import com.sunshare.service.InsightsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints exposing official APPROVED-only community and installation energy insights.
 */
@RestController
@RequestMapping("/api/insights")
public class InsightsController {

    private final InsightsService insightsService;

    public InsightsController(InsightsService insightsService) {
        this.insightsService = insightsService;
    }

    @GetMapping("/community")
    public ResponseEntity<CommunityInsightsDto> community(
            @RequestParam(name = "year", required = false) Integer year,
            @RequestParam(name = "month", required = false) Integer month) {
        return ResponseEntity.ok(insightsService.getCommunityInsights(year, month));
    }

    @GetMapping("/installation/{id}")
    public ResponseEntity<InstallationInsightsDto> installation(@PathVariable("id") Long id) {
        return ResponseEntity.ok(insightsService.getInstallationInsights(id));
    }

    @GetMapping("/meter/{id}")
    public ResponseEntity<MeterInsightsDto> meter(@PathVariable("id") Long id) {
        return ResponseEntity.ok(insightsService.getMeterInsights(id));
    }

    @GetMapping("/trends")
    public ResponseEntity<TrendsResponseDto> trends(@RequestParam(name = "year", required = false) Integer year) {
        return ResponseEntity.ok(insightsService.getCommunityTrends(year));
    }

    @GetMapping("/comparisons")
    public ResponseEntity<CommunityComparisonDto> comparisons(
            @RequestParam(name = "year", required = false) Integer year,
            @RequestParam(name = "month", required = false) Integer month) {
        return ResponseEntity.ok(insightsService.getCommunityComparisons(year, month));
    }

    @GetMapping("/solar-window")
    public ResponseEntity<SolarWindowConfigDto> solarWindow() {
        return ResponseEntity.ok(insightsService.getSolarWindowConfig());
    }
}
