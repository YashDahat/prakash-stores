package com.webappfoundation.site.engage;

import com.webappfoundation.dto.BulkUploadResult;
import com.webappfoundation.dto.LoyaltyEventRuleDto;
import com.webappfoundation.model.LoyaltyEventType;
import com.webappfoundation.service.AuditActions;
import com.webappfoundation.service.AuditService;
import com.webappfoundation.service.LoyaltyConfigService;
import com.webappfoundation.service.LoyaltyEventService;
import com.webappfoundation.service.SpreadsheetParser;
import com.webappfoundation.site.SiteAuditActions;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/** "Suggest an idea": customer submit (rewarded via the SUGGESTION loyalty event), public list, admin management. */
@Service
public class SuggestionService {

    private final SuggestionRepository repository;
    private final LoyaltyEventService loyaltyEventService;
    private final LoyaltyConfigService loyaltyConfigService;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public SuggestionService(SuggestionRepository repository, LoyaltyEventService loyaltyEventService,
                             LoyaltyConfigService loyaltyConfigService, SpreadsheetParser spreadsheetParser,
                             AuditService auditService) {
        this.repository = repository;
        this.loyaltyEventService = loyaltyEventService;
        this.loyaltyConfigService = loyaltyConfigService;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    @Transactional
    public EngageDtos.SuggestionSubmitResponse submit(Integer userId, EngageDtos.SuggestionRequest req) {
        SiteGuards.requireUser(userId);
        if (req == null) {
            throw SiteGuards.bad("Tell us your idea");
        }
        String title = SiteGuards.text(req.title(), 80, "title", true);
        if (title.length() < 3) {
            throw SiteGuards.bad("title must be at least 3 characters");
        }
        Instant now = Instant.now();
        Suggestion s = repository.save(Suggestion.builder()
                .userId(userId)
                .title(title)
                .details(SiteGuards.text(req.details(), 500, "details", false))
                .category(category(req.category()))
                .status(SuggestionStatus.NEW)
                .showPublic(false)
                .createdAt(now)
                .updatedAt(now)
                .build());
        // Reward submitting (never the content): the loyalty engine applies the per-day cap itself.
        loyaltyEventService.record(userId, LoyaltyEventType.SUGGESTION, null, Map.of("suggestionId", s.getId()));
        LoyaltyEventRuleDto rule = loyaltyConfigService.listEventRules().stream()
                .filter(r -> r.getEventType() == LoyaltyEventType.SUGGESTION).findFirst().orElse(null);
        boolean eligible = rule != null && rule.isEarnsCoins();
        BigDecimal coins = eligible ? rule.getPoints() : null;
        return new EngageDtos.SuggestionSubmitResponse(toDto(s), eligible, coins);
    }

    public List<EngageDtos.SuggestionDto> mine(Integer userId) {
        SiteGuards.requireUser(userId);
        return repository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(SuggestionService::toDto).toList();
    }

    public List<EngageDtos.PublicSuggestionDto> publicList() {
        return repository.findByShowPublicTrueOrderByUpdatedAtDesc().stream()
                .map(s -> new EngageDtos.PublicSuggestionDto(s.getId(), s.getTitle(), s.getCategory(), s.getStatus(),
                        s.getPublicNote(), s.getUpdatedAt()))
                .toList();
    }

    // ── Admin ──

    public List<EngageDtos.AdminSuggestionDto> adminList() {
        return repository.findAllByOrderByCreatedAtDesc().stream().map(SuggestionService::toAdminDto).toList();
    }

    @Transactional
    public EngageDtos.AdminSuggestionDto adminCreate(EngageDtos.AdminSuggestionRequest req) {
        Instant now = Instant.now();
        Suggestion s = Suggestion.builder().createdAt(now).build();
        applyAdmin(s, req);
        s.setUpdatedAt(now);
        s = repository.save(s);
        auditService.record(SiteAuditActions.SUGGESTION_UPSERT, AuditActions.SUCCESS, "SUGGESTION",
                String.valueOf(s.getId()), "status=" + s.getStatus());
        return toAdminDto(s);
    }

    @Transactional
    public EngageDtos.AdminSuggestionDto adminUpdate(Long id, EngageDtos.AdminSuggestionRequest req) {
        Suggestion s = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Suggestion not found"));
        applyAdmin(s, req);
        s.setUpdatedAt(Instant.now());
        s = repository.save(s);
        auditService.record(SiteAuditActions.SUGGESTION_UPSERT, AuditActions.SUCCESS, "SUGGESTION",
                String.valueOf(id), "status=" + s.getStatus() + " public=" + s.isShowPublic());
        return toAdminDto(s);
    }

    @Transactional
    public EngageDtos.AdminSuggestionDto setStatus(Long id, EngageDtos.SuggestionStatusRequest req) {
        Suggestion s = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Suggestion not found"));
        if (req == null) {
            throw SiteGuards.bad("status is required");
        }
        SuggestionStatus from = s.getStatus();
        s.setStatus(SiteGuards.enumValue(SuggestionStatus.class, req.status(), "status", true));
        if (req.publicNote() != null) {
            s.setPublicNote(SiteGuards.text(req.publicNote(), 300, "publicNote", false));
        }
        if (req.showPublic() != null) {
            s.setShowPublic(req.showPublic());
        }
        s.setUpdatedAt(Instant.now());
        s = repository.save(s);
        auditService.record(SiteAuditActions.SUGGESTION_STATUS, AuditActions.SUCCESS, "SUGGESTION",
                String.valueOf(id), from + " -> " + s.getStatus() + " public=" + s.isShowPublic());
        return toAdminDto(s);
    }

    @Transactional
    public void adminDelete(Long id) {
        Suggestion s = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Suggestion not found"));
        repository.delete(s);
        auditService.record(SiteAuditActions.SUGGESTION_DELETE, AuditActions.SUCCESS, "SUGGESTION",
                String.valueOf(id), "deleted");
    }

    /** Columns: title,details,category,status,publicnote,showpublic. Imported rows have no customer. */
    @Transactional
    public BulkUploadResult bulkImport(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            try {
                EngageDtos.AdminSuggestionRequest req = new EngageDtos.AdminSuggestionRequest(row.get("title"),
                        row.get("details"), row.get("category"), row.get("status"), row.get("publicnote"),
                        SiteGuards.truthy(row.get("showpublic")));
                Instant now = Instant.now();
                Suggestion s = Suggestion.builder().createdAt(now).build();
                applyAdmin(s, req);
                s.setUpdatedAt(now);
                repository.save(s);
                result.setCreated(result.getCreated() + 1);
            } catch (ResponseStatusException e) {
                result.addError(rowNum, e.getReason());
            }
        }
        auditService.record(SiteAuditActions.SUGGESTION_IMPORT, AuditActions.SUCCESS, "SUGGESTION", null,
                "created=" + result.getCreated() + " failed=" + result.getFailed());
        return result;
    }

    private void applyAdmin(Suggestion s, EngageDtos.AdminSuggestionRequest req) {
        if (req == null) {
            throw SiteGuards.bad("Details are required");
        }
        String title = SiteGuards.text(req.title(), 80, "title", true);
        if (title.length() < 3) {
            throw SiteGuards.bad("title must be at least 3 characters");
        }
        s.setTitle(title);
        s.setDetails(SiteGuards.text(req.details(), 500, "details", false));
        s.setCategory(category(req.category()));
        SuggestionStatus status = SiteGuards.enumValue(SuggestionStatus.class, req.status(), "status", false);
        s.setStatus(status == null ? (s.getStatus() == null ? SuggestionStatus.NEW : s.getStatus()) : status);
        s.setPublicNote(SiteGuards.text(req.publicNote(), 300, "publicNote", false));
        s.setShowPublic(Boolean.TRUE.equals(req.showPublic()));
    }

    private static SuggestionCategory category(String raw) {
        SuggestionCategory c = SiteGuards.enumValue(SuggestionCategory.class, raw, "category", false);
        return c == null ? SuggestionCategory.OTHER : c;
    }

    static EngageDtos.SuggestionDto toDto(Suggestion s) {
        return new EngageDtos.SuggestionDto(s.getId(), s.getTitle(), s.getDetails(), s.getCategory(), s.getStatus(),
                s.getPublicNote(), s.isShowPublic(), s.getCreatedAt(), s.getUpdatedAt());
    }

    static EngageDtos.AdminSuggestionDto toAdminDto(Suggestion s) {
        return new EngageDtos.AdminSuggestionDto(s.getId(), s.getUserId(), s.getTitle(), s.getDetails(), s.getCategory(),
                s.getStatus(), s.getPublicNote(), s.isShowPublic(), s.getCreatedAt(), s.getUpdatedAt());
    }
}
