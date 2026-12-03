package com.webappfoundation.site.engage;

import com.webappfoundation.model.Order;
import com.webappfoundation.model.WorkflowStage;
import com.webappfoundation.repository.OrderRepository;
import com.webappfoundation.service.WorkflowService;
import com.webappfoundation.site.SiteGuards;
import com.webappfoundation.site.visit.VisitRequest;
import com.webappfoundation.site.visit.VisitRequestRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** "Get started" checklist and the one useful next step for a signed-in customer. */
@Service
public class JourneyService {

    private static final String CLICK_COLLECT = "click-collect";
    private static final String STYLE_VISIT = "style-visit";

    private final OrderRepository orderRepository;
    private final WorkflowService workflowService;
    private final VisitRequestRepository visitRepository;
    private final FamilySizeProfileRepository familyRepository;
    private final SuggestionRepository suggestionRepository;
    private final SiteReviewLookupRepository reviewLookup;
    private final SiteFeedbackLookupRepository feedbackLookup;

    public JourneyService(OrderRepository orderRepository, WorkflowService workflowService,
                          VisitRequestRepository visitRepository, FamilySizeProfileRepository familyRepository,
                          SuggestionRepository suggestionRepository, SiteReviewLookupRepository reviewLookup,
                          SiteFeedbackLookupRepository feedbackLookup) {
        this.orderRepository = orderRepository;
        this.workflowService = workflowService;
        this.visitRepository = visitRepository;
        this.familyRepository = familyRepository;
        this.suggestionRepository = suggestionRepository;
        this.reviewLookup = reviewLookup;
        this.feedbackLookup = feedbackLookup;
    }

    public List<EngageDtos.ChecklistItem> getStarted(Integer userId) {
        SiteGuards.requireUser(userId);
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        boolean collect = orders.stream().anyMatch(o -> CLICK_COLLECT.equals(o.getWorkflowCode()) && !cancelled(o));
        boolean visit = orders.stream().anyMatch(o -> STYLE_VISIT.equals(o.getWorkflowCode()) && !cancelled(o));
        List<EngageDtos.ChecklistItem> items = new ArrayList<>();
        items.add(new EngageDtos.ChecklistItem("account", "Create your account", true, "/account"));
        items.add(new EngageDtos.ChecklistItem("family-sizes", "Save your family's sizes",
                familyRepository.countByUserId(userId) > 0, "/account/family-sizes"));
        items.add(new EngageDtos.ChecklistItem("first-collect", "Reserve clothes for Click & Collect", collect, "/shop"));
        items.add(new EngageDtos.ChecklistItem("first-visit", "Book a free personal shopping visit", visit, "/personal-shopping"));
        items.add(new EngageDtos.ChecklistItem("review", "Rate something you bought", reviewLookup.existsByUserId(userId), "/orders"));
        items.add(new EngageDtos.ChecklistItem("feedback", "Tell us how your order went", feedbackLookup.existsByUserId(userId), "/orders"));
        items.add(new EngageDtos.ChecklistItem("suggestion", "Suggest an idea",
                suggestionRepository.countByUserId(userId) > 0, "/ideas"));
        return items;
    }

    public EngageDtos.NextStepDto nextStep(Integer userId) {
        SiteGuards.requireUser(userId);
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        Map<Long, Order> byId = new HashMap<>();
        orders.forEach(o -> byId.put(o.getId(), o));
        LocalDate today = SiteGuards.today();

        Optional<VisitRequest> upcoming = visitRepository.findByUserIdOrderByVisitDateDescSlotStartDesc(userId).stream()
                .filter(v -> !v.getVisitDate().isBefore(today))
                .filter(v -> {
                    Order o = byId.get(v.getOrderId());
                    return o != null && !terminal(o);
                })
                .min(Comparator.comparing(VisitRequest::getVisitDate).thenComparing(VisitRequest::getSlotStart));
        if (upcoming.isPresent()) {
            VisitRequest v = upcoming.get();
            return new EngageDtos.NextStepDto("UPCOMING_VISIT", v.getOrderId(),
                    "Your personal shopping visit on " + v.getVisitDate() + " at " + v.getSlotStart(),
                    "/orders/" + v.getOrderId(), v.getVisitDate());
        }
        for (Order o : orders) {
            if (CLICK_COLLECT.equals(o.getWorkflowCode()) && "READY".equals(o.getCurrentStageCode())) {
                return new EngageDtos.NextStepDto("READY_PICKUP", o.getId(),
                        "Order " + o.getOrderNumber() + " is ready at the counter", "/orders/" + o.getId(), null);
            }
        }
        for (Order o : orders) {
            if (!terminal(o)) {
                return new EngageDtos.NextStepDto("ACTIVE_ORDER", o.getId(),
                        "Track order " + o.getOrderNumber(), "/orders/" + o.getId(), null);
            }
        }
        for (Order o : orders) {
            if (CLICK_COLLECT.equals(o.getWorkflowCode()) && "COLLECTED".equals(o.getCurrentStageCode())) {
                return new EngageDtos.NextStepDto("REORDER", o.getId(),
                        "Shop again from order " + o.getOrderNumber(), "/orders/" + o.getId(), null);
            }
        }
        return new EngageDtos.NextStepDto("NONE", null, "Browse the new arrivals", "/shop", null);
    }

    private boolean cancelled(Order o) {
        return WorkflowService.CANCELLED_CODE.equals(o.getCurrentStageCode());
    }

    private boolean terminal(Order o) {
        return workflowService.stages(o.getWorkflowCode()).stream()
                .filter(s -> s.getCode().equals(o.getCurrentStageCode()))
                .map(WorkflowStage::isTerminal)
                .findFirst().orElse(true);
    }
}
