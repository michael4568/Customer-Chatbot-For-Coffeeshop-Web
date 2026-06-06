package com.coffeeshop.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api")
@Tag(name = "Health", description = "Service Health Check APIs")
public class HealthController {

    @Value("${spring.application.name:coffeeshop-backend}")
    private String appName;

    private final Instant startTime = Instant.now();

    @GetMapping("/health")
    @Operation(summary = "Health check", description = "Returns the health status of the backend service")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", appName,
                "timestamp", Instant.now().toString(),
                "uptime", java.time.Duration.between(startTime, Instant.now()).toString()
        ));
    }
}
