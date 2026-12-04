package com.webappfoundation.site.visit;

import com.webappfoundation.security.CurrentUser;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Personal shopping visits: public options/availability, signed-in booking and "my visits". */
@RestController
@RequestMapping("/api/v1/visits")
public class VisitController {

    private final VisitService visitService;

    public VisitController(VisitService visitService) {
        this.visitService = visitService;
    }

    @GetMapping("/options")
    public VisitDtos.VisitOptionsDto options() {
        return visitService.options();
    }

    @GetMapping("/availability")
    public List<VisitDtos.DayAvailability> availability(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String branchSlug) {
        return visitService.availability(from, to, branchSlug);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VisitDtos.BookVisitResponse book(@CurrentUser Integer userId, @RequestBody VisitDtos.BookVisitRequest request) {
        return visitService.book(userId, request);
    }

    @GetMapping("/mine")
    public List<VisitDtos.VisitDto> mine(@CurrentUser Integer userId) {
        return visitService.mine(userId);
    }

    @GetMapping("/{orderId}")
    public VisitDtos.VisitDto get(@CurrentUser Integer userId, @PathVariable Long orderId) {
        return visitService.get(userId, orderId);
    }
}
