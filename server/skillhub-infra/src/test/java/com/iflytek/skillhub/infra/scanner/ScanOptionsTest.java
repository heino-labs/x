package com.iflytek.skillhub.infra.scanner;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ScanOptionsTest {

    @Test
    void disabled_usesSafeConsensusAndBalancedPolicyDefaults() {
        ScanOptions options = ScanOptions.disabled();

        assertThat(options.llmConsensusRuns()).isEqualTo(1);
        assertThat(options.policyPreset()).isEqualTo("balanced");
    }

    @Test
    void rejectsInvalidConsensusRuns() {
        assertThatThrownBy(() -> new ScanOptions(
                false, false, "anthropic", 0, "balanced", false, false, "", false, false))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("llmConsensusRuns");
    }

    @Test
    void rejectsUnknownPolicyPreset() {
        assertThatThrownBy(() -> new ScanOptions(
                false, false, "anthropic", 1, "custom", false, false, "", false, false))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("policyPreset");
    }

    @Test
    void rejectsUnknownLlmProvider() {
        assertThatThrownBy(() -> new ScanOptions(
                false, false, "openai&unexpected=value", 1, "balanced", false, false, "", false, false))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("llmProvider");
    }

    @Test
    void acceptsDocumentedAzureLlmProvider() {
        ScanOptions options = new ScanOptions(
                false, true, "azure", 1, "balanced", false, false, "", false, false);

        assertThat(options.llmProvider()).isEqualTo("azure-openai");
    }

    @Test
    void legacyConstructorsKeepOsvOffAndHighThreshold() {
        ScanOptions options = new ScanOptions(
                false, false, "anthropic", 1, "balanced", false, false, "", false, false);

        assertThat(options.useOsv()).isFalse();
        assertThat(options.customPolicyPath()).isEmpty();
        assertThat(options.failOnSeverity()).isEqualTo("high");
        assertThat(options.effectivePolicy()).isEqualTo("balanced");
    }

    @Test
    void customPolicyPathOverridesPreset() {
        ScanOptions options = withPolicy(" /etc/skillhub-scanner/policy.yml ", "HIGH");

        assertThat(options.effectivePolicy()).isEqualTo("/etc/skillhub-scanner/policy.yml");
        assertThat(options.failOnSeverity()).isEqualTo("high");
    }

    @Test
    void blankFailOnSeverityFallsBackToHigh() {
        assertThat(withPolicy("", " ").failOnSeverity()).isEqualTo("high");
        assertThat(withPolicy("", null).failOnSeverity()).isEqualTo("high");
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {
            "relative/policy.yaml", "/etc/policy.json", "/etc/policy\n.yaml"})
    void rejectsUnsafeCustomPolicyPath(String path) {
        assertThatThrownBy(() -> withPolicy(path, "high"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("customPolicyPath");
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {"info", "severe", "none"})
    void rejectsUnknownFailOnSeverity(String value) {
        assertThatThrownBy(() -> withPolicy("", value))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("failOnSeverity");
    }

    private static ScanOptions withPolicy(String customPolicyPath, String failOnSeverity) {
        return new ScanOptions(false, false, "anthropic", 1, "balanced", false,
                false, "", false, false, false, customPolicyPath, failOnSeverity);
    }
}
