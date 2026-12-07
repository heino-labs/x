package com.iflytek.skillhub.bootstrap;

import com.iflytek.skillhub.controller.support.SkillPackageArchiveExtractor;
import com.iflytek.skillhub.domain.label.LabelDefinition;
import com.iflytek.skillhub.domain.label.LabelDefinitionRepository;
import com.iflytek.skillhub.domain.label.LabelDefinitionService;
import com.iflytek.skillhub.domain.label.LabelTranslation;
import com.iflytek.skillhub.domain.label.LabelType;
import com.iflytek.skillhub.domain.label.SkillLabel;
import com.iflytek.skillhub.domain.label.SkillLabelService;
import com.iflytek.skillhub.domain.namespace.Namespace;
import com.iflytek.skillhub.domain.namespace.NamespaceMember;
import com.iflytek.skillhub.domain.namespace.NamespaceMemberRepository;
import com.iflytek.skillhub.domain.namespace.NamespaceRepository;
import com.iflytek.skillhub.domain.namespace.NamespaceRole;
import com.iflytek.skillhub.domain.namespace.SlugValidator;
import com.iflytek.skillhub.domain.skill.Skill;
import com.iflytek.skillhub.domain.skill.SkillRepository;
import com.iflytek.skillhub.domain.skill.SkillVersionRepository;
import com.iflytek.skillhub.domain.skill.SkillVisibility;
import com.iflytek.skillhub.domain.skill.metadata.SkillMetadata;
import com.iflytek.skillhub.domain.skill.metadata.SkillMetadataParser;
import com.iflytek.skillhub.domain.skill.service.SkillPublishService;
import com.iflytek.skillhub.domain.skill.validation.PackageEntry;
import com.iflytek.skillhub.domain.user.UserAccount;
import com.iflytek.skillhub.domain.user.UserAccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Publishes the company skills folder (builtin-skills) to @global at startup.
 * <ul>
 *   <li>labels.yml: labels that are missing are created; existing labels are left as edited in the web UI.</li>
 *   <li>skills/&lt;slug&gt;/SKILL.md: published as the system account. A version that already exists is
 *       skipped, so editing a skill means bumping its version and restarting the backend.</li>
 *   <li>SKILL.md {@code metadata.labels}: missing labels are attached; labels are never removed.</li>
 * </ul>
 */
@Component
public class CompanySkillSeeder {

    static final String NAMESPACE = "global";
    static final String PUBLISHER_ID = "builtin-skill-publisher";
    private static final Set<String> PUBLISHER_ROLES = Set.of("SUPER_ADMIN");
    private static final Logger log = LoggerFactory.getLogger(CompanySkillSeeder.class);

    private final String directory;
    private final SkillMetadataParser metadataParser;
    private final SkillPackageArchiveExtractor extractor;
    private final SkillPublishService publishService;
    private final NamespaceRepository namespaces;
    private final NamespaceMemberRepository members;
    private final UserAccountRepository users;
    private final SkillRepository skills;
    private final SkillVersionRepository versions;
    private final LabelDefinitionRepository labelDefinitions;
    private final LabelDefinitionService labelDefinitionService;
    private final SkillLabelService skillLabels;

    public CompanySkillSeeder(
            @Value("${skillhub.company-skills.dir:}") String directory,
            SkillMetadataParser metadataParser,
            SkillPackageArchiveExtractor extractor,
            SkillPublishService publishService,
            NamespaceRepository namespaces,
            NamespaceMemberRepository members,
            UserAccountRepository users,
            SkillRepository skills,
            SkillVersionRepository versions,
            LabelDefinitionRepository labelDefinitions,
            LabelDefinitionService labelDefinitionService,
            SkillLabelService skillLabels) {
        this.directory = directory;
        this.metadataParser = metadataParser;
        this.extractor = extractor;
        this.publishService = publishService;
        this.namespaces = namespaces;
        this.members = members;
        this.users = users;
        this.skills = skills;
        this.versions = versions;
        this.labelDefinitions = labelDefinitions;
        this.labelDefinitionService = labelDefinitionService;
        this.skillLabels = skillLabels;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Async("skillhubEventExecutor")
    public void seedAfterStartup() {
        seed();
    }

    void seed() {
        if (directory == null || directory.isBlank()) {
            log.info("Company skills: skillhub.company-skills.dir is not set, nothing to seed");
            return;
        }
        Path root = Path.of(directory).toAbsolutePath().normalize();
        if (!Files.isDirectory(root)) {
            log.warn("Company skills: directory {} does not exist, nothing to seed", root);
            return;
        }
        Optional<Namespace> namespace = namespaces.findBySlug(NAMESPACE);
        if (namespace.isEmpty() || !ensurePublisher(namespace.get())) {
            return;
        }

        ensureLabels(root.resolve("labels.yml"));

        Path skillsRoot = root.resolve("skills");
        List<Path> skillDirs;
        try (var paths = Files.list(skillsRoot)) {
            skillDirs = paths.filter(dir -> Files.isRegularFile(dir.resolve("SKILL.md"))).sorted().toList();
        } catch (IOException e) {
            log.error("Company skills: cannot read {}: {}", skillsRoot, e.getMessage());
            return;
        }

        int published = 0, skipped = 0, failed = 0;
        for (Path dir : skillDirs) {
            try {
                if (seedOne(namespace.get(), dir)) published++; else skipped++;
            } catch (Exception e) {
                failed++;
                log.error("Company skills: failed to publish {}: {}", dir.getFileName(), e.getMessage(), e);
            }
        }
        log.info("Company skills from {}: {} published, {} already present, {} failed",
                root, published, skipped, failed);
    }

    /** Returns true when a new version was published, false when it was skipped. */
    private boolean seedOne(Namespace namespace, Path dir) throws IOException {
        List<PackageEntry> entries = readPackage(dir);
        SkillMetadata metadata = metadataParser.parse(Files.readString(dir.resolve("SKILL.md"), StandardCharsets.UTF_8));
        String slug = SlugValidator.slugify(metadata.name());
        String version = metadata.version();
        if (version == null || version.isBlank()) {
            throw new IllegalArgumentException("SKILL.md has no version");
        }

        List<Skill> existing = skills.findByNamespaceIdAndSlug(namespace.getId(), slug);
        if (existing.stream().anyMatch(skill -> !PUBLISHER_ID.equals(skill.getOwnerId()))) {
            log.warn("Company skills: @{}/{} belongs to a user, skipping", NAMESPACE, slug);
            return false;
        }
        boolean published = false;
        Long skillId;
        Optional<Skill> current = existing.stream().findFirst();
        if (current.isPresent() && versions.findBySkillIdAndVersion(current.get().getId(), version).isPresent()) {
            skillId = current.get().getId();
        } else {
            skillId = publishService.publishFromEntries(
                    NAMESPACE, entries, PUBLISHER_ID, SkillVisibility.PUBLIC, PUBLISHER_ROLES, true).skillId();
            log.info("Company skills: published @{}/{} {}", NAMESPACE, slug, version);
            published = true;
        }
        attachLabels(skillId, slug, declaredLabels(metadata));
        return published;
    }

    /** Creates the labels in labels.yml that do not exist yet; their order in the file is the sort order. */
    private void ensureLabels(Path labelsFile) {
        if (!Files.isRegularFile(labelsFile)) {
            return;
        }
        List<?> items;
        try {
            Object parsed = new Yaml(new SafeConstructor(new LoaderOptions())).load(Files.readString(labelsFile));
            items = parsed instanceof List<?> list ? list : List.of();
        } catch (Exception e) {
            log.error("Company skills: cannot read {}: {}", labelsFile, e.getMessage());
            return;
        }
        int position = 0;
        for (Object item : items) {
            position += 10;
            if (!(item instanceof Map<?, ?> label) || !(label.get("slug") instanceof String slug)) {
                log.warn("Company skills: {} entry #{} has no slug, skipping", labelsFile.getFileName(), position / 10);
                continue;
            }
            if (labelDefinitions.findBySlugIgnoreCase(slug).isPresent()) {
                continue;
            }
            List<LabelTranslation> names = label.get("names") instanceof Map<?, ?> map
                    ? map.entrySet().stream()
                        .map(entry -> new LabelTranslation(null, String.valueOf(entry.getKey()), String.valueOf(entry.getValue())))
                        .toList()
                    : List.of(new LabelTranslation(null, "en", slug));
            try {
                labelDefinitionService.create(slug, LabelType.RECOMMENDED, true, position, names, PUBLISHER_ID, PUBLISHER_ROLES);
                log.info("Company skills: created label {}", slug);
            } catch (RuntimeException e) {
                log.error("Company skills: cannot create label {}: {}", slug, e.getMessage());
            }
        }
    }

    private static List<String> declaredLabels(SkillMetadata metadata) {
        if (metadata.frontmatter() == null
                || !(metadata.frontmatter().get("metadata") instanceof Map<?, ?> nested)) {
            return List.of();
        }
        Object labels = nested.get("labels");
        if (labels instanceof List<?> list) {
            return list.stream().map(String::valueOf).map(String::trim).filter(value -> !value.isEmpty()).toList();
        }
        return labels instanceof String value && !value.isBlank() ? List.of(value.trim()) : List.of();
    }

    private void attachLabels(Long skillId, String slug, List<String> labels) {
        if (labels.isEmpty()) {
            return;
        }
        Set<Long> attached = new java.util.HashSet<>(
                skillLabels.listSkillLabels(skillId).stream().map(SkillLabel::getLabelId).toList());
        for (String label : labels) {
            Optional<LabelDefinition> definition = labelDefinitions.findBySlugIgnoreCase(label);
            if (definition.isEmpty()) {
                log.warn("Company skills: @{}/{} declares unknown label '{}'; add it to labels.yml", NAMESPACE, slug, label);
            } else if (!attached.contains(definition.get().getId())) {
                try {
                    skillLabels.attachLabel(skillId, definition.get().getSlug(), PUBLISHER_ID, Map.of(), PUBLISHER_ROLES);
                    attached.add(definition.get().getId());
                } catch (RuntimeException e) {
                    log.warn("Company skills: cannot attach label '{}' to @{}/{}: {}", label, NAMESPACE, slug, e.getMessage());
                }
            }
        }
    }

    /** Zips the folder and reads it back with the upload extractor, so the same package rules apply. */
    private List<PackageEntry> readPackage(Path dir) throws IOException {
        List<Path> files;
        try (var paths = Files.walk(dir)) {
            files = paths.filter(path -> !path.equals(dir) && !Files.isDirectory(path))
                    .sorted(Comparator.comparing(path -> dir.relativize(path).toString()))
                    .toList();
        }
        ByteArrayOutputStream zip = new ByteArrayOutputStream();
        try (ZipOutputStream out = new ZipOutputStream(zip)) {
            for (Path file : files) {
                if (Files.isSymbolicLink(file) || !Files.isRegularFile(file)) {
                    throw new IllegalArgumentException("only regular files are allowed: " + dir.relativize(file));
                }
                out.putNextEntry(new ZipEntry(dir.relativize(file).toString().replace('\\', '/')));
                Files.copy(file, out);
                out.closeEntry();
            }
        }
        SkillPackageArchiveExtractor.ExtractionResult result = extractor.extractWithWarnings(new ZipUpload(zip.toByteArray()));
        if (!result.warnings().isEmpty()) {
            throw new IllegalArgumentException(String.join("; ", result.warnings()));
        }
        return result.entries();
    }

    private boolean ensurePublisher(Namespace namespace) {
        UserAccount publisher = users.findById(PUBLISHER_ID).orElseGet(() ->
                users.save(UserAccount.systemAccount(PUBLISHER_ID, "Company Skill Publisher", null, null)));
        if (!publisher.isSystemAccount()) {
            log.error("Company skills: account '{}' is not a system account, nothing seeded", PUBLISHER_ID);
            return false;
        }
        if (members.findByNamespaceIdAndUserId(namespace.getId(), PUBLISHER_ID).isEmpty()) {
            members.save(new NamespaceMember(namespace.getId(), PUBLISHER_ID, NamespaceRole.OWNER));
        }
        return true;
    }

    private record ZipUpload(byte[] bytes) implements MultipartFile {
        @Override public String getName() { return "file"; }
        @Override public String getOriginalFilename() { return "company-skill.zip"; }
        @Override public String getContentType() { return "application/zip"; }
        @Override public boolean isEmpty() { return bytes.length == 0; }
        @Override public long getSize() { return bytes.length; }
        @Override public byte[] getBytes() { return bytes.clone(); }
        @Override public InputStream getInputStream() { return new ByteArrayInputStream(bytes); }
        @Override public void transferTo(File dest) { throw new UnsupportedOperationException(); }
    }
}
