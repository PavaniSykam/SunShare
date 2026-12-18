package com.sunshare.controller;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.installation.DeleteResultDto;
import com.sunshare.dto.installation.InstallationDto;
import com.sunshare.dto.installation.InstallationRequest;
import com.sunshare.entity.InstallationType;
import com.sunshare.service.InstallationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for registering, listing, updating, and deactivating/deleting renewable installations.
 */
@RestController
@RequestMapping("/api/installations")
public class InstallationController {

    private final InstallationService installationService;

    public InstallationController(InstallationService installationService) {
        this.installationService = installationService;
    }

    @PostMapping
    public ResponseEntity<InstallationDto> create(@Valid @RequestBody InstallationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(installationService.create(request));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<InstallationDto>> list(
            @RequestParam(name = "area", required = false) String area,
            @RequestParam(name = "type", required = false) InstallationType type,
            @RequestParam(name = "activeOnly", defaultValue = "false") boolean activeOnly,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(installationService.list(area, type, activeOnly, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InstallationDto> getById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(installationService.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<InstallationDto> update(
            @PathVariable("id") Long id,
            @Valid @RequestBody InstallationRequest request) {
        return ResponseEntity.ok(installationService.update(id, request));
    }

    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<InstallationDto> deactivate(@PathVariable("id") Long id) {
        return ResponseEntity.ok(installationService.deactivate(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<DeleteResultDto> delete(@PathVariable("id") Long id) {
        return ResponseEntity.ok(installationService.delete(id));
    }
}
