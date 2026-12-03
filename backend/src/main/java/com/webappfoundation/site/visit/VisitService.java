package com.webappfoundation.site.visit;

import com.webappfoundation.dto.CartLineInput;
import com.webappfoundation.dto.OrderDto;
import com.webappfoundation.dto.PlaceOrderRequest;
import com.webappfoundation.model.Branch;
import com.webappfoundation.model.FulfillmentType;
import com.webappfoundation.model.Order;
import com.webappfoundation.model.PaymentMode;
import com.webappfoundation.model.Product;
import com.webappfoundation.model.WorkflowStage;
import com.webappfoundation.repository.BranchRepository;
import com.webappfoundation.repository.OrderRepository;
import com.webappfoundation.repository.ProductRepository;
import com.webappfoundation.service.AuditActions;
import com.webappfoundation.service.AuditService;
import com.webappfoundation.service.OrderService;
import com.webappfoundation.service.WorkflowService;
import com.webappfoundation.site.SiteAuditActions;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Personal shopping visits. A booking places a ₹0 order for the "personal-shopping-visit" product on the
 * style-visit workflow through the foundation OrderService (free orders are marked PAID and jump straight to
 * the onPaidEntry stage BOOKED), and stores the visit details in {@link VisitRequest} in the same transaction.
 * Capacity is per slot, per date, per branch; a pessimistic lock on the slot row prevents double-booking.
 */
@Service
public class VisitService {

    public static final String VISIT_PRODUCT_SLUG = "personal-shopping-visit";
    public static final String DEFAULT_BRANCH_SLUG = "aundh-road";
    public static final String WORKFLOW = "style-visit";
    public static final int MIN_DAYS_AHEAD = 1;
    public static final int MAX_DAYS_AHEAD = 30;

    public static final List<String> SHOPPING_FOR = List.of("Men", "Women", "Kids", "Whole family");
    public static final List<String> OCCASIONS = List.of("Everyday", "Office", "Festival", "Wedding", "College", "Winter layers");
    public static final List<VisitDtos.Option> BUDGET_BANDS = List.of(
            new VisitDtos.Option("UP_TO_2K", "Up to ₹2,000"),
            new VisitDtos.Option("2K_5K", "₹2,000–₹5,000"),
            new VisitDtos.Option("5K_10K", "₹5,000–₹10,000"),
            new VisitDtos.Option("10K_PLUS", "₹10,000+"));

    private final VisitSlotRepository slotRepository;
    private final BlackoutDateRepository blackoutRepository;
    private final VisitRequestRepository requestRepository;
    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final BranchRepository branchRepository;
    private final WorkflowService workflowService;
    private final AuditService auditService;

    public VisitService(VisitSlotRepository slotRepository, BlackoutDateRepository blackoutRepository,
                        VisitRequestRepository requestRepository, OrderService orderService,
                        OrderRepository orderRepository, ProductRepository productRepository,
                        BranchRepository branchRepository, WorkflowService workflowService,
                        AuditService auditService) {
        this.slotRepository = slotRepository;
        this.blackoutRepository = blackoutRepository;
        this.requestRepository = requestRepository;
        this.orderService = orderService;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.branchRepository = branchRepository;
        this.workflowService = workflowService;
        this.auditService = auditService;
    }

    public VisitDtos.VisitOptionsDto options() {
        List<VisitDtos.BranchOption> branches = branchRepository.findByActiveTrue().stream()
                .map(b -> new VisitDtos.BranchOption(b.getSlug(), b.getName())).toList();
        return new VisitDtos.VisitOptionsDto(SHOPPING_FOR, OCCASIONS, BUDGET_BANDS,
                Arrays.stream(VisitMode.values()).map(Enum::name).toList(), branches, DEFAULT_BRANCH_SLUG,
                1, 6, MIN_DAYS_AHEAD, MAX_DAYS_AHEAD);
    }

    /** Per-date slot availability at a branch; dates default to tomorrow .. +13 days, bounded to tomorrow .. +30. */
    public List<VisitDtos.DayAvailability> availability(LocalDate from, LocalDate to, String branchSlug) {
        Branch branch = activeBranch(branchSlug);
        LocalDate first = SiteGuards.today().plusDays(MIN_DAYS_AHEAD);
        LocalDate last = SiteGuards.today().plusDays(MAX_DAYS_AHEAD);
        LocalDate f = from == null || from.isBefore(first) ? first : from;
        LocalDate t = to == null ? f.plusDays(13) : to;
        if (t.isAfter(last)) {
            t = last;
        }
        if (t.isBefore(f)) {
            return List.of();
        }
        if (ChronoUnit.DAYS.between(f, t) > 31) {
            throw SiteGuards.bad("Ask for at most 31 days at a time");
        }
        Map<LocalDate, String> blackouts = new HashMap<>();
        blackoutRepository.findByBlackoutDateBetween(f, t)
                .forEach(b -> blackouts.put(b.getBlackoutDate(), b.getReason() == null ? "Closed for visits" : b.getReason()));
        Map<Integer, List<VisitSlot>> slotsByDay = slotRepository.findByActiveTrueOrderByWeekdayAscStartTimeAsc().stream()
                .collect(Collectors.groupingBy(VisitSlot::getWeekday));
        Map<String, Long> live = new HashMap<>();
        for (Object[] row : requestRepository.liveCounts(f, t, branch.getSlug())) {
            live.put(row[0] + "|" + row[1], ((Number) row[2]).longValue());
        }
        List<VisitDtos.DayAvailability> days = new ArrayList<>();
        for (LocalDate d = f; !d.isAfter(t); d = d.plusDays(1)) {
            if (blackouts.containsKey(d)) {
                days.add(new VisitDtos.DayAvailability(d, true, blackouts.get(d), List.of()));
                continue;
            }
            List<VisitDtos.SlotAvailability> slots = new ArrayList<>();
            for (VisitSlot s : slotsByDay.getOrDefault(d.getDayOfWeek().getValue(), List.of())) {
                long taken = live.getOrDefault(d + "|" + s.getId(), 0L);
                int remaining = (int) Math.max(0, s.getCapacity() - taken);
                slots.add(new VisitDtos.SlotAvailability(s.getId(), s.getStartTime(), s.getDurationMinutes(), s.getMode(),
                        s.getCapacity(), remaining));
            }
            days.add(new VisitDtos.DayAvailability(d, false, null, slots));
        }
        return days;
    }

    @Transactional
    public VisitDtos.BookVisitResponse book(Integer userId, VisitDtos.BookVisitRequest req) {
        SiteGuards.requireUser(userId);
        if (req == null) {
            throw SiteGuards.bad("Visit details are required");
        }
        Branch branch = activeBranch(req.branchSlug());
        VisitMode mode = SiteGuards.enumValue(VisitMode.class, req.mode(), "mode", true);
        LocalDate date = req.visitDate();
        if (date == null) {
            throw SiteGuards.bad("visitDate is required");
        }
        LocalDate today = SiteGuards.today();
        if (date.isBefore(today.plusDays(MIN_DAYS_AHEAD)) || date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            throw SiteGuards.bad("Choose a date from tomorrow up to " + MAX_DAYS_AHEAD + " days ahead");
        }
        if (blackoutRepository.existsByBlackoutDate(date)) {
            throw SiteGuards.bad("We're not taking visits on " + date + " – please pick another day");
        }
        List<String> shoppingFor = shoppingFor(req.shoppingFor());
        String occasion = pick(req.occasion(), OCCASIONS, "occasion");
        String budget = budgetCode(req.budgetBand());
        int people = req.peopleCount() == null ? 0 : req.peopleCount();
        if (people < 1 || people > 6) {
            throw SiteGuards.bad("peopleCount must be between 1 and 6");
        }
        String sizesNote = SiteGuards.text(req.sizesNote(), 300, "sizesNote", false);
        String notes = SiteGuards.text(req.notes(), 300, "notes", false);
        String phone = SiteGuards.mobile(req.whatsappPhone(), "whatsappPhone", true);
        if (!Boolean.TRUE.equals(req.contactConsent())) {
            throw SiteGuards.bad("Please agree to be contacted on WhatsApp about this visit");
        }
        if (req.slotId() == null) {
            throw SiteGuards.bad("slotId is required");
        }

        // Lock the slot row, then count live bookings — concurrent bookings for this slot queue here.
        VisitSlot slot = slotRepository.lockById(req.slotId()).orElseThrow(() -> SiteGuards.bad("Unknown slot"));
        if (!slot.isActive() || slot.getWeekday() != date.getDayOfWeek().getValue()) {
            throw SiteGuards.bad("That slot isn't offered on " + date);
        }
        if (!slot.getMode().accepts(mode)) {
            throw SiteGuards.bad("That slot doesn't take " + (mode == VisitMode.IN_STORE ? "in-store" : "WhatsApp video") + " visits");
        }
        long taken = requestRepository.countLive(date, slot.getId(), branch.getSlug());
        if (taken >= slot.getCapacity()) {
            throw SiteGuards.conflict("That slot just filled up");
        }

        Product product = productRepository.findBySlug(VISIT_PRODUCT_SLUG)
                .filter(Product::isActive)
                .orElseThrow(() -> SiteGuards.conflict("Personal shopping visits are paused right now"));
        OrderDto order = orderService.placeOrder(userId, PlaceOrderRequest.builder()
                .items(List.of(CartLineInput.builder().itemType("PRODUCT").itemId(product.getId()).quantity(1).build()))
                .branchId(branch.getId())
                .fulfillmentType(FulfillmentType.SELF_PICKUP)
                .paymentMode(PaymentMode.ONLINE)
                .connectorSelections(Map.of())
                .build());

        VisitRequest visit = requestRepository.save(VisitRequest.builder()
                .orderId(order.getId())
                .userId(userId)
                .branchSlug(branch.getSlug())
                .visitDate(date)
                .slotId(slot.getId())
                .slotStart(slot.getStartTime())
                .mode(mode)
                .shoppingFor(String.join(",", shoppingFor))
                .occasion(occasion)
                .budgetBand(budget)
                .peopleCount(people)
                .sizesNote(sizesNote)
                .notes(notes)
                .whatsappPhone(phone)
                .contactConsent(true)
                .createdAt(Instant.now())
                .build());
        auditService.record(SiteAuditActions.VISIT_BOOKED, AuditActions.SUCCESS, "ORDER", String.valueOf(order.getId()),
                "date=" + date + " slot=" + slot.getId() + " branch=" + branch.getSlug() + " mode=" + mode);
        Order entity = orderRepository.findById(order.getId()).orElse(null);
        return new VisitDtos.BookVisitResponse(order.getId(), order.getOrderNumber(), toDto(visit, entity, slot.getDurationMinutes()));
    }

    public VisitDtos.VisitDto get(Integer userId, Long orderId) {
        SiteGuards.requireUser(userId);
        VisitRequest v = requestRepository.findByOrderId(orderId)
                .orElseThrow(() -> SiteGuards.notFound("Visit not found"));
        if (!userId.equals(v.getUserId())) {
            throw SiteGuards.forbidden("Not your visit");
        }
        return toDto(v, orderRepository.findById(orderId).orElse(null), duration(v.getSlotId()));
    }

    public List<VisitDtos.VisitDto> mine(Integer userId) {
        SiteGuards.requireUser(userId);
        return withOrders(requestRepository.findByUserIdOrderByVisitDateDescSlotStartDesc(userId));
    }

    public List<VisitDtos.VisitDto> adminList(LocalDate from, LocalDate to) {
        LocalDate f = from == null ? SiteGuards.today() : from;
        LocalDate t = to == null ? f.plusDays(30) : to;
        if (t.isBefore(f)) {
            throw SiteGuards.bad("to must not be before from");
        }
        return withOrders(requestRepository.findByVisitDateBetweenOrderByVisitDateAscSlotStartAsc(f, t));
    }

    // ── helpers ──

    private List<VisitDtos.VisitDto> withOrders(List<VisitRequest> visits) {
        Map<Long, Order> orders = orderRepository.findAllById(visits.stream().map(VisitRequest::getOrderId).toList())
                .stream().collect(Collectors.toMap(Order::getId, Function.identity()));
        Map<Long, Integer> durations = slotRepository.findAll().stream()
                .collect(Collectors.toMap(VisitSlot::getId, VisitSlot::getDurationMinutes));
        return visits.stream().map(v -> toDto(v, orders.get(v.getOrderId()), durations.get(v.getSlotId()))).toList();
    }

    private Integer duration(Long slotId) {
        return slotRepository.findById(slotId).map(VisitSlot::getDurationMinutes).orElse(null);
    }

    private Branch activeBranch(String slug) {
        String s = SiteGuards.clean(slug) == null ? DEFAULT_BRANCH_SLUG : slug.trim();
        Branch b = branchRepository.findBySlug(s).orElseThrow(() -> SiteGuards.bad("Unknown branch: " + s));
        if (!b.isActive()) {
            throw SiteGuards.bad("That branch isn't taking visits right now");
        }
        return b;
    }

    private List<String> shoppingFor(List<String> raw) {
        if (raw == null || raw.isEmpty()) {
            throw SiteGuards.bad("Tell us who you're shopping for");
        }
        Set<String> out = new LinkedHashSet<>();
        for (String r : raw) {
            out.add(pick(r, SHOPPING_FOR, "shoppingFor"));
        }
        return new ArrayList<>(out);
    }

    private static String pick(String raw, List<String> allowed, String field) {
        String t = SiteGuards.clean(raw);
        if (t == null) {
            throw SiteGuards.bad(field + " is required");
        }
        for (String a : allowed) {
            if (a.equalsIgnoreCase(t)) {
                return a;
            }
        }
        throw SiteGuards.bad(field + " must be one of " + allowed);
    }

    private static String budgetCode(String raw) {
        String t = SiteGuards.clean(raw);
        if (t == null) {
            throw SiteGuards.bad("budgetBand is required");
        }
        for (VisitDtos.Option o : BUDGET_BANDS) {
            if (o.code().equalsIgnoreCase(t) || o.label().equals(t)) {
                return o.code();
            }
        }
        throw SiteGuards.bad("budgetBand must be one of UP_TO_2K, 2K_5K, 5K_10K, 10K_PLUS");
    }

    private static String budgetLabel(String code) {
        return BUDGET_BANDS.stream().filter(o -> o.code().equals(code)).map(VisitDtos.Option::label)
                .findFirst().orElse(code);
    }

    private VisitDtos.VisitDto toDto(VisitRequest v, Order order, Integer durationMinutes) {
        String stageCode = order == null ? null : order.getCurrentStageCode();
        String stageLabel = null;
        if (order != null) {
            stageLabel = workflowService.stages(order.getWorkflowCode()).stream()
                    .filter(s -> s.getCode().equals(order.getCurrentStageCode()))
                    .map(WorkflowStage::getLabel).findFirst().orElse(null);
        }
        String branchName = branchRepository.findBySlug(v.getBranchSlug()).map(Branch::getName).orElse(null);
        List<String> forList = v.getShoppingFor() == null ? List.of() : Arrays.asList(v.getShoppingFor().split(","));
        return new VisitDtos.VisitDto(v.getId(), v.getOrderId(), order == null ? null : order.getOrderNumber(),
                stageCode, stageLabel, v.getBranchSlug(), branchName, v.getVisitDate(), v.getSlotId(), v.getSlotStart(),
                durationMinutes, v.getMode(), forList, v.getOccasion(), v.getBudgetBand(), budgetLabel(v.getBudgetBand()),
                v.getPeopleCount(), v.getSizesNote(), v.getNotes(), v.getWhatsappPhone(), v.isContactConsent(),
                v.getCreatedAt());
    }
}
