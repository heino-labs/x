package com.iflytek.skillhub.service;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class GithubLicenseClassifierTest {
    private static final String MIT_BODY = """
            Permission is hereby granted, free of charge, to any person obtaining a copy
            of this software and associated documentation files (the "Software"), to deal
            in the Software without restriction, including without limitation the rights
            to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
            copies of the Software, and to permit persons to whom the Software is
            furnished to do so, subject to the following conditions:

            The above copyright notice and this permission notice shall be included in all
            copies or substantial portions of the Software.

            THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
            IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
            FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
            AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
            LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
            OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
            SOFTWARE.
            """;

    @Test
    void recognizesMitWithTitleCopyrightAndReflowedOrMarkdownText() {
        assertThat(GithubLicenseClassifier.classify("MIT License\n\nCopyright (c) 2026 Matt Pocock\n\n" + MIT_BODY))
                .contains("MIT");
        String reflowed = "# The MIT License (MIT)\r\n\r\nCopyright © 2024 Jane\r\nAll rights reserved.\r\n\r\n"
                + MIT_BODY.replace("\n", " ").replace("  ", "\n\n");
        assertThat(GithubLicenseClassifier.classify(reflowed)).contains("MIT");
    }

    @Test
    void rejectsChangedTermsExtraClausesAndRestrictiveNotices() {
        assertThat(GithubLicenseClassifier.classify(MIT_BODY.replace("free of charge", "for a fee"))).isEmpty();
        assertThat(GithubLicenseClassifier.classify(MIT_BODY + "\nThe Software may not be used for commercial purposes.\n"))
                .isEmpty();
        assertThat(GithubLicenseClassifier.classify("Commons Clause License Condition v1.0\n\n" + MIT_BODY)).isEmpty();
        assertThat(GithubLicenseClassifier.classify("Copyright 2024 Acme, not for commercial use\n\n" + MIT_BODY))
                .isEmpty();
        assertThat(GithubLicenseClassifier.classify("Root license evidence")).isEmpty();
    }

    @Test
    void recognizesCanonicalApacheWithFilledOrMissingAppendix() throws IOException {
        String apache = template("Apache-2.0");
        assertThat(GithubLicenseClassifier.classify(apache)).contains("Apache-2.0");
        assertThat(GithubLicenseClassifier.classify(apache.replace("Copyright [yyyy] [name of copyright owner]",
                "Copyright 2025 Anthropic, PBC"))).contains("Apache-2.0");
        String termsOnly = apache.substring(0, apache.indexOf("END OF TERMS AND CONDITIONS")
                + "END OF TERMS AND CONDITIONS".length());
        assertThat(GithubLicenseClassifier.classify(termsOnly)).contains("Apache-2.0");
        assertThat(GithubLicenseClassifier.classify(termsOnly + "\nAdditional restrictions apply.\n")).isEmpty();
    }

    @Test
    void recognizesOtherAllowlistedTemplatesAndKeepsBsdVariantsApart() throws IOException {
        for (String spdx : List.of("ISC", "BSD-2-Clause", "BSD-3-Clause")) {
            assertThat(GithubLicenseClassifier.classify("Copyright (c) 2020 Someone\n\n" + template(spdx)))
                    .as(spdx).contains(spdx);
        }
    }

    @Test
    void everyFileMustAgreeAndBeReadable() {
        String mit = "Copyright (c) 2026 A\n" + MIT_BODY;
        assertThat(GithubLicenseClassifier.classifyAll(List.of(mit, mit))).contains("MIT");
        assertThat(GithubLicenseClassifier.classifyAll(List.of(mit, "Proprietary"))).isEmpty();
        assertThat(GithubLicenseClassifier.classifyAll(Arrays.asList(mit, null))).isEmpty();
        assertThat(GithubLicenseClassifier.classifyAll(List.of())).isEmpty();
    }

    private static String template(String spdx) throws IOException {
        try (InputStream input = GithubLicenseClassifierTest.class
                .getResourceAsStream("/github-sync/licenses/" + spdx + ".txt")) {
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
