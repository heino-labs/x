package com.iflytek.skillhub.service;

import com.iflytek.skillhub.bootstrap.BuiltinSkillManifestLoader;
import com.iflytek.skillhub.domain.namespace.NamespaceRepository;
import com.iflytek.skillhub.domain.skill.SkillRepository;
import com.iflytek.skillhub.dto.*;
import java.util.*;
import com.iflytek.skillhub.repository.RecommendationSkillQuery;
import org.springframework.stereotype.Component;

/** Reviewed starter collections resolve only installed, builtin-owned manifest entries. Reads never seed data. */
@Component
public class RecommendationDefaults {
    private final NamespaceRepository namespaces;
    private final SkillRepository skills;
    private final BuiltinSkillManifestLoader manifest;
    private final RecommendationSkillQuery query;
    private record Collection(String id, String coverStyle, String title, String description, List<String> slugs) {}
    private static final List<Collection> COLLECTIONS = List.of(
        new Collection("daily-work", "office", "Organize daily work", "From meeting notes to task planning, leave clear conclusions and next steps.", List.of("meeting-note-summarizer", "daily-standup-journal", "time-blocking-scheduler")),
        new Collection("design-docs", "design", "From interface to technical docs", "Organize interfaces, diagrams, and documents so ideas are easier to understand.", List.of("frontend-design", "diagram-maker", "documentation-writer")),
        new Collection("learning", "learning", "Build your own learning method", "Choose a learning strategy and check understanding through practice and review.", List.of("study-strategy-selector", "retrieval-practice-generator", "exam-ready")),
        new Collection("writing", "content", "Make content clearer", "Structure stories and articles and reduce vague wording.", List.of("storytelling-advisor", "linkedin-post-formatter", "zero-slop")),
        new Collection("research", "research", "Read the material, then check the conclusions", "Read material, compare options, and check key facts.", List.of("cue-omni-reader", "ai-claim-checker", "decision-matrix")),
        new Collection("safe-tools", "security", "One more check before installing", "Understand risks and limits before using external capabilities.", List.of("agentguard", "plugin-scanner")));
    public RecommendationDefaults(NamespaceRepository namespaces, SkillRepository skills, BuiltinSkillManifestLoader manifest, RecommendationSkillQuery query) {
        this.namespaces = namespaces; this.skills = skills; this.manifest = manifest; this.query = query;
    }
    public RecommendationContent content() {
        var global = namespaces.findBySlug("global");
        if (global.isEmpty()) return RecommendationContent.empty();
        var trusted = manifest.load().stream().map(BuiltinSkillManifestLoader.ManifestItem::slug).toList();
        Map<String, Long> ids = new HashMap<>();
        skills.findByNamespaceIdInAndSlugIn(List.of(global.get().getId()), trusted).stream()
                .filter(s -> "builtin-skill-publisher".equals(s.getOwnerId())).forEach(s -> ids.put(s.getSlug(), s.getId()));
        var eligible = new HashSet<>(query.eligible(new ArrayList<>(ids.values())));
        ids.values().removeIf(id -> !eligible.contains(id));
        var topics = COLLECTIONS.stream().map(c -> new RecommendationTopic(c.id(), c.title(), c.description(), null, c.coverStyle(), true,
                c.slugs().stream().map(ids::get).filter(Objects::nonNull).toList()))
                .filter(t -> !t.skillIds().isEmpty()).toList();
        return new RecommendationContent(topics, topics.stream().flatMap(t -> t.skillIds().stream()).distinct().limit(12).toList());
    }
}
