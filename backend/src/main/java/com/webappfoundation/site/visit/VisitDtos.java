package com.webappfoundation.site.visit;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Request/response shapes for personal shopping visits. */
public final class VisitDtos {

    private VisitDtos() {
    }

    public record VisitSlotDto(Long id, Integer weekday, LocalTime startTime, Integer durationMinutes, Integer capacity,
                               VisitSlotMode mode, boolean active) {
    }

    public record VisitSlotUpsertRequest(Integer weekday, String startTime, Integer durationMinutes, Integer capacity,
                                         String mode, Boolean active) {
    }

    public record BlackoutDateDto(Long id, LocalDate date, String reason) {
    }

    public record BlackoutUpsertRequest(LocalDate date, String reason) {
    }

    public record SlotAvailability(Long slotId, LocalTime startTime, Integer durationMinutes, VisitSlotMode mode,
                                   Integer capacity, Integer remaining) {
    }

    public record DayAvailability(LocalDate date, boolean blackout, String blackoutReason,
                                  List<SlotAvailability> slots) {
    }

    public record Option(String code, String label) {
    }

    public record BranchOption(String slug, String name) {
    }

    public record VisitOptionsDto(List<String> shoppingFor, List<String> occasions, List<Option> budgetBands,
                                  List<String> modes, List<BranchOption> branches, String defaultBranchSlug,
                                  int peopleMin, int peopleMax, int minDaysAhead, int maxDaysAhead) {
    }

    public record BookVisitRequest(String branchSlug, LocalDate visitDate, Long slotId, String mode,
                                   List<String> shoppingFor, String occasion, String budgetBand, Integer peopleCount,
                                   String sizesNote, String notes, String whatsappPhone, Boolean contactConsent) {
    }

    public record VisitDto(Long id, Long orderId, String orderNumber, String currentStageCode, String stageLabel,
                           String branchSlug, String branchName, LocalDate visitDate, Long slotId, LocalTime slotStart,
                           Integer durationMinutes, VisitMode mode, List<String> shoppingFor, String occasion,
                           String budgetBand, String budgetBandLabel, Integer peopleCount, String sizesNote,
                           String notes, String whatsappPhone, boolean contactConsent, Instant createdAt) {
    }

    public record BookVisitResponse(Long orderId, String orderNumber, VisitDto visit) {
    }
}
