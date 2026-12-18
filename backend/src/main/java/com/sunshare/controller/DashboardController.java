package com.sunshare.controller;

import com.sunshare.dto.dashboard.CoordinatorDashboardDto;
import com.sunshare.dto.dashboard.MemberDashboardDto;
import com.sunshare.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints returning live database-backed dashboard summaries for Member and Coordinator roles.
 */
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/member")
    public ResponseEntity<MemberDashboardDto> memberDashboard() {
        return ResponseEntity.ok(dashboardService.getMemberDashboard());
    }

    @GetMapping("/coordinator")
    public ResponseEntity<CoordinatorDashboardDto> coordinatorDashboard() {
        return ResponseEntity.ok(dashboardService.getCoordinatorDashboard());
    }
}
