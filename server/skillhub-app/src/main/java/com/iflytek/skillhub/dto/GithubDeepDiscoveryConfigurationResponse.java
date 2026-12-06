package com.iflytek.skillhub.dto;

import com.iflytek.skillhub.githubsync.GithubDeepDiscoveryConfiguration;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;
import java.util.List;

public record GithubDeepDiscoveryConfigurationResponse(
        long version,
        boolean enabled,
        GithubDeepDiscoveryConfiguration.BudgetProfile budgetProfile,
        List<GithubDeepDiscoveryConfiguration.Exclusion> exclusions,
        @Schema(nullable = true, description = "Empty when no official policy is loaded; enabled configuration does not mean execution is running") String strategyVersion,
        Instant updatedAt,
        @Schema(nullable = true) String updatedBy) {}
