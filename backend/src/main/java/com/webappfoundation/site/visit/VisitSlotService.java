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

import java.time.LocalTime;
import java.util.List;
import java.util.Map;

/** Admin management of weekly visit slots (CRUD + bulk import, audited). */
@Service
public class VisitSlotService {

    private final VisitSlotRepository repository;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public VisitSlotService(VisitSlotRepository repository, SpreadsheetParser spreadsheetParser,
                            AuditService auditService) {
        this.repository = repository;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    public List<VisitDtos.VisitSlotDto> list() {
        return repository.findAllByOrderByWeekdayAscStartTimeAsc().stream().map(VisitSlotService::toDto).toList();
    }

    @Transactional
    public VisitDtos.VisitSlotDto create(VisitDtos.VisitSlotUpsertRequest req) {
        VisitSlot s = new VisitSlot();
        apply(s, req);
        repository.findFirstByWeekdayAndStartTime(s.getWeekday(), s.getStartTime()).ifPresent(existing -> {
            throw SiteGuards.conflict("A slot already exists on that weekday at that time");
        });
        s = repository.save(s);
        auditService.record(SiteAuditActions.VISIT_SLOT_UPSERT, AuditActions.SUCCESS, "VISIT_SLOT",
                String.valueOf(s.getId()), "weekday=" + s.getWeekday() + " start=" + s.getStartTime());
        return toDto(s);
    }

    @Transactional
    public VisitDtos.VisitSlotDto update(Long id, VisitDtos.VisitSlotUpsertRequest req) {
        VisitSlot s = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Visit slot not found"));
        apply(s, req);
        VisitSlot saved = s;
        repository.findFirstByWeekdayAndStartTime(s.getWeekday(), s.getStartTime()).ifPresent(existing -> {
            if (!existing.getId().equals(saved.getId())) {
                throw SiteGuards.conflict("A slot already exists on that weekday at that time");
            }
        });
        s = repository.save(s);
        auditService.record(SiteAuditActions.VISIT_SLOT_UPSERT, AuditActions.SUCCESS, "VISIT_SLOT",
                String.valueOf(id), "weekday=" + s.getWeekday() + " start=" + s.getStartTime());
        return toDto(s);
    }

    @Transactional
    public void delete(Long id) {
        VisitSlot s = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Visit slot not found"));
        repository.delete(s);
        auditService.record(SiteAuditActions.VISIT_SLOT_DELETE, AuditActions.SUCCESS, "VISIT_SLOT",
                String.valueOf(id), "weekday=" + s.getWeekday() + " start=" + s.getStartTime());
    }

    /**
     * Columns: weekday (1-7, MON..SUN or ALL), starttime, durationminutes, capacity, mode, active.
     * A row with weekday ALL creates/updates the slot on every day. Existing weekday+time rows are updated.
     */
    @Transactional
    public BulkUploadResult bulkImport(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            try {
                String activeRaw = row.get("active");
                for (Integer day : SiteGuards.weekdays(row.get("weekday"))) {
                    VisitDtos.VisitSlotUpsertRequest req = new VisitDtos.VisitSlotUpsertRequest(day,
                            row.get("starttime"), SiteGuards.parseIntOrNull(row.get("durationminutes")),
                            SiteGuards.parseIntOrNull(row.get("capacity")), row.get("mode"),
                            SiteGuards.clean(activeRaw) == null || SiteGuards.truthy(activeRaw));
                    LocalTime start = SiteGuards.time(req.startTime(), "startTime");
                    VisitSlot s = repository.findFirstByWeekdayAndStartTime(day, start).orElseGet(VisitSlot::new);
                    apply(s, req);
                    repository.save(s);
                    result.setCreated(result.getCreated() + 1);
                }
            } catch (ResponseStatusException e) {
                result.addError(rowNum, e.getReason());
            }
        }
        auditService.record(SiteAuditActions.VISIT_SLOT_IMPORT, AuditActions.SUCCESS, "VISIT_SLOT", null,
                "upserted=" + result.getCreated() + " failed=" + result.getFailed());
        return result;
    }

    private void apply(VisitSlot s, VisitDtos.VisitSlotUpsertRequest req) {
        if (req.weekday() == null || req.weekday() < 1 || req.weekday() > 7) {
            throw SiteGuards.bad("weekday must be 1 (Mon) to 7 (Sun)");
        }
        s.setWeekday(req.weekday());
        s.setStartTime(SiteGuards.time(req.startTime(), "startTime"));
        int duration = req.durationMinutes() == null ? 45 : req.durationMinutes();
        if (duration < 15 || duration > 240) {
            throw SiteGuards.bad("durationMinutes must be between 15 and 240");
        }
        s.setDurationMinutes(duration);
        int capacity = req.capacity() == null ? 2 : req.capacity();
        if (capacity < 1 || capacity > 20) {
            throw SiteGuards.bad("capacity must be between 1 and 20");
        }
        s.setCapacity(capacity);
        VisitSlotMode mode = SiteGuards.enumValue(VisitSlotMode.class, req.mode(), "mode", false);
        s.setMode(mode == null ? VisitSlotMode.BOTH : mode);
        s.setActive(req.active() == null || req.active());
    }

    static VisitDtos.VisitSlotDto toDto(VisitSlot s) {
        return new VisitDtos.VisitSlotDto(s.getId(), s.getWeekday(), s.getStartTime(), s.getDurationMinutes(),
                s.getCapacity(), s.getMode(), s.isActive());
    }
}
