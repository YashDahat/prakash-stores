package com.webappfoundation.site.engage;

import com.webappfoundation.dto.BulkUploadResult;
import com.webappfoundation.service.AuditActions;
import com.webappfoundation.service.AuditService;
import com.webappfoundation.service.SpreadsheetParser;
import com.webappfoundation.site.SiteAuditActions;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Known, validated site settings: seasonalBanner and holdHours. */
@Service
public class SiteSettingService {

    public static final String SEASONAL_BANNER = "seasonalBanner";
    public static final String HOLD_HOURS = "holdHours";
    public static final List<String> BANNERS = List.of("none", "winter", "sankranti", "padwa", "wedding", "diwali");

    /** key -> default value. */
    public static final Map<String, String> DEFAULTS;

    static {
        Map<String, String> d = new LinkedHashMap<>();
        d.put(SEASONAL_BANNER, "winter");
        d.put(HOLD_HOURS, "48");
        DEFAULTS = d;
    }

    private final SiteSettingRepository repository;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public SiteSettingService(SiteSettingRepository repository, SpreadsheetParser spreadsheetParser,
                              AuditService auditService) {
        this.repository = repository;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    public EngageDtos.PublicSettingsDto publicSettings() {
        return new EngageDtos.PublicSettingsDto(value(SEASONAL_BANNER), holdHours());
    }

    public int holdHours() {
        try {
            return Integer.parseInt(value(HOLD_HOURS));
        } catch (NumberFormatException e) {
            return 48;
        }
    }

    public String value(String key) {
        return repository.findBySettingKey(key).map(SiteSetting::getSettingValue).orElse(DEFAULTS.get(key));
    }

    public List<EngageDtos.SettingDto> list() {
        return DEFAULTS.keySet().stream().map(k -> {
            SiteSetting s = repository.findBySettingKey(k).orElse(null);
            return new EngageDtos.SettingDto(s == null ? null : s.getId(), k,
                    s == null ? DEFAULTS.get(k) : s.getSettingValue(), allowed(k), s == null ? null : s.getUpdatedAt());
        }).toList();
    }

    /** Insert the default only when the key is missing (boot seeding). */
    @Transactional
    public void ensureDefaults() {
        DEFAULTS.forEach((k, v) -> {
            if (repository.findBySettingKey(k).isEmpty()) {
                repository.save(SiteSetting.builder().settingKey(k).settingValue(v).updatedAt(Instant.now()).build());
            }
        });
    }

    @Transactional
    public EngageDtos.SettingDto update(String key, String rawValue) {
        String value = validate(key, rawValue);
        SiteSetting s = repository.findBySettingKey(key)
                .orElseGet(() -> SiteSetting.builder().settingKey(key).build());
        s.setSettingValue(value);
        s.setUpdatedAt(Instant.now());
        s = repository.save(s);
        auditService.record(SiteAuditActions.SITE_SETTING_UPDATE, AuditActions.SUCCESS, "SITE_SETTING", key,
                "value=" + value);
        return new EngageDtos.SettingDto(s.getId(), key, value, allowed(key), s.getUpdatedAt());
    }

    /** Columns: key,value. */
    @Transactional
    public BulkUploadResult bulkImport(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            try {
                String key = SiteGuards.text(row.get("key"), 60, "key", true);
                String value = validate(key, row.get("value"));
                SiteSetting s = repository.findBySettingKey(key)
                        .orElseGet(() -> SiteSetting.builder().settingKey(key).build());
                s.setSettingValue(value);
                s.setUpdatedAt(Instant.now());
                repository.save(s);
                result.setCreated(result.getCreated() + 1);
            } catch (ResponseStatusException e) {
                result.addError(rowNum, e.getReason());
            }
        }
        auditService.record(SiteAuditActions.SITE_SETTING_IMPORT, AuditActions.SUCCESS, "SITE_SETTING", null,
                "updated=" + result.getCreated() + " failed=" + result.getFailed());
        return result;
    }

    private String validate(String key, String raw) {
        if (key == null || !DEFAULTS.containsKey(key)) {
            throw SiteGuards.bad("Unknown setting: " + key + " (known: " + DEFAULTS.keySet() + ")");
        }
        String v = SiteGuards.text(raw, 60, "value", true);
        if (SEASONAL_BANNER.equals(key)) {
            String lower = v.toLowerCase(Locale.ROOT);
            if (!BANNERS.contains(lower)) {
                throw SiteGuards.bad("seasonalBanner must be one of " + BANNERS);
            }
            return lower;
        }
        if (HOLD_HOURS.equals(key)) {
            int h;
            try {
                h = Integer.parseInt(v);
            } catch (NumberFormatException e) {
                throw SiteGuards.bad("holdHours must be a whole number");
            }
            if (h < 1 || h > 168) {
                throw SiteGuards.bad("holdHours must be between 1 and 168");
            }
            return String.valueOf(h);
        }
        return v;
    }

    private List<String> allowed(String key) {
        return SEASONAL_BANNER.equals(key) ? BANNERS : null;
    }
}
