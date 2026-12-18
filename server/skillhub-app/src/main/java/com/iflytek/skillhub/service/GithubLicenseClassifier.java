package com.iflytek.skillhub.service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Recognizes a small allowlist of permissive licenses by their full canonical text.
 *
 * <p>A file matches only when its normalized text is the canonical body, preceded by nothing but an
 * allowed title and copyright lines, and followed by nothing (or, for Apache-2.0, the canonical
 * appendix). Any edit to the terms, added clause or unknown text leaves the file unrecognized, so the
 * reviewer still has to state the license basis. Wording variants are deliberately not accepted.
 */
final class GithubLicenseClassifier {
    private static final String RESOURCE_DIR = "/github-sync/licenses/";
    private static final String END_OF_TERMS = "END OF TERMS AND CONDITIONS";
    private static final Pattern NON_ALNUM = Pattern.compile("[^a-z0-9]+");
    private static final Pattern COPYRIGHT_LINE = Pattern.compile("(?i)^\\s*(copyright\\b|\\(c\\)|©)");
    private static final int MAX_COPYRIGHT_LINE = 300;
    // A copyright line containing any of these may carry extra terms, so it is not treated as a notice.
    private static final Set<String> TERM_WORDS = Set.of("not", "except", "restrict", "restricted",
            "restriction", "restrictions", "commercial", "prohibit", "prohibited", "without", "only",
            "license", "licensed", "permission", "unless");

    private static final Map<String, Template> TEMPLATES = loadTemplates(Map.of(
            "MIT", Set.of("mit license", "the mit license", "the mit license mit", "mit license mit", "mit"),
            "ISC", Set.of("isc license", "the isc license", "isc license isc", "isc"),
            "BSD-2-Clause", Set.of("bsd 2 clause license", "the bsd 2 clause license",
                    "bsd 2 clause simplified license", "simplified bsd license", "bsd license"),
            "BSD-3-Clause", Set.of("bsd 3 clause license", "the bsd 3 clause license", "new bsd license",
                    "modified bsd license", "revised bsd license", "bsd license"),
            "Apache-2.0", Set.of()));

    private GithubLicenseClassifier() {
    }

    /**
     * Returns the SPDX id when every given license text is recognized as the same license.
     * A null entry (text not previewable) or an empty collection is never recognized.
     */
    static Optional<String> classifyAll(Collection<String> texts) {
        if (texts.isEmpty()) {
            return Optional.empty();
        }
        String result = null;
        for (String text : texts) {
            Optional<String> spdx = text == null ? Optional.empty() : classify(text);
            if (spdx.isEmpty() || (result != null && !result.equals(spdx.get()))) {
                return Optional.empty();
            }
            result = spdx.get();
        }
        return Optional.of(result);
    }

    static Optional<String> classify(String text) {
        List<Line> lines = lines(text);
        StringBuilder joined = new StringBuilder();
        int[] starts = new int[lines.size()];
        int[] ends = new int[lines.size()];
        for (int i = 0; i < lines.size(); i++) {
            if (i > 0) {
                joined.append(' ');
            }
            starts[i] = joined.length();
            joined.append(lines.get(i).normalized());
            ends[i] = joined.length();
        }
        String full = joined.toString();
        for (Template template : TEMPLATES.values()) {
            int at = full.indexOf(template.body());
            int first = indexOf(starts, at);
            int last = at < 0 ? -1 : indexOf(ends, at + template.body().length());
            if (first < 0 || last < 0) {
                continue;
            }
            boolean prefixOk = lines.subList(0, first).stream()
                    .allMatch(line -> template.titles().contains(line.normalized()) || isCopyrightNotice(line));
            String suffix = String.join(" ", lines.subList(last + 1, lines.size()).stream()
                    .filter(line -> !COPYRIGHT_LINE.matcher(line.raw()).find())
                    .map(Line::normalized).toList());
            boolean suffixOk = suffix.isEmpty() || (!template.appendix().isEmpty() && suffix.equals(template.appendix()));
            if (prefixOk && suffixOk) {
                return Optional.of(template.spdxId());
            }
        }
        return Optional.empty();
    }

    private static boolean isCopyrightNotice(Line line) {
        if ("all rights reserved".equals(line.normalized())) {
            return true;
        }
        if (!COPYRIGHT_LINE.matcher(line.raw()).find() || line.raw().length() > MAX_COPYRIGHT_LINE) {
            return false;
        }
        for (String word : line.normalized().split(" ")) {
            if (TERM_WORDS.contains(word)) {
                return false;
            }
        }
        return true;
    }

    private static int indexOf(int[] offsets, int value) {
        for (int i = 0; i < offsets.length; i++) {
            if (offsets[i] == value) {
                return i;
            }
        }
        return -1;
    }

    private static List<Line> lines(String text) {
        List<Line> result = new ArrayList<>();
        for (String raw : text.replace("\uFEFF", "").split("\\R")) {
            String normalized = normalize(raw);
            if (!normalized.isEmpty()) {
                result.add(new Line(raw, normalized));
            }
        }
        return result;
    }

    private static String normalize(String value) {
        return NON_ALNUM.matcher(value.toLowerCase(Locale.ROOT)).replaceAll(" ").trim();
    }

    private static String join(List<Line> lines) {
        return String.join(" ", lines.stream().map(Line::normalized).toList());
    }

    private static Map<String, Template> loadTemplates(Map<String, Set<String>> titles) {
        Map<String, Template> templates = new LinkedHashMap<>();
        for (String spdxId : List.of("MIT", "ISC", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0")) {
            String text = readResource(spdxId);
            int end = text.indexOf(END_OF_TERMS);
            String body = end < 0 ? text : text.substring(0, end + END_OF_TERMS.length());
            String appendix = end < 0 ? "" : text.substring(end + END_OF_TERMS.length());
            List<Line> appendixLines = lines(appendix).stream()
                    .filter(line -> !COPYRIGHT_LINE.matcher(line.raw()).find()).toList();
            templates.put(spdxId, new Template(spdxId, join(lines(body)), join(appendixLines), titles.get(spdxId)));
        }
        return Map.copyOf(templates);
    }

    private static String readResource(String spdxId) {
        try (InputStream input = GithubLicenseClassifier.class.getResourceAsStream(RESOURCE_DIR + spdxId + ".txt")) {
            if (input == null) {
                throw new IllegalStateException("Missing license template " + spdxId);
            }
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private record Line(String raw, String normalized) {
    }

    private record Template(String spdxId, String body, String appendix, Set<String> titles) {
    }
}
