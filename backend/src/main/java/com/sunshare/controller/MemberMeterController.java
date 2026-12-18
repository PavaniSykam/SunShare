package com.sunshare.controller;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.installation.DeleteResultDto;
import com.sunshare.dto.meter.MemberMeterDto;
import com.sunshare.dto.meter.MemberMeterRequest;
import com.sunshare.service.MemberMeterService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for managing member consumption meters.
 */
@RestController
@RequestMapping("/api/meters")
public class MemberMeterController {

    private final MemberMeterService memberMeterService;

    public MemberMeterController(MemberMeterService memberMeterService) {
        this.memberMeterService = memberMeterService;
    }

    @PostMapping
    public ResponseEntity<MemberMeterDto> create(@Valid @RequestBody MemberMeterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(memberMeterService.create(request));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<MemberMeterDto>> list(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(memberMeterService.list(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MemberMeterDto> getById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(memberMeterService.getById(id));
    }

    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<MemberMeterDto> deactivate(@PathVariable("id") Long id) {
        return ResponseEntity.ok(memberMeterService.deactivate(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<DeleteResultDto> delete(@PathVariable("id") Long id) {
        return ResponseEntity.ok(memberMeterService.delete(id));
    }
}
