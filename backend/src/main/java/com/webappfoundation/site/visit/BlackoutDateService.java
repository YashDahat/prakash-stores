package com.webappfoundation.site.visit;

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

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Admin management of visit blackout dates (CRUD + bulk import, audited). */
@Service
public class BlackoutDateService {

    private final BlackoutDateRepository repository;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public BlackoutDateService(BlackoutDateRepository repository, SpreadsheetParser spreadsheetParser,
                               AuditService auditService) {
        this.repository = repository;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    public List<VisitDtos.BlackoutDateDto> list() {
        return repository.findAllByOrderByBlackoutDateAsc().stream().map(BlackoutDateService::toDto).toList();
    }

    @Transactional
    public VisitDtos.BlackoutDateDto create(VisitDtos.BlackoutUpsertRequest req) {
        LocalDate date = requireDate(req);
        if (repository.existsByBlackoutDate(date)) {
            throw SiteGuards.conflict("That date is already blocked");
        }
        BlackoutDate b = repository.save(BlackoutDate.builder().blackoutDate(date)
                .reason(SiteGuards.text(req.reason(), 120, "reason", false)).build());
        auditService.record(SiteAuditActions.BLACKOUT_UPSERT, AuditActions.SUCCESS, "BLACKOUT_DATE",
                String.valueOf(b.getId()), "date=" + date);
        return toDto(b);
    }

    @Transactional
    public VisitDtos.BlackoutDateDto update(Long id, VisitDtos.BlackoutUpsertRequest req) {
        BlackoutDate b = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Blackout date not found"));
        LocalDate date = requireDate(req);
        repository.findByBlackoutDate(date).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw SiteGuards.conflict("That date is already blocked");
            }
        });
        b.setBlackoutDate(date);
        b.setReason(SiteGuards.text(req.reason(), 120, "reason", false));
        b = repository.save(b);
        auditService.record(SiteAuditActions.BLACKOUT_UPSERT, AuditActions.SUCCESS, "BLACKOUT_DATE",
                String.valueOf(id), "date=" + date);
        return toDto(b);
    }

    @Transactional
    public void delete(Long id) {
        BlackoutDate b = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Blackout date not found"));
        repository.delete(b);
        auditService.record(SiteAuditActions.BLACKOUT_DELETE, AuditActions.SUCCESS, "BLACKOUT_DATE",
                String.valueOf(id), "date=" + b.getBlackoutDate());
    }

    /** Columns: date (yyyy-MM-dd or dd/MM/yyyy), reason. Existing dates get their reason updated. */
    @Transactional
    public BulkUploadResult bulkImport(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            try {
                LocalDate date = SiteGuards.date(row.get("date"), "date");
                String reason = SiteGuards.text(row.get("reason"), 120, "reason", false);
                BlackoutDate b = repository.findByBlackoutDate(date)
                        .orElseGet(() -> BlackoutDate.builder().blackoutDate(date).build());
                b.setReason(reason);
                repository.save(b);
                result.setCreated(result.getCreated() + 1);
            } catch (ResponseStatusException e) {
                result.addError(rowNum, e.getReason());
            }
        }
        auditService.record(SiteAuditActions.BLACKOUT_IMPORT, AuditActions.SUCCESS, "BLACKOUT_DATE", null,
                "upserted=" + result.getCreated() + " failed=" + result.getFailed());
        return result;
    }

    private LocalDate requireDate(VisitDtos.BlackoutUpsertRequest req) {
        if (req == null || req.date() == null) {
            throw SiteGuards.bad("date is required");
        }
        return req.date();
    }

    static VisitDtos.BlackoutDateDto toDto(BlackoutDate b) {
        return new VisitDtos.BlackoutDateDto(b.getId(), b.getBlackoutDate(), b.getReason());
    }
}
