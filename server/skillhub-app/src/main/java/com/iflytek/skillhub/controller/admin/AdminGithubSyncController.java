package com.iflytek.skillhub.controller.admin;

import com.iflytek.skillhub.auth.rbac.PlatformPrincipal;
import com.iflytek.skillhub.controller.BaseApiController;
import com.iflytek.skillhub.dto.ApiResponse;
import com.iflytek.skillhub.dto.ApiResponseFactory;
import com.iflytek.skillhub.dto.GithubSyncAdmissionPolicyResponse;
import com.iflytek.skillhub.dto.GithubSyncAdmissionPolicyUpdateRequest;
import com.iflytek.skillhub.dto.GithubSyncRunSummaryResponse;
import com.iflytek.skillhub.dto.GithubSyncRunDetailResponse;
import com.iflytek.skillhub.dto.GithubSyncRunTaskResponse;
import com.iflytek.skillhub.dto.GithubSyncRunPathResponse;
import com.iflytek.skillhub.dto.GithubSyncWorkerStatusResponse;
import com.iflytek.skillhub.dto.GithubSyncSourceSummaryResponse;
import com.iflytek.skillhub.dto.GithubSyncSkillPathResponse;
import com.iflytek.skillhub.dto.GithubSyncManualBindingRequest;
import com.iflytek.skillhub.dto.GithubSyncManualBindingResponse;
import com.iflytek.skillhub.dto.GithubSourceIgnoreRequest;
import com.iflytek.skillhub.dto.GithubSourceIgnoreResponse;
import com.iflytek.skillhub.dto.GithubSourceRescanResponse;
import com.iflytek.skillhub.dto.GithubSyncRetrySkillRequest;
import com.iflytek.skillhub.dto.GithubSyncSchedulePolicyRequest;
import com.iflytek.skillhub.dto.GithubSyncSchedulePolicyResponse;
import com.iflytek.skillhub.dto.PageResponse;
import com.iflytek.skillhub.dto.GithubSyncRepositoryResponse.RunKind;
import com.iflytek.skillhub.dto.GithubSyncRepositoryResponse.RunStatus;
import com.iflytek.skillhub.githubsync.GithubSyncAdmissionPolicy;
import com.iflytek.skillhub.repository.GithubSyncManagementQueryRepository;
import com.iflytek.skillhub.repository.GithubSyncWorkerPresenceRepository;
import com.iflytek.skillhub.service.AuditRequestContext;
import com.iflytek.skillhub.service.GithubSyncAdmissionPolicyAppService;
import com.iflytek.skillhub.service.GithubSourceIgnoreAppService;
import com.iflytek.skillhub.service.GithubSyncManualBindingAppService;
import com.iflytek.skillhub.service.GithubSourceRescanAppService;
import com.iflytek.skillhub.service.GithubSyncSchedulePolicyAppService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/github-sync")
@PreAuthorize("hasRole('SUPER_ADMIN')")
@Tag(name = "GitHub Sync Admin")
public class AdminGithubSyncController extends BaseApiController {
    private final GithubSyncAdmissionPolicyAppService admissionPolicies;
    private final GithubSyncManagementQueryRepository management;
    private final GithubSyncWorkerPresenceRepository workerPresence;
    private final GithubSourceIgnoreAppService ignores;
    private final GithubSyncManualBindingAppService manualBindings;
    private final GithubSourceRescanAppService rescans;
    private final GithubSyncSchedulePolicyAppService schedulePolicies;

    public AdminGithubSyncController(ApiResponseFactory responseFactory,
                                     GithubSyncAdmissionPolicyAppService admissionPolicies,
                                     GithubSyncManagementQueryRepository management,
                                     GithubSyncWorkerPresenceRepository workerPresence,
                                     GithubSourceIgnoreAppService ignores,
                                     GithubSyncManualBindingAppService manualBindings,
                                     GithubSourceRescanAppService rescans,
                                     GithubSyncSchedulePolicyAppService schedulePolicies) {
        super(responseFactory);
        this.admissionPolicies = admissionPolicies;
        this.management = management;
        this.workerPresence = workerPresence;
        this.ignores = ignores;
        this.manualBindings = manualBindings;
        this.rescans = rescans;
        this.schedulePolicies = schedulePolicies;
    }

    @GetMapping("/schedule-policy")
    @Operation(summary = "Read target intervals for the three GitHub sync task classes")
    public ApiResponse<GithubSyncSchedulePolicyResponse> schedulePolicy() {
        return ok("response.success.read", schedulePolicies.get());
    }

    @GetMapping("/worker-status")
    @Operation(summary = "View when the GitHub collection service was last online")
    public ApiResponse<GithubSyncWorkerStatusResponse> workerStatus() {
        return ok("response.success.read", workerPresence.status());
    }

    @PutMapping("/schedule-policy")
    @Operation(summary = "Adjust target intervals for GitHub sync task classes")
    public ApiResponse<GithubSyncSchedulePolicyResponse> updateSchedulePolicy(
            @Valid @RequestBody GithubSyncSchedulePolicyRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal, HttpServletRequest request) {
        return ok("response.success.updated", schedulePolicies.update(body, principal.userId(),
                AuditRequestContext.from(request)));
    }

    @PostMapping("/sources/{sourceId}/rescan")
    @Operation(summary = "Schedule a recheck of a platform GitHub source on the existing task queue")
    public ApiResponse<GithubSourceRescanResponse> rescan(@PathVariable long sourceId,
            @AuthenticationPrincipal PlatformPrincipal principal, HttpServletRequest request) {
        return ok("response.success.updated", rescans.platform(sourceId, principal.userId(),
                AuditRequestContext.from(request)));
    }

    @PostMapping("/sources/{sourceId}/retry-rejected-skill")
    @Operation(summary = "Re-collect and resubmit a rejected GitHub Skill for review")
    public ApiResponse<GithubSourceRescanResponse> retryRejectedSkill(@PathVariable long sourceId,
            @Valid @RequestBody GithubSyncRetrySkillRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal, HttpServletRequest request) {
        return ok("response.success.updated", rescans.retryPlatformSkill(sourceId, body.skillPath(),
                principal.userId(), AuditRequestContext.from(request)));
    }

    @PostMapping("/conflicts/{ingestionId}/bind-skill")
    @Operation(summary = "Confirm the binding between a platform GitHub source and an existing Skill ID")
    public ApiResponse<GithubSyncManualBindingResponse> bindExistingSkill(
            @PathVariable UUID ingestionId, @Valid @RequestBody GithubSyncManualBindingRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal, HttpServletRequest request) {
        return ok("response.success.updated", manualBindings.bindPlatform(
                ingestionId, body.skillId(), body.reason(), principal.userId(),
                AuditRequestContext.from(request)));
    }

    @GetMapping("/sources")
    @Operation(summary = "Page through platform GitHub sources and ingestion progress")
    public ApiResponse<PageResponse<GithubSyncSourceSummaryResponse>> sources(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok("response.success.read", management.sources(management.platformNamespaceId(), page, size));
    }

    @GetMapping("/runs")
    @Operation(summary = "Page through platform GitHub discovery and repository collection runs")
    public ApiResponse<PageResponse<GithubSyncRunSummaryResponse>> runs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) RunKind kind,
            @RequestParam(required = false) RunStatus status) {
        return ok("response.success.read", management.runs(management.platformNamespaceId(), page, size, kind, status));
    }

    @GetMapping("/runs/{runId}")
    @Operation(summary = "View details of one platform GitHub sync run")
    public ApiResponse<GithubSyncRunDetailResponse> runDetail(@PathVariable UUID runId) {
        return ok("response.success.read", management.runDetail(management.platformNamespaceId(), runId));
    }

    @GetMapping("/runs/{runId}/tasks")
    @Operation(summary = "Page through tasks of one platform GitHub sync run")
    public ApiResponse<PageResponse<GithubSyncRunTaskResponse>> runTasks(
            @PathVariable UUID runId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok("response.success.read", management.runTasks(
                management.platformNamespaceId(), runId, page, size));
    }

    @GetMapping("/runs/{runId}/paths")
    @Operation(summary = "Page through per-Skill path results of one platform GitHub sync run")
    public ApiResponse<PageResponse<GithubSyncRunPathResponse>> runPaths(
            @PathVariable UUID runId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok("response.success.read", management.runPaths(
                management.platformNamespaceId(), runId, page, size));
    }

    @GetMapping("/sources/{sourceId}/skills")
    @Operation(summary = "Page through per-Skill path status for platform GitHub sources")
    public ApiResponse<PageResponse<GithubSyncSkillPathResponse>> skillPaths(
            @PathVariable long sourceId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok("response.success.read", management.skillPaths(
                management.platformNamespaceId(), sourceId, page, size));
    }

    @GetMapping("/sources/{sourceId}/ignore-patterns")
    @Operation(summary = "View candidate path ignore rules for a platform GitHub source")
    public ApiResponse<GithubSourceIgnoreResponse> ignorePatterns(@PathVariable long sourceId) {
        return ok("response.success.read", ignores.platform(sourceId));
    }

    @PutMapping("/sources/{sourceId}/ignore-patterns")
    @Operation(summary = "Set candidate path ignore rules for a platform GitHub source")
    public ApiResponse<GithubSourceIgnoreResponse> updateIgnorePatterns(
            @PathVariable long sourceId, @Valid @RequestBody GithubSourceIgnoreRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal, HttpServletRequest request) {
        return ok("response.success.updated", ignores.updatePlatform(sourceId, body.ignorePatterns(),
                principal.userId(), AuditRequestContext.from(request)));
    }

    @GetMapping("/admission-policy")
    @Operation(summary = "Read GitHub sync admission watermark and current backlog")
    public ApiResponse<GithubSyncAdmissionPolicyResponse> getAdmissionPolicy() {
        return ok("response.success.read", admissionPolicyResponse(admissionPolicies.get()));
    }

    @PutMapping("/admission-policy")
    @Operation(summary = "Update GitHub sync admission watermark and candidate budget")
    public ApiResponse<GithubSyncAdmissionPolicyResponse> updateAdmissionPolicy(
            @Valid @RequestBody GithubSyncAdmissionPolicyUpdateRequest body,
            @AuthenticationPrincipal PlatformPrincipal principal,
            HttpServletRequest request) {
        return ok("response.success.updated", admissionPolicyResponse(admissionPolicies.update(
                body.globalHigh(), body.globalLow(), body.namespaceHigh(), body.namespaceLow(),
                body.candidatePendingLimit(), body.candidatePerLeaseLimit(),
                principal.userId(), AuditRequestContext.from(request))));
    }

    private GithubSyncAdmissionPolicyResponse admissionPolicyResponse(GithubSyncAdmissionPolicy policy) {
        var snapshot = management.admissionSnapshot();
        return GithubSyncAdmissionPolicyResponse.from(policy, snapshot.globalUnresolvedCount(),
                snapshot.platformUnresolvedCount(), snapshot.platformPendingCandidateCount(),
                snapshot.platformPaused());
    }
}
