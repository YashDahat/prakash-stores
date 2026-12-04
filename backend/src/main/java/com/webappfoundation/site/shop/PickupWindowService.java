package com.webappfoundation.site.shop;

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
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Click &amp; Collect pickup windows: public options per date, admin CRUD + bulk import (audited). */
@Service
public class PickupWindowService {

    /** How many days ahead (inclusive) a pickup may be planned. */
    public static final int MAX_DAYS_AHEAD = 3;

    private final PickupWindowRepository repository;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public PickupWindowService(PickupWindowRepository repository, SpreadsheetParser spreadsheetParser,
                               AuditService auditService) {
        this.repository = repository;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    /** Active windows offered on {@code date} (default today); {@code available} = still bookable now. */
    public List<ShopDtos.PickupWindowOptionDto> options(LocalDate date) {
        LocalDate d = date == null ? SiteGuards.today() : date;
        List<ShopDtos.PickupWindowOptionDto> out = new ArrayList<>();
        for (PickupWindow w : repository.findByActiveTrueOrderBySortOrderAscStartTimeAsc()) {
            if (!offeredOn(w, d)) {
                continue;
            }
            out.add(new ShopDtos.PickupWindowOptionDto(w.getId(), w.getLabel(), w.getStartTime(), w.getEndTime(),
                    isBookable(w, d)));
        }
        return out;
    }

    public boolean offeredOn(PickupWindow w, LocalDate d) {
        return SiteGuards.weekdays(w.getWeekdays()).contains(d.getDayOfWeek().getValue());
    }

    /** Date within today..today+3, window offered that weekday and (for today) not already over. */
    public boolean isBookable(PickupWindow w, LocalDate d) {
        LocalDate today = SiteGuards.today();
        if (!w.isActive() || d.isBefore(today) || d.isAfter(today.plusDays(MAX_DAYS_AHEAD)) || !offeredOn(w, d)) {
            return false;
        }
        return !d.equals(today) || SiteGuards.nowTime().isBefore(w.getEndTime());
    }

    public List<ShopDtos.PickupWindowDto> list() {
        return repository.findAllByOrderBySortOrderAscStartTimeAsc().stream().map(this::toDto).toList();
    }

    @Transactional
    public ShopDtos.PickupWindowDto create(ShopDtos.PickupWindowUpsertRequest req) {
        PickupWindow w = new PickupWindow();
        apply(w, req);
        w = repository.save(w);
        auditService.record(SiteAuditActions.PICKUP_WINDOW_UPSERT, AuditActions.SUCCESS, "PICKUP_WINDOW",
                String.valueOf(w.getId()), "label=" + w.getLabel());
        return toDto(w);
    }

    @Transactional
    public ShopDtos.PickupWindowDto update(Long id, ShopDtos.PickupWindowUpsertRequest req) {
        PickupWindow w = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Pickup window not found"));
        apply(w, req);
        w = repository.save(w);
        auditService.record(SiteAuditActions.PICKUP_WINDOW_UPSERT, AuditActions.SUCCESS, "PICKUP_WINDOW",
                String.valueOf(id), "label=" + w.getLabel());
        return toDto(w);
    }

    @Transactional
    public void delete(Long id) {
        PickupWindow w = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Pickup window not found"));
        repository.delete(w);
        auditService.record(SiteAuditActions.PICKUP_WINDOW_DELETE, AuditActions.SUCCESS, "PICKUP_WINDOW",
                String.valueOf(id), "label=" + w.getLabel());
    }

    /** Columns: label,starttime,endtime,weekdays,active,sortorder. Rows matching an existing label update it. */
    @Transactional
    public BulkUploadResult bulkImport(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            try {
                String activeRaw = row.get("active");
                ShopDtos.PickupWindowUpsertRequest req = new ShopDtos.PickupWindowUpsertRequest(row.get("label"),
                        row.get("starttime"), row.get("endtime"),
                        new ArrayList<>(SiteGuards.weekdays(row.get("weekdays"))),
                        SiteGuards.clean(activeRaw) == null || SiteGuards.truthy(activeRaw),
                        SiteGuards.parseIntOrNull(row.get("sortorder")));
                String label = SiteGuards.text(req.label(), 40, "label", true);
                PickupWindow w = repository.findFirstByLabelIgnoreCase(label).orElseGet(PickupWindow::new);
                apply(w, req);
                repository.save(w);
                result.setCreated(result.getCreated() + 1);
            } catch (ResponseStatusException e) {
                result.addError(rowNum, e.getReason());
            }
        }
        auditService.record(SiteAuditActions.PICKUP_WINDOW_IMPORT, AuditActions.SUCCESS, "PICKUP_WINDOW", null,
                "upserted=" + result.getCreated() + " failed=" + result.getFailed());
        return result;
    }

    private void apply(PickupWindow w, ShopDtos.PickupWindowUpsertRequest req) {
        w.setLabel(SiteGuards.text(req.label(), 40, "label", true));
        LocalTime start = SiteGuards.time(req.startTime(), "startTime");
        LocalTime end = SiteGuards.time(req.endTime(), "endTime");
        if (!start.isBefore(end)) {
            throw SiteGuards.bad("startTime must be before endTime");
        }
        w.setStartTime(start);
        w.setEndTime(end);
        w.setWeekdays(SiteGuards.weekdaysCsv(req.weekdays() == null || req.weekdays().isEmpty()
                ? List.of(1, 2, 3, 4, 5, 6, 7) : req.weekdays()));
        w.setActive(req.active() == null || req.active());
        w.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
    }

    ShopDtos.PickupWindowDto toDto(PickupWindow w) {
        Set<Integer> days = SiteGuards.weekdays(w.getWeekdays());
        return new ShopDtos.PickupWindowDto(w.getId(), w.getLabel(), w.getStartTime(), w.getEndTime(),
                new ArrayList<>(days), w.isActive(), w.getSortOrder());
    }
}
