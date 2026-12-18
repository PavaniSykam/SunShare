package com.sunshare.controller;

import com.sunshare.dto.report.EnergyReportDto;
import com.sunshare.service.ReportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for coordinator energy reports and CSV downloads.
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/energy")
    public ResponseEntity<EnergyReportDto> getEnergyReport(
            @RequestParam(name = "fromYear", required = false) Integer fromYear,
            @RequestParam(name = "fromMonth", required = false) Integer fromMonth,
            @RequestParam(name = "toYear", required = false) Integer toYear,
            @RequestParam(name = "toMonth", required = false) Integer toMonth) {
        return ResponseEntity.ok(reportService.generateReport(fromYear, fromMonth, toYear, toMonth));
    }

    @GetMapping("/energy/export")
    public ResponseEntity<String> exportEnergyReportCsv(
            @RequestParam(name = "fromYear", required = false) Integer fromYear,
            @RequestParam(name = "fromMonth", required = false) Integer fromMonth,
            @RequestParam(name = "toYear", required = false) Integer toYear,
            @RequestParam(name = "toMonth", required = false) Integer toMonth) {
        String csv = reportService.exportCsv(fromYear, fromMonth, toYear, toMonth);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"sunshare-energy-report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv);
    }
}
