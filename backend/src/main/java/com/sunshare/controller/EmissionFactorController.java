package com.sunshare.controller;

import com.sunshare.dto.emission.EmissionFactorDto;
import com.sunshare.dto.emission.EmissionFactorRequest;
import com.sunshare.service.EmissionFactorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints for viewing and configuring grid CO2 emission factors.
 */
@RestController
@RequestMapping("/api/emission-factors")
public class EmissionFactorController {

    private final EmissionFactorService emissionFactorService;

    public EmissionFactorController(EmissionFactorService emissionFactorService) {
        this.emissionFactorService = emissionFactorService;
    }

    @GetMapping
    public ResponseEntity<List<EmissionFactorDto>> listAll() {
        return ResponseEntity.ok(emissionFactorService.listAll());
    }

    @PostMapping
    public ResponseEntity<EmissionFactorDto> create(@Valid @RequestBody EmissionFactorRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(emissionFactorService.create(request));
    }
}
