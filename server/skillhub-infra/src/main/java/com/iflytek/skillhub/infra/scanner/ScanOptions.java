package com.iflytek.skillhub.infra.scanner;

import java.util.List;
import java.util.Locale;

public record ScanOptions(
        boolean useBehavioral,
        boolean useLlm,
        String llmProvider,
        int llmConsensusRuns,
        String policyPreset,
        boolean enableMeta,
        boolean useAidefense,
        String aidefenseApiKey,
        boolean useVirusTotal,
        boolean useTrigger,
        boolean useOsv,
        String customPolicyPath,
        String failOnSeverity
) {

    /** Severity thresholds in ascending order; a finding at or above the threshold is not SAFE. */
    static final List<String> SEVERITY_ORDER = List.of("info", "low", "medium", "high", "critical");
    private static final List<String> FAIL_ON_SEVERITY_VALUES = List.of("low", "medium", "high", "critical");
    private static final String DEFAULT_FAIL_ON_SEVERITY = "high";

    public ScanOptions {
        if ("azure".equals(llmProvider)) {
            llmProvider = "azure-openai";
        }
        if (!"anthropic".equals(llmProvider)
                && !"openai".equals(llmProvider)
                && !"azure-openai".equals(llmProvider)) {
            throw new IllegalArgumentException("llmProvider must be anthropic, openai, or azure");
        }
        if (llmConsensusRuns < 1) {
            throw new IllegalArgumentException("llmConsensusRuns must be at least 1");
        }
        if (!"strict".equals(policyPreset)
                && !"balanced".equals(policyPreset)
                && !"permissive".equals(policyPreset)) {
            throw new IllegalArgumentException("policyPreset must be strict, balanced, or permissive");
        }
        customPolicyPath = customPolicyPath == null ? "" : customPolicyPath.strip();
        if (!customPolicyPath.isEmpty()) {
            String lower = customPolicyPath.toLowerCase(Locale.ROOT);
            if (!customPolicyPath.startsWith("/")
                    || customPolicyPath.chars().anyMatch(Character::isISOControl)
                    || !(lower.endsWith(".yaml") || lower.endsWith(".yml"))) {
                throw new IllegalArgumentException(
                        "customPolicyPath must be an absolute .yaml or .yml path inside the scanner container");
            }
        }
        failOnSeverity = failOnSeverity == null || failOnSeverity.isBlank()
                ? DEFAULT_FAIL_ON_SEVERITY
                : failOnSeverity.strip().toLowerCase(Locale.ROOT);
        if (!FAIL_ON_SEVERITY_VALUES.contains(failOnSeverity)) {
            throw new IllegalArgumentException("failOnSeverity must be critical, high, medium, or low");
        }
    }

    /** Constructor for callers that do not configure OSV, a custom policy file or the severity threshold. */
    public ScanOptions(boolean useBehavioral,
                       boolean useLlm,
                       String llmProvider,
                       int llmConsensusRuns,
                       String policyPreset,
                       boolean enableMeta,
                       boolean useAidefense,
                       String aidefenseApiKey,
                       boolean useVirusTotal,
                       boolean useTrigger) {
        this(useBehavioral, useLlm, llmProvider, llmConsensusRuns, policyPreset, enableMeta,
                useAidefense, aidefenseApiKey, useVirusTotal, useTrigger, false, "", DEFAULT_FAIL_ON_SEVERITY);
    }

    /** Backward-compatible constructor for callers that do not configure the new scanner options. */
    public ScanOptions(boolean useBehavioral,
                       boolean useLlm,
                       String llmProvider,
                       boolean enableMeta,
                       boolean useAidefense,
                       String aidefenseApiKey,
                       boolean useVirusTotal,
                       boolean useTrigger) {
        this(useBehavioral, useLlm, llmProvider, 1, "balanced", enableMeta,
                useAidefense, aidefenseApiKey, useVirusTotal, useTrigger);
    }

    public static ScanOptions disabled() {
        return new ScanOptions(false, false, "anthropic", 1, "balanced", false, false, "", false, false);
    }

    /** The scanner {@code policy} value: the custom policy file when configured, otherwise the preset. */
    public String effectivePolicy() {
        return customPolicyPath.isEmpty() ? policyPreset : customPolicyPath;
    }

    /**
     * Whether a finding of the given scanner severity reaches the configured threshold.
     * Returns {@code null} for a missing or unknown severity so the caller keeps the scanner's own verdict.
     */
    Boolean reachesFailThreshold(String severity) {
        if (severity == null) {
            return null;
        }
        String normalized = severity.strip().toLowerCase(Locale.ROOT);
        if ("safe".equals(normalized)) {
            return false;
        }
        int rank = SEVERITY_ORDER.indexOf(normalized);
        if (rank < 0) {
            return null;
        }
        return rank >= SEVERITY_ORDER.indexOf(failOnSeverity);
    }
}
