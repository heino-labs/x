package com.iflytek.skillhub.bootstrap;

import com.iflytek.skillhub.domain.skill.metadata.SkillMetadata;
import com.iflytek.skillhub.domain.skill.metadata.SkillMetadataParser;
import com.iflytek.skillhub.domain.skill.validation.PackageEntry;
import com.iflytek.skillhub.domain.skill.validation.SkillPackageValidator;
import com.iflytek.skillhub.domain.skill.validation.ValidationResult;
import org.junit.jupiter.api.Test;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class CompanySkillPackageTest {

    private final SkillMetadataParser metadataParser = new SkillMetadataParser();
    private final SkillPackageValidator packageValidator = new SkillPackageValidator(metadataParser);

    /**
     * Every directory under builtin-skills/skills is a company skill that the backend publishes at
     * startup (CompanySkillSeeder). It must pass the same validator the server applies on upload, use its
     * directory name as `name`, and declare a `version` so unchanged skills are not re-published.
     */
    @Test
    void everySkillDirectoryIsAValidPackage() throws IOException {
        Path skillsRoot = locateRepositoryRoot().resolve("builtin-skills/skills");

        List<Path> skillDirectories;
        try (var paths = Files.list(skillsRoot)) {
            skillDirectories = paths.filter(Files::isDirectory).sorted().toList();
        }

        for (Path skillDirectory : skillDirectories) {
            String slug = skillDirectory.getFileName().toString();
            assertThat(skillDirectory.resolve("SKILL.md")).as("%s/SKILL.md", slug).isRegularFile();

            ValidationResult validation = packageValidator.validate(packageEntries(skillDirectory));
            assertThat(validation.errors()).as("%s package errors", slug).isEmpty();

            SkillMetadata metadata = metadataParser.parse(Files.readString(skillDirectory.resolve("SKILL.md")));
            assertThat(metadata.name()).as("%s name", slug).isEqualTo(slug);
            assertThat(metadata.version()).as("%s version", slug).isNotBlank();
        }
    }

    @Test
    void everySkillUsesOnlyLabelsFromLabelsFile() throws IOException {
        Path root = locateRepositoryRoot().resolve("builtin-skills");
        List<?> definitions = new Yaml(new SafeConstructor(new LoaderOptions()))
                .load(Files.readString(root.resolve("labels.yml")));
        Set<String> known = definitions.stream()
                .map(item -> String.valueOf(((Map<?, ?>) item).get("slug")))
                .collect(Collectors.toSet());

        try (var paths = Files.list(root.resolve("skills"))) {
            for (Path skillDirectory : paths.filter(Files::isDirectory).sorted().toList()) {
                SkillMetadata metadata = metadataParser.parse(Files.readString(skillDirectory.resolve("SKILL.md")));
                Object nested = metadata.frontmatter() == null ? null : metadata.frontmatter().get("metadata");
                Object labels = nested instanceof Map<?, ?> map ? map.get("labels") : null;
                List<?> declared = labels instanceof List<?> list ? list : List.of();
                assertThat(declared).as("%s metadata.labels", skillDirectory.getFileName()).isNotEmpty();
                assertThat(declared.stream().map(String::valueOf).toList())
                        .as("%s metadata.labels", skillDirectory.getFileName())
                        .allMatch(known::contains);
            }
        }
    }

    private static List<PackageEntry> packageEntries(Path skillDirectory) throws IOException {
        List<Path> files;
        try (var paths = Files.walk(skillDirectory)) {
            files = paths
                    .filter(path -> !path.equals(skillDirectory))
                    .peek(path -> assertThat(Files.isSymbolicLink(path))
                            .as("symbolic link %s", path)
                            .isFalse())
                    .filter(Files::isRegularFile)
                    .sorted(Comparator.comparing(path -> skillDirectory.relativize(path).toString()))
                    .toList();
        }

        List<PackageEntry> entries = new ArrayList<>();
        for (Path file : files) {
            byte[] content = Files.readAllBytes(file);
            String relativePath = skillDirectory.relativize(file).toString().replace('\\', '/');
            entries.add(new PackageEntry(relativePath, content, content.length, null));
        }
        return entries;
    }

    private static Path locateRepositoryRoot() {
        Path current = Path.of("").toAbsolutePath().normalize();
        while (current != null) {
            if (Files.isDirectory(current.resolve("builtin-skills/skills"))
                    && Files.isDirectory(current.resolve("server/skillhub-app"))) {
                return current;
            }
            current = current.getParent();
        }
        throw new IllegalStateException("Unable to locate SkillHub repository root");
    }
}
