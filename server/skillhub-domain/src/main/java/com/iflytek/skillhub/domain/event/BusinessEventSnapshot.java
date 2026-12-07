package com.iflytek.skillhub.domain.event;

import com.iflytek.skillhub.domain.skill.Skill;
import com.iflytek.skillhub.domain.skill.SkillVisibility;
import java.time.Instant;

/**
 * Immutable producer context, never an entity or a request object. No telemetry dependency.
 * The timestamp is event occurrence (immediately before publication), not transaction commit time.
 */
public record BusinessEventSnapshot(Long namespaceId, SkillVisibility visibility, String actorId,
                                    String actorType, String source, Instant occurredAt) {
    public static BusinessEventSnapshot capture(Skill skill, String actorId, String source) {
        return capture(skill, actorId, "user", source);
    }

    public static BusinessEventSnapshot capture(Skill skill, String actorId, String actorType, String source) {
        // System account created by migration V43; skills it published earlier must never be
        // attributed to a human actor.
        if ("builtin-skill-publisher".equals(actorId)) { actorType = "system"; }
        return new BusinessEventSnapshot(skill.getNamespaceId(), skill.getVisibility(), actorId,
                actorType, source, Instant.now());
    }
}
