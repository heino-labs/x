package com.iflytek.skillhub.controller.portal;

import com.iflytek.skillhub.controller.BaseApiController;
import com.iflytek.skillhub.dto.ApiResponse;
import com.iflytek.skillhub.dto.ApiResponseFactory;
import com.iflytek.skillhub.dto.GithubDiscoveryEntryEnabledRequest;
import com.iflytek.skillhub.dto.GithubDiscoveryEntryResponse;
import com.iflytek.skillhub.dto.GithubTeamRepositoryRequest;
import com.iflytek.skillhub.dto.GithubTeamSourceVisibilityRequest;
import com.iflytek.skillhub.dto.GithubSyncRunSummaryResponse;
import com.iflytek.skillhub.dto.GithubSyncSourceSummaryResponse;
import com.iflytek.skillhub.dto.GithubSyncSkillPathResponse;
import com.iflytek.skillhub.dto.GithubSyncManualBindingRequest;
import com.iflytek.skillhub.dto.GithubSyncManualBindingResponse;
import com.iflytek.skillhub.dto.GithubSourceIgnoreRequest;
import com.iflytek.skillhub.dto.GithubSourceIgnoreResponse;
import com.iflytek.skillhub.dto.GithubSourceRescanResponse;
import com.iflytek.skillhub.dto.GithubSyncRetrySkillRequest;
import com.iflytek.skillhub.dto.PageResponse;
import com.iflytek.skillhub.service.AuditRequestContext;
import com.iflytek.skillhub.service.GithubTeamSourceAppService;
import com.iflytek.skillhub.service.GithubSourceIgnoreAppService;
import com.iflytek.skillhub.service.GithubSyncManualBindingAppService;
import com.iflytek.skillhub.service.GithubSourceRescanAppService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping({"/api/v1/namespaces/{namespaceSlug}/github-sources",
        "/api/web/namespaces/{namespaceSlug}/github-sources"})
public class GithubTeamSourceController extends BaseApiController {
    private final GithubTeamSourceAppService sources;
    private final GithubSourceIgnoreAppService ignores;
    private final GithubSyncManualBindingAppService manualBindings;
    private final GithubSourceRescanAppService rescans;

    public GithubTeamSourceController(ApiResponseFactory responseFactory, GithubTeamSourceAppService sources,
                                      GithubSourceIgnoreAppService ignores,
                                      GithubSyncManualBindingAppService manualBindings,
                                      GithubSourceRescanAppService rescans) {
        super(responseFactory);
        this.sources = sources;
        this.ignores = ignores;
        this.manualBindings = manualBindings;
        this.rescans = rescans;
    }

    @PostMapping("/resolved/{sourceId}/rescan")
    @Operation(summary = "Schedule a recheck of a team GitHub source on the existing task queue")
    public ApiResponse<GithubSourceRescanResponse> rescan(
            @PathVariable String namespaceSlug, @PathVariable long sourceId,
            @RequestAttribute("userId") String userId, HttpServletRequest request) {
        return ok("response.success.updated", rescans.team(namespaceSlug, sourceId, userId,
                AuditRequestContext.from(request)));
    }

    @PostMapping("/resolved/{sourceId}/retry-rejected-skill")
    @Operation(summary = "Re-collect and resubmit a rejected team GitHub Skill for review")
    public ApiResponse<GithubSourceRescanResponse> retryRejectedSkill(
            @PathVariable String namespaceSlug, @PathVariable long sourceId,
            @Valid @RequestBody GithubSyncRetrySkillRequest body,
            @RequestAttribute("userId") String userId, HttpServletRequest request) {
        return ok("response.success.updated", rescans.retryTeamSkill(namespaceSlug, sourceId,
                body.skillPath(), userId, AuditRequestContext.from(request)));
    }

    @PostMapping("/conflicts/{ingestionId}/bind-skill")
    @Operation(summary = "Confirm the binding between a team GitHub source and an existing Skill ID")
    public ApiResponse<GithubSyncManualBindingResponse> bindExistingSkill(
            @PathVariable String namespaceSlug, @PathVariable UUID ingestionId,
            @Valid @RequestBody GithubSyncManualBindingRequest body,
            @RequestAttribute("userId") String userId, HttpServletRequest request) {
        return ok("response.success.updated", manualBindings.bindTeam(
                namespaceSlug, ingestionId, body.skillId(), body.reason(), userId,
                AuditRequestContext.from(request)));
    }

    @GetMapping
    @Operation(summary = "View the public repository source configuration for a team GitHub source")
    public ApiResponse<List<GithubDiscoveryEntryResponse>> list(
            @PathVariable String namespaceSlug, @RequestAttribute("userId") String userId) {
        return ok("response.success.read", sources.list(namespaceSlug, userId));
    }

    @GetMapping("/resolved")
    @Operation(summary = "Page through resolved team GitHub sources and ingestion progress")
    public ApiResponse<PageResponse<GithubSyncSourceSummaryResponse>> resolved(
            @PathVariable String namespaceSlug, @RequestAttribute("userId") String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok("response.success.read", sources.resolvedSources(namespaceSlug, userId, page, size));
    }

    @GetMapping("/runs")
    @Operation(summary = "Page through discovery and collection runs for team GitHub sources")
    public ApiResponse<PageResponse<GithubSyncRunSummaryResponse>> runs(
            @PathVariable String namespaceSlug, @RequestAttribute("userId") String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok("response.success.read", sources.runs(namespaceSlug, userId, page, size));
    }

    @GetMapping("/resolved/{sourceId}/skills")
    @Operation(summary = "Page through per-Skill path status for team GitHub sources")
    public ApiResponse<PageResponse<GithubSyncSkillPathResponse>> skillPaths(
            @PathVariable String namespaceSlug, @PathVariable long sourceId,
            @RequestAttribute("userId") String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok("response.success.read", sources.skillPaths(
                namespaceSlug, userId, sourceId, page, size));
    }

    @GetMapping("/resolved/{sourceId}/ignore-patterns")
    @Operation(summary = "View candidate path ignore rules for a team GitHub source")
    public ApiResponse<GithubSourceIgnoreResponse> ignorePatterns(
            @PathVariable String namespaceSlug, @PathVariable long sourceId,
            @RequestAttribute("userId") String userId) {
        return ok("response.success.read", ignores.team(namespaceSlug, sourceId, userId));
    }

    @PutMapping("/resolved/{sourceId}/ignore-patterns")
    @Operation(summary = "Set candidate path ignore rules for a team GitHub source")
    public ApiResponse<GithubSourceIgnoreResponse> updateIgnorePatterns(
            @PathVariable String namespaceSlug, @PathVariable long sourceId,
            @Valid @RequestBody GithubSourceIgnoreRequest body,
            @RequestAttribute("userId") String userId, HttpServletRequest request) {
        return ok("response.success.updated", ignores.updateTeam(namespaceSlug, sourceId,
                body.ignorePatterns(), userId, AuditRequestContext.from(request)));
    }

    @PostMapping
    @Operation(summary = "Register a public GitHub repository for a team")
    public ApiResponse<GithubDiscoveryEntryResponse> create(
            @PathVariable String namespaceSlug, @Valid @RequestBody GithubTeamRepositoryRequest body,
            @RequestAttribute("userId") String userId, HttpServletRequest request) {
        return ok("response.success.created", sources.create(namespaceSlug, body, userId,
                AuditRequestContext.from(request)));
    }

    @PutMapping("/{entryId}/enabled")
    @Operation(summary = "Pause or resume team GitHub source sync")
    public ApiResponse<GithubDiscoveryEntryResponse> setEnabled(
            @PathVariable String namespaceSlug, @PathVariable UUID entryId,
            @Valid @RequestBody GithubDiscoveryEntryEnabledRequest body,
            @RequestAttribute("userId") String userId, HttpServletRequest request) {
        return ok("response.success.updated", sources.setEnabled(namespaceSlug, entryId, body.enabled(),
                userId, AuditRequestContext.from(request)));
    }

    @PutMapping("/{entryId}/visibility")
    @Operation(summary = "Set the visibility scope for content imported later from a team source")
    public ApiResponse<GithubDiscoveryEntryResponse> setVisibility(
            @PathVariable String namespaceSlug, @PathVariable UUID entryId,
            @Valid @RequestBody GithubTeamSourceVisibilityRequest body,
            @RequestAttribute("userId") String userId, HttpServletRequest request) {
        return ok("response.success.updated", sources.setVisibility(namespaceSlug, entryId, body.visibility(),
                userId, AuditRequestContext.from(request)));
    }
}
