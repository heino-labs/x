package com.iflytek.skillhub.controller.admin;

import com.iflytek.skillhub.auth.rbac.PlatformPrincipal;
import com.iflytek.skillhub.controller.BaseApiController;
import com.iflytek.skillhub.dto.ApiResponse;
import com.iflytek.skillhub.dto.ApiResponseFactory;
import com.iflytek.skillhub.dto.GithubCuratedOwnerRequest;
import com.iflytek.skillhub.dto.GithubCuratedRepositoryRequest;
import com.iflytek.skillhub.dto.GithubDiscoveryEntryEnabledRequest;
import com.iflytek.skillhub.dto.GithubDiscoveryEntryResponse;
import com.iflytek.skillhub.dto.GithubSearchRuleRequest;
import com.iflytek.skillhub.service.AuditRequestContext;
import com.iflytek.skillhub.service.GithubDiscoveryAdminAppService;
import com.iflytek.skillhub.service.GithubSearchPreviewAppService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/github-sync/discovery-entries")
@PreAuthorize("hasRole('SUPER_ADMIN')")
@Tag(name = "GitHub Sync Admin")
public class AdminGithubDiscoveryController extends BaseApiController {
    private final GithubDiscoveryAdminAppService discovery;
    private final GithubSearchPreviewAppService previews;

    public AdminGithubDiscoveryController(ApiResponseFactory responseFactory,
                                          GithubDiscoveryAdminAppService discovery,
                                          GithubSearchPreviewAppService previews) {
        super(responseFactory);
        this.discovery = discovery;
        this.previews = previews;
    }

    @GetMapping
    @Operation(summary = "View GitHub discovery rules and featured entries")
    public ApiResponse<List<GithubDiscoveryEntryResponse>> list() {
        return ok("response.success.read", discovery.list());
    }

    @PostMapping("/search-rules")
    @Operation(summary = "Create a repository search rule, disabled initially")
    public ApiResponse<GithubDiscoveryEntryResponse> createSearchRule(
            @Valid @RequestBody GithubSearchRuleRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal,
            HttpServletRequest request) {
        return ok("response.success.created", discovery.createSearchRule(
                body, principal.userId(), AuditRequestContext.from(request)));
    }

    @PostMapping("/search-rules/preview")
    @Operation(summary = "Preview repository matches for a search rule without registering sources")
    public ApiResponse<GithubSearchPreviewAppService.Preview> previewSearchRule(
            @Valid @RequestBody GithubSearchRuleRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal) {
        return ok("response.success.created", previews.queue(body, principal.userId()));
    }

    @GetMapping("/search-rules/previews/{id}")
    @Operation(summary = "View search rule preview results")
    public ApiResponse<GithubSearchPreviewAppService.Preview> searchRulePreview(@PathVariable UUID id) {
        return ok("response.success.read", previews.get(id));
    }

    @PutMapping("/search-rules/{id}")
    @Operation(summary = "Edit a repository search rule and create a new version")
    public ApiResponse<GithubDiscoveryEntryResponse> updateSearchRule(
            @PathVariable UUID id,
            @Valid @RequestBody GithubSearchRuleRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal,
            HttpServletRequest request) {
        return ok("response.success.updated", discovery.updateSearchRule(
                id, body, principal.userId(), AuditRequestContext.from(request)));
    }

    @PostMapping("/curated-owners")
    @Operation(summary = "Register a featured GitHub user or organization")
    public ApiResponse<GithubDiscoveryEntryResponse> createCuratedOwner(
            @Valid @RequestBody GithubCuratedOwnerRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal,
            HttpServletRequest request) {
        return ok("response.success.created", discovery.createCuratedOwner(
                body, principal.userId(), AuditRequestContext.from(request)));
    }

    @PostMapping("/curated-repositories")
    @Operation(summary = "Register a featured public GitHub repository")
    public ApiResponse<GithubDiscoveryEntryResponse> createCuratedRepository(
            @Valid @RequestBody GithubCuratedRepositoryRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal,
            HttpServletRequest request) {
        return ok("response.success.created", discovery.createCuratedRepository(
                body, principal.userId(), AuditRequestContext.from(request)));
    }

    @PutMapping("/{id}/enabled")
    @Operation(summary = "Enable or disable a GitHub discovery entry")
    public ApiResponse<GithubDiscoveryEntryResponse> setEnabled(
            @PathVariable UUID id,
            @Valid @RequestBody GithubDiscoveryEntryEnabledRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal,
            HttpServletRequest request) {
        return ok("response.success.updated", discovery.setEnabled(
                id, body.enabled(), principal.userId(), AuditRequestContext.from(request)));
    }
}
