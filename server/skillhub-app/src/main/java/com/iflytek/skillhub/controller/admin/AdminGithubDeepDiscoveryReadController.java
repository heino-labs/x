package com.iflytek.skillhub.controller.admin;

import com.iflytek.skillhub.controller.BaseApiController;
import com.iflytek.skillhub.dto.ApiResponse;
import com.iflytek.skillhub.dto.ApiResponseFactory;
import com.iflytek.skillhub.dto.GithubDeepDiscoveryReadResponse.*;
import com.iflytek.skillhub.service.GithubDeepDiscoveryReadAppService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/github-sync/deep-discovery")
@PreAuthorize("hasRole('SUPER_ADMIN')")
@Tag(name="GitHub Sync Admin")
public class AdminGithubDeepDiscoveryReadController extends BaseApiController {
    private final GithubDeepDiscoveryReadAppService reads;
    public AdminGithubDeepDiscoveryReadController(ApiResponseFactory factory,GithubDeepDiscoveryReadAppService reads) {
        super(factory);this.reads=reads;
    }
    @GetMapping("/summary") @Operation(summary="View recent official discovery results and the current backlog")
    public ResponseEntity<ApiResponse<Summary>> summary(
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant until) { return response(reads.summary(from,until)); }
    @GetMapping("/progress") @Operation(summary="View official discovery channel progress and wait reasons")
    public ResponseEntity<ApiResponse<Progress>> progress() { return response(reads.progress()); }
    @GetMapping("/repositories") @Operation(summary="Page through repositories matched by official discovery")
    public ResponseEntity<ApiResponse<DiscoveryPage<RepositorySummary>>> repositories(
            @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size,
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant asOf,
            @RequestParam(required=false) String q,@RequestParam(required=false) RepositoryStatus status,
            @RequestParam(required=false) Channel channel,@RequestParam(required=false) Boolean paused) {
        return response(reads.repositories(page,size,asOf,q,status,channel,paused));
    }
    @GetMapping("/repositories/{repositoryId}") @Operation(summary="Read a repository check summary on demand")
    public ResponseEntity<ApiResponse<RepositoryDetail>> repository(@PathVariable long repositoryId) {
        return response(reads.repository(repositoryId));
    }
    @GetMapping("/repositories/{repositoryId}/provenance") @Operation(summary="Page through repository match provenance")
    public ResponseEntity<ApiResponse<DiscoveryPage<Provenance>>> provenance(@PathVariable long repositoryId,
            @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size,
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant asOf) {
        return response(reads.provenance(repositoryId,page,size,asOf));
    }
    @GetMapping("/repositories/{repositoryId}/paths") @Operation(summary="Page through the latest Skill path results for a repository")
    public ResponseEntity<ApiResponse<DiscoveryPage<PathResult>>> paths(@PathVariable long repositoryId,
            @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size,
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant asOf) {
        return response(reads.paths(repositoryId,page,size,asOf));
    }
    private <T> ResponseEntity<ApiResponse<T>> response(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ok("response.success.read",value));
    }
}
