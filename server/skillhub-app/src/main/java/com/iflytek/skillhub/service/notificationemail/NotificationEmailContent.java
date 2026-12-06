package com.iflytek.skillhub.service.notificationemail;

import com.iflytek.skillhub.notification.domain.NotificationCategory;
import com.iflytek.skillhub.notification.email.delivery.NotificationEmailItem;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

/** Safe event descriptions only: private resource names and review comments stay behind login. */
final class NotificationEmailContent {
    private static final DateTimeFormatter TIME =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss 'UTC'").withZone(ZoneOffset.UTC);

    record Content(String subject, String text) {}

    static Content render(String locale, String kind, long count, List<NotificationEmailItem> items, String link) {
        boolean immediate = "IMMEDIATE".equals(kind);
        String subject = immediate && items.size() == 1
                ? "SkillHub · " + eventLabel(items.getFirst(), locale)
                : localized(locale, "SkillHub notification summary", "Tóm tắt thông báo SkillHub", "SkillHub通知の概要");
        StringBuilder text = new StringBuilder(localized(locale,
                immediate ? "You have a new SkillHub notification.\n" : "Here is your SkillHub notification summary.\n",
                immediate ? "Bạn có một thông báo SkillHub mới.\n" : "Đây là tóm tắt thông báo SkillHub của bạn.\n",
                immediate ? "新しいSkillHub通知があります。\n" : "SkillHub通知の概要です。\n"));
        text.append(localized(locale, "Notifications in this batch: ", "Thông báo trong lô này: ", "このバッチの通知: "))
                .append(count).append(localized(locale, ".\n", ".\n", "件。\n"));
        if (count > items.size()) {
            text.append(localized(locale,
                    "This email shows a limited preview. Sign in to see all accessible details.\n",
                    "Email này chỉ hiển thị bản xem trước giới hạn. Đăng nhập để xem tất cả chi tiết bạn có quyền truy cập.\n",
                    "このメールは一部のプレビューのみ表示します。サインインして、アクセス可能な詳細をすべて確認してください。\n"));
        }
        for (var category : NotificationCategory.values()) {
            var section = items.stream().filter(item -> item.category() == category).toList();
            if (section.isEmpty()) continue;
            text.append('\n').append(categoryLabel(category, locale))
                    .append(localized(locale, " (preview)\n", " (xem trước)\n", "（プレビュー）\n"));
            for (var item : section) {
                text.append(eventLabel(item, locale)).append(" · ").append(TIME.format(item.occurredAt())).append('\n');
            }
        }
        text.append(localized(locale, "\nView notification details:\n", "\nXem chi tiết thông báo:\n", "\n通知の詳細を見る:\n"))
                .append(link).append('\n')
                .append(localized(locale,
                        "\nSign in with the SkillHub account that received this email, not another account.\nDetails are checked against your current access; unavailable content is not shown.\n",
                        "\nHãy đăng nhập bằng tài khoản SkillHub đã nhận email này, không dùng tài khoản khác.\nChi tiết được kiểm tra theo quyền truy cập hiện tại; nội dung không khả dụng sẽ không hiển thị.\n",
                        "\nこのメールを受け取ったSkillHubアカウントでサインインしてください。別のアカウントは使用できません。\n詳細は現在のアクセス権で確認され、利用できない内容は表示されません。\n"));
        return new Content(subject, text.toString());
    }

    private static String categoryLabel(NotificationCategory category, String locale) {
        return switch (category) {
            case PUBLISH -> localized(locale, "Publishing", "Xuất bản", "公開");
            case REVIEW -> localized(locale, "Reviews", "Duyệt", "レビュー");
            case PROMOTION -> localized(locale, "Promotions", "Đề xuất", "プロモーション");
            case REPORT -> localized(locale, "Reports", "Báo cáo", "レポート");
            case OWNERSHIP -> localized(locale, "Handover", "Chuyển giao", "引き継ぎ");
        };
    }

    private static String eventLabel(NotificationEmailItem item, String locale) {
        return switch (item.eventType()) {
            case "SUITE_REVIEW_SUBMITTED" -> localized(locale, "A new suite review needs your attention", "Có yêu cầu duyệt bộ kỹ năng mới cần xử lý", "新しいスイートレビュー申請があります");
            case "SUITE_REVIEW_APPROVED" -> localized(locale, "Your suite version review was approved", "Phiên bản bộ kỹ năng của bạn đã được duyệt", "スイートバージョンのレビューが承認されました");
            case "SUITE_REVIEW_REJECTED" -> localized(locale, "Your suite version review was rejected", "Phiên bản bộ kỹ năng của bạn bị từ chối", "スイートバージョンのレビューが却下されました");
            case "REVIEW_SUBMITTED" -> localized(locale, "A new skill review needs your attention", "Có yêu cầu duyệt kỹ năng mới cần xử lý", "新しいスキルレビュー申請があります");
            case "REVIEW_APPROVED" -> localized(locale, "Your skill version review was approved", "Phiên bản kỹ năng của bạn đã được duyệt", "スキルバージョンのレビューが承認されました");
            case "REVIEW_REJECTED" -> localized(locale, "Your skill version review was rejected", "Phiên bản kỹ năng của bạn bị từ chối", "スキルバージョンのレビューが却下されました");
            case "PROFILE_REVIEW_SUBMITTED" -> localized(locale, "A new profile review needs your attention", "Có yêu cầu duyệt hồ sơ mới cần xử lý", "新しいプロフィールレビュー申請があります");
            case "SKILL_PUBLISHED" -> localized(locale, "Your skill version was published", "Phiên bản kỹ năng của bạn đã được xuất bản", "スキルバージョンが公開されました");
            case "SUBSCRIPTION_NEW_VERSION" -> localized(locale, "A subscribed skill has a new version", "Kỹ năng bạn đăng ký có phiên bản mới", "購読中のスキルに新しいバージョンがあります");
            case "SUBSCRIPTION_VERSION_YANKED" -> localized(locale, "A subscribed skill version was withdrawn", "Phiên bản kỹ năng bạn đăng ký đã bị rút", "購読中のスキルバージョンが取り下げられました");
            case "PROMOTION_SUBMITTED" -> localized(locale, "A new promotion request needs your attention", "Có yêu cầu đề xuất mới cần xử lý", "新しいプロモーション申請があります");
            case "PROMOTION_APPROVED" -> localized(locale, "Your promotion request was approved", "Yêu cầu đề xuất của bạn đã được duyệt", "プロモーション申請が承認されました");
            case "PROMOTION_REJECTED" -> localized(locale, "Your promotion request was rejected", "Yêu cầu đề xuất của bạn bị từ chối", "プロモーション申請が却下されました");
            case "REPORT_SUBMITTED" -> localized(locale, "A new report needs your attention", "Có báo cáo mới cần xử lý", "新しいレポートがあります");
            case "REPORT_RESOLVED" -> localized(locale, "A report resolution is available", "Đã có kết quả xử lý báo cáo", "レポートの対応結果があります");
            case "SKILL_HANDOVER_REQUESTED" -> localized(locale, "A skill handover request needs your attention", "Có yêu cầu chuyển giao kỹ năng cần xử lý", "スキル引き継ぎ依頼があります");
            case "SKILL_HANDOVER_ACCEPTED" -> localized(locale, "A skill handover was accepted", "Yêu cầu chuyển giao kỹ năng đã được chấp nhận", "スキルの引き継ぎが承認されました");
            case "SKILL_HANDOVER_REJECTED" -> localized(locale, "A skill handover was rejected", "Yêu cầu chuyển giao kỹ năng bị từ chối", "スキルの引き継ぎが却下されました");
            case "SKILL_HANDOVER_CANCELLED" -> localized(locale, "A skill handover was cancelled", "Yêu cầu chuyển giao kỹ năng đã bị hủy", "スキルの引き継ぎがキャンセルされました");
            case "SKILL_HANDOVER_EXPIRED" -> localized(locale, "A skill handover expired", "Yêu cầu chuyển giao kỹ năng đã hết hạn", "スキルの引き継ぎが期限切れになりました");
            case "SKILL_HANDOVER_INVALIDATED" -> localized(locale, "A skill handover became invalid", "Yêu cầu chuyển giao kỹ năng không còn hiệu lực", "スキルの引き継ぎが無効になりました");
            default -> localized(locale,
                    "A new notification about " + categoryLabel(item.category(), "en").toLowerCase(java.util.Locale.ROOT),
                    "Thông báo mới về " + categoryLabel(item.category(), "vi").toLowerCase(java.util.Locale.ROOT),
                    categoryLabel(item.category(), "ja") + "に関する新しい通知");
        };
    }

    private static String localized(String locale, String en, String vi, String ja) {
        return switch (locale) {
            case "vi" -> vi;
            case "ja" -> ja;
            default -> en;
        };
    }
}
