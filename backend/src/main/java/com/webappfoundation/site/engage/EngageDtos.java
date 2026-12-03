package com.webappfoundation.site.engage;

import com.webappfoundation.site.shop.Audience;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Shapes for settings, family sizes, suggestions, favourites, journey hints, earn rules and workflow guides. */
public final class EngageDtos {

    private EngageDtos() {
    }

    public record PublicSettingsDto(String seasonalBanner, int holdHours) {
    }

    public record SettingDto(Long id, String key, String value, List<String> allowedValues, Instant updatedAt) {
    }

    public record SettingUpdateRequest(String value) {
    }

    public record FamilySizeDto(Long id, String name, String relation, Audience audience, String topSize,
                                String bottomSize, String ageBand, String notes, Instant createdAt, Instant updatedAt) {
    }

    public record FamilySizeRequest(String name, String relation, String audience, String topSize, String bottomSize,
                                    String ageBand, String notes) {
    }

    public record SuggestionRequest(String title, String details, String category) {
    }

    public record SuggestionDto(Long id, String title, String details, SuggestionCategory category,
                                SuggestionStatus status, String publicNote, boolean showPublic, Instant createdAt,
                                Instant updatedAt) {
    }

    public record SuggestionSubmitResponse(SuggestionDto suggestion, boolean rewardEligible, BigDecimal rewardCoins) {
    }

    public record PublicSuggestionDto(Long id, String title, SuggestionCategory category, SuggestionStatus status,
                                      String publicNote, Instant updatedAt) {
    }

    public record AdminSuggestionDto(Long id, Integer userId, String title, String details, SuggestionCategory category,
                                     SuggestionStatus status, String publicNote, boolean showPublic, Instant createdAt,
                                     Instant updatedAt) {
    }

    public record AdminSuggestionRequest(String title, String details, String category, String status,
                                         String publicNote, Boolean showPublic) {
    }

    public record SuggestionStatusRequest(String status, String publicNote, Boolean showPublic) {
    }

    public record FavouriteDto(Long productId, String slug, String name, BigDecimal price, String imageUrl,
                               String category, boolean active, Instant addedAt) {
    }

    public record ChecklistItem(String key, String label, boolean done, String href) {
    }

    public record NextStepDto(String type, Long orderId, String label, String href, LocalDate date) {
    }

    public record EarnRuleDto(String eventType, String label, BigDecimal points, Integer perDayCap, boolean onceOnly) {
    }

    public record GuideStageDto(String code, String label, String friendlyLabel, Integer targetMinutes,
                                boolean cancellable, boolean initial, boolean terminal, String refundPolicy,
                                Integer refundPercent) {
    }

    public record WorkflowGuideDto(String code, String label, String staffRole, List<GuideStageDto> stages) {
    }
}
