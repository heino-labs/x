package com.iflytek.skillhub.service;

import com.iflytek.skillhub.dto.RecommendationContent;
import org.springframework.stereotype.Component;

/**
 * Fallback homepage recommendations used before an administrator publishes any.
 * There is no built-in curated content: recommendations are configured in the admin UI.
 */
@Component
public class RecommendationDefaults {
    public RecommendationContent content() {
        return RecommendationContent.empty();
    }
}
