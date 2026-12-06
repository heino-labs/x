package com.iflytek.skillhub.service.notificationemail;

import com.iflytek.skillhub.notification.domain.NotificationCategory;
import com.iflytek.skillhub.notification.email.delivery.NotificationEmailItem;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class NotificationEmailContentTest {
    private NotificationEmailItem item(String type) {
        return new NotificationEmailItem(1, 1, "user", "event", NotificationCategory.REVIEW, type,
                null, 12L, Instant.parse("2026-11-06T02:29:39Z"), Instant.EPOCH, "ACTIVE");
    }

    @Test
    void immediateSuiteReviewExplainsActionAccountAndReadableTime() {
        var mail = NotificationEmailContent.render("en", "IMMEDIATE", 1,
                List.of(item("SUITE_REVIEW_SUBMITTED")), "https://example.test/details/1");
        assertThat(mail.subject()).isEqualTo("SkillHub · A new suite review needs your attention");
        assertThat(mail.text()).contains("Notifications in this batch: 1.", "2026-11-06 02:29:39 UTC",
                "SkillHub account that received this email",
                "View notification details:\nhttps://example.test/details/1").doesNotContain("2026-11-06T");
    }

    @Test
    void digestPreservesOriginalCountAndExplainsLimitedPreview() {
        var mail = NotificationEmailContent.render("en", "DIGEST", 55,
                List.of(item("SUITE_REVIEW_APPROVED"), item("SUITE_REVIEW_REJECTED")), "https://example.test/details/2");
        assertThat(mail.subject()).contains("summary");
        assertThat(mail.text()).contains("Notifications in this batch: 55", "limited preview", "was approved",
                "was rejected", "current access", "SkillHub account that received this email");
    }

    @Test
    void unrecognizedEventDoesNotExposeArbitraryEventText() {
        var mail = NotificationEmailContent.render("en", "IMMEDIATE", 1,
                List.of(item("PRIVATE_SECRET\r\n<script>")), "https://example.test/details/3");
        assertThat(mail.subject()).isEqualTo("SkillHub · A new notification about reviews");
        assertThat(mail.text()).doesNotContain("PRIVATE_SECRET", "script");
    }
}
