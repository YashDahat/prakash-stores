package com.webappfoundation.site.shop;

import com.webappfoundation.model.Branch;
import com.webappfoundation.model.Order;
import com.webappfoundation.model.WorkflowStage;
import com.webappfoundation.repository.BranchRepository;
import com.webappfoundation.repository.OrderRepository;
import com.webappfoundation.service.WorkflowService;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The customer's pickup plan (date, window, branch, collector) for a Click &amp; Collect order. */
@Service
public class PickupPlanService {

    public static final String DEFAULT_BRANCH_SLUG = "aundh-road";

    private final PickupPlanRepository planRepository;
    private final PickupWindowRepository windowRepository;
    private final PickupWindowService windowService;
    private final OrderRepository orderRepository;
    private final BranchRepository branchRepository;
    private final WorkflowService workflowService;

    public PickupPlanService(PickupPlanRepository planRepository, PickupWindowRepository windowRepository,
                             PickupWindowService windowService, OrderRepository orderRepository,
                             BranchRepository branchRepository, WorkflowService workflowService) {
        this.planRepository = planRepository;
        this.windowRepository = windowRepository;
        this.windowService = windowService;
        this.orderRepository = orderRepository;
        this.branchRepository = branchRepository;
        this.workflowService = workflowService;
    }

    /** Owner read; 404 when no plan has been saved yet. */
    public ShopDtos.PickupPlanDto get(Integer userId, Long orderId) {
        Order order = ownedClickCollectOrder(userId, orderId);
        PickupPlan plan = planRepository.findByOrderId(orderId)
                .orElseThrow(() -> SiteGuards.notFound("No pickup plan yet for this order"));
        return toDto(plan, editable(order));
    }

    @Transactional
    public ShopDtos.PickupPlanDto save(Integer userId, Long orderId, ShopDtos.PickupPlanRequest req) {
        Order order = ownedClickCollectOrder(userId, orderId);
        if (!editable(order)) {
            throw SiteGuards.conflict("This order is already collected or cancelled, so the pickup plan can't change");
        }
        if (req == null) {
            throw SiteGuards.bad("Pickup details are required");
        }
        LocalDate date = req.pickupDate();
        LocalDate today = SiteGuards.today();
        if (date == null) {
            throw SiteGuards.bad("pickupDate is required");
        }
        if (date.isBefore(today) || date.isAfter(today.plusDays(PickupWindowService.MAX_DAYS_AHEAD))) {
            throw SiteGuards.bad("Pick a date from today up to " + PickupWindowService.MAX_DAYS_AHEAD + " days ahead");
        }
        if (req.windowId() == null) {
            throw SiteGuards.bad("windowId is required");
        }
        PickupWindow window = windowRepository.findById(req.windowId())
                .orElseThrow(() -> SiteGuards.bad("Unknown pickup window"));
        if (!windowService.isBookable(window, date)) {
            throw SiteGuards.bad("That pickup window isn't available on " + date + " – please choose another");
        }
        String branchSlug = SiteGuards.clean(req.branchSlug());
        if (branchSlug == null) {
            branchSlug = orderBranchSlug(order);
        }
        Branch branch = branchRepository.findBySlug(branchSlug)
                .orElseThrow(() -> SiteGuards.bad("Unknown branch"));
        if (!branch.isActive()) {
            throw SiteGuards.bad("That branch isn't taking pickups right now");
        }
        String collectorName = SiteGuards.text(req.collectorName(), 60, "collectorName", false);
        String collectorPhone = SiteGuards.mobile(req.collectorPhone(), "collectorPhone", false);
        String note = SiteGuards.text(req.note(), 200, "note", false);

        Instant now = Instant.now();
        PickupPlan plan = planRepository.findByOrderId(orderId).orElseGet(() -> PickupPlan.builder()
                .orderId(orderId).userId(order.getUserId()).createdAt(now).build());
        plan.setPickupDate(date);
        plan.setWindowId(window.getId());
        plan.setWindowLabel(window.getLabel());
        plan.setBranchSlug(branch.getSlug());
        plan.setCollectorName(collectorName);
        plan.setCollectorPhone(collectorPhone);
        plan.setNote(note);
        plan.setUpdatedAt(now);
        plan = planRepository.save(plan);
        return toDto(plan, true);
    }

    public List<ShopDtos.AdminPickupPlanDto> adminList(LocalDate date) {
        List<PickupPlan> plans = date == null
                ? planRepository.findByPickupDateGreaterThanEqualOrderByPickupDateAsc(SiteGuards.today())
                : planRepository.findByPickupDateOrderByWindowLabelAsc(date);
        Map<Long, Order> orders = orderRepository.findAllById(plans.stream().map(PickupPlan::getOrderId).toList())
                .stream().collect(Collectors.toMap(Order::getId, Function.identity()));
        List<ShopDtos.AdminPickupPlanDto> out = new ArrayList<>();
        for (PickupPlan p : plans) {
            Order o = orders.get(p.getOrderId());
            out.add(new ShopDtos.AdminPickupPlanDto(toDto(p, o != null && editable(o)),
                    o == null ? null : o.getOrderNumber(), o == null ? null : o.getCurrentStageCode(),
                    o == null || o.getPaymentState() == null ? null : o.getPaymentState().name(),
                    o == null || o.getPaymentMode() == null ? null : o.getPaymentMode().name()));
        }
        return out;
    }

    public Optional<PickupPlan> findForOrder(Long orderId) {
        return planRepository.findByOrderId(orderId);
    }

    // ── helpers ──

    private Order ownedClickCollectOrder(Integer userId, Long orderId) {
        SiteGuards.requireUser(userId);
        Order order = orderRepository.findById(orderId).orElseThrow(() -> SiteGuards.notFound("Order not found"));
        if (!userId.equals(order.getUserId())) {
            throw SiteGuards.forbidden("Not your order");
        }
        if (!ShopWorkflowSeeder.CLICK_COLLECT.equals(order.getWorkflowCode())) {
            throw SiteGuards.bad("Pickup plans apply to Click & Collect orders only");
        }
        return order;
    }

    private boolean editable(Order order) {
        try {
            WorkflowStage stage = workflowService.stage(order.getWorkflowCode(), order.getCurrentStageCode());
            return !stage.isTerminal();
        } catch (RuntimeException e) {
            return false;
        }
    }

    private String orderBranchSlug(Order order) {
        if (order.getBranchId() != null) {
            return branchRepository.findById(order.getBranchId()).map(Branch::getSlug).orElse(DEFAULT_BRANCH_SLUG);
        }
        return DEFAULT_BRANCH_SLUG;
    }

    private ShopDtos.PickupPlanDto toDto(PickupPlan p, boolean editable) {
        String branchName = branchRepository.findBySlug(p.getBranchSlug()).map(Branch::getName).orElse(null);
        return new ShopDtos.PickupPlanDto(p.getId(), p.getOrderId(), p.getPickupDate(), p.getWindowId(),
                p.getWindowLabel(), p.getBranchSlug(), branchName, p.getCollectorName(), p.getCollectorPhone(),
                p.getNote(), editable, p.getCreatedAt(), p.getUpdatedAt());
    }
}
