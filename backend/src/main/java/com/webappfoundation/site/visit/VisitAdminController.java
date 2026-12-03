package com.webappfoundation.site.visit;

import com.webappfoundation.dto.BulkUploadResult;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

/** Admin: visit slots, blackout dates, and the read-only visits list. */
@RestController
@RequestMapping("/api/v1/admin")
public class VisitAdminController {

    private final VisitSlotService slotService;
    private final BlackoutDateService blackoutService;
    private final VisitService visitService;

    public VisitAdminController(VisitSlotService slotService, BlackoutDateService blackoutService,
                                VisitService visitService) {
        this.slotService = slotService;
        this.blackoutService = blackoutService;
        this.visitService = visitService;
    }

    @GetMapping("/visit-slots")
    public List<VisitDtos.VisitSlotDto> slots() {
        return slotService.list();
    }

    @PostMapping("/visit-slots")
    public VisitDtos.VisitSlotDto createSlot(@RequestBody VisitDtos.VisitSlotUpsertRequest request) {
        return slotService.create(request);
    }

    @PutMapping("/visit-slots/{id}")
    public VisitDtos.VisitSlotDto updateSlot(@PathVariable Long id, @RequestBody VisitDtos.VisitSlotUpsertRequest request) {
        return slotService.update(id, request);
    }

    @DeleteMapping("/visit-slots/{id}")
    public ResponseEntity<Void> deleteSlot(@PathVariable Long id) {
        slotService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/visit-slots/bulk-upload")
    public BulkUploadResult bulkSlots(@RequestPart("file") MultipartFile file) {
        return slotService.bulkImport(file);
    }

    @GetMapping("/blackout-dates")
    public List<VisitDtos.BlackoutDateDto> blackouts() {
        return blackoutService.list();
    }

    @PostMapping("/blackout-dates")
    public VisitDtos.BlackoutDateDto createBlackout(@RequestBody VisitDtos.BlackoutUpsertRequest request) {
        return blackoutService.create(request);
    }

    @PutMapping("/blackout-dates/{id}")
    public VisitDtos.BlackoutDateDto updateBlackout(@PathVariable Long id, @RequestBody VisitDtos.BlackoutUpsertRequest request) {
        return blackoutService.update(id, request);
    }

    @DeleteMapping("/blackout-dates/{id}")
    public ResponseEntity<Void> deleteBlackout(@PathVariable Long id) {
        blackoutService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/blackout-dates/bulk-upload")
    public BulkUploadResult bulkBlackouts(@RequestPart("file") MultipartFile file) {
        return blackoutService.bulkImport(file);
    }

    @GetMapping("/visits")
    public List<VisitDtos.VisitDto> visits(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return visitService.adminList(from, to);
    }
}
