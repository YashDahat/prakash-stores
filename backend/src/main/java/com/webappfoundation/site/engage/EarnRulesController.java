package com.webappfoundation.site.engage;

import com.webappfoundation.model.LoyaltyEventType;
import com.webappfoundation.service.LoyaltyConfigService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Public "ways to earn" (live coin-earning rules). Served under /api/v1/site/** because SecurityConfig
 * requires sign-in for everything under /api/v1/loyalty/**.
 */
@RestController
public class EarnRulesController {

    private static final Map<LoyaltyEventType, String> LABELS = new EnumMap<>(LoyaltyEventType.class);

    static {
        LABELS.put(LoyaltyEventType.REVIEW, "Rate something you bought");
        LABELS.put(LoyaltyEventType.REVIEW_MEDIA, "Add a photo to your rating");
        LABELS.put(LoyaltyEventType.FEEDBACK, "Tell us how your order went");
        LABELS.put(LoyaltyEventType.SUGGESTION, "Suggest an idea");
        LABELS.put(LoyaltyEventType.REFERRAL_PURCHASE, "A friend you invited makes a first purchase");
        LABELS.put(LoyaltyEventType.REFERRAL_SIGNUP, "A friend you invited joins");
        LABELS.put(LoyaltyEventType.SIGNUP, "Join Prakash Stores");
        LABELS.put(LoyaltyEventType.PROFILE_COMPLETE, "Complete your profile");
        LABELS.put(LoyaltyEventType.PURCHASE, "Shop with us");
        LABELS.put(LoyaltyEventType.SHARE_CLICK, "Share something you like");
        LABELS.put(LoyaltyEventType.NOTIF_OPT_IN, "Turn on updates");
    }

    private final LoyaltyConfigService loyaltyConfigService;

    public EarnRulesController(LoyaltyConfigService loyaltyConfigService) {
        this.loyaltyConfigService = loyaltyConfigService;
    }

    @GetMapping("/api/v1/site/earn-rules")
    public List<EngageDtos.EarnRuleDto> earnRules() {
        return loyaltyConfigService.listEventRules().stream()
                .filter(r -> r.isEarnsCoins() && r.getPoints() != null && r.getPoints().signum() > 0)
                .map(r -> new EngageDtos.EarnRuleDto(r.getEventType().name(), label(r.getEventType()), r.getPoints(),
                        r.getPerDayCap(), r.isOnceOnly()))
                .toList();
    }

    private static String label(LoyaltyEventType type) {
        String l = LABELS.get(type);
        if (l != null) {
            return l;
        }
        String s = type.name().replace('_', ' ').toLowerCase(Locale.ROOT);
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }
}
