package com.webappfoundation.site.engage;

import com.webappfoundation.security.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Signed-in helpers: Get-started checklist + next useful step. */
@RestController
@RequestMapping("/api/v1/me")
public class JourneyController {

    private final JourneyService service;

    public JourneyController(JourneyService service) {
        this.service = service;
    }

    @GetMapping("/get-started")
    public List<EngageDtos.ChecklistItem> getStarted(@CurrentUser Integer userId) {
        return service.getStarted(userId);
    }

    @GetMapping("/next-step")
    public EngageDtos.NextStepDto nextStep(@CurrentUser Integer userId) {
        return service.nextStep(userId);
    }
}
