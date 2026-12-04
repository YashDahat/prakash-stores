package com.webappfoundation.site.shop;

import com.webappfoundation.connector.ActionConnector;
import com.webappfoundation.connector.ConnectorAction;
import com.webappfoundation.connector.ConnectorCategory;
import com.webappfoundation.connector.ConnectorResult;
import com.webappfoundation.connector.OrderStageContext;
import com.webappfoundation.model.Branch;
import com.webappfoundation.model.Order;
import com.webappfoundation.model.OrderItem;
import com.webappfoundation.model.ProductVariant;
import com.webappfoundation.model.User;
import com.webappfoundation.repository.BranchRepository;
import com.webappfoundation.repository.OrderRepository;
import com.webappfoundation.repository.ProductVariantRepository;
import com.webappfoundation.repository.UserRepository;
import com.webappfoundation.service.ConnectorConfigService;
import com.webappfoundation.service.EmailService;
import com.webappfoundation.site.SiteGuards;
import com.webappfoundation.site.engage.SiteSettingService;
import com.webappfoundation.site.visit.VisitMode;
import com.webappfoundation.site.visit.VisitRequest;
import com.webappfoundation.site.visit.VisitRequestRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Set;

/**
 * Prakash Stores customer emails with real details, as a bindable connector ({@code id="prakash.notify"}):
 * {@code notify.pickup-ready} ("ready at the counter, held for N hours", with the chosen branch and pickup
 * window) and {@code notify.visit-booked} (visit date/time/mode). Sends through the foundation EmailService.
 */
@Component
public class PrakashNotifyConnector implements ActionConnector {

    public static final String ID = "prakash.notify";
    public static final String PICKUP_READY = "notify.pickup-ready";
    public static final String VISIT_BOOKED = "notify.visit-booked";

    private static final String PHONE = "+91 93710 25731";
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("EEEE d MMMM", Locale.ENGLISH);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);

    private final EmailService emailService;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final BranchRepository branchRepository;
    private final ProductVariantRepository variantRepository;
    private final PickupPlanRepository pickupPlanRepository;
    private final VisitRequestRepository visitRequestRepository;
    private final SiteSettingService siteSettingService;
    private final ConnectorConfigService configService;

    @Value("${app.base-url:http://localhost:8080}")
    private String appBaseUrl;

    public PrakashNotifyConnector(EmailService emailService, UserRepository userRepository,
                                  OrderRepository orderRepository, BranchRepository branchRepository,
                                  ProductVariantRepository variantRepository,
                                  PickupPlanRepository pickupPlanRepository,
                                  VisitRequestRepository visitRequestRepository,
                                  SiteSettingService siteSettingService, ConnectorConfigService configService) {
        this.emailService = emailService;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.branchRepository = branchRepository;
        this.variantRepository = variantRepository;
        this.pickupPlanRepository = pickupPlanRepository;
        this.visitRequestRepository = visitRequestRepository;
        this.siteSettingService = siteSettingService;
        this.configService = configService;
    }

    @Override
    public String id() {
        return ID;
    }

    @Override
    public String displayName() {
        return "Prakash Stores emails";
    }

    @Override
    public ConnectorCategory category() {
        return ConnectorCategory.NOTIFICATION;
    }

    @Override
    public boolean enabled() {
        return configService.isEnabled(ID, true);
    }

    @Override
    public Set<ConnectorAction> actions() {
        return Set.of(new ConnectorAction(PICKUP_READY, "Email: ready for pickup"),
                new ConnectorAction(VISIT_BOOKED, "Email: visit booked"));
    }

    @Override
    public ConnectorResult execute(String actionCode, OrderStageContext ctx) {
        Order order = ctx.getOrderId() == null ? null : orderRepository.findById(ctx.getOrderId()).orElse(null);
        if (order == null) {
            return ConnectorResult.fail("Order not found");
        }
        User user = userRepository.findById(order.getUserId()).orElse(null);
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            return ConnectorResult.fail("No customer email");
        }
        String subject;
        String body;
        if (PICKUP_READY.equals(actionCode)) {
            subject = "Your clothes are ready — " + order.getOrderNumber();
            body = pickupReady(order, user);
        } else if (VISIT_BOOKED.equals(actionCode)) {
            subject = "Your personal shopping visit is booked — " + order.getOrderNumber();
            body = visitBooked(order, user);
        } else {
            return ConnectorResult.fail("Unknown action " + actionCode);
        }
        boolean sent = emailService.sendHtml(user.getEmail(), subject, body);
        return sent ? ConnectorResult.ok("Emailed customer") : ConnectorResult.fail("Email send failed");
    }

    private String pickupReady(Order order, User user) {
        PickupPlan plan = pickupPlanRepository.findByOrderId(order.getId()).orElse(null);
        Branch branch = null;
        if (plan != null) {
            branch = branchRepository.findBySlug(plan.getBranchSlug()).orElse(null);
        }
        if (branch == null && order.getBranchId() != null) {
            branch = branchRepository.findById(order.getBranchId()).orElse(null);
        }
        String where = placeName(branch);
        int hold = siteSettingService.holdHours();
        StringBuilder items = new StringBuilder();
        for (OrderItem i : order.getItems()) {
            String size = sizeLabel(i);
            items.append("<li>").append(SiteGuards.html(i.getName()))
                    .append(size == null ? "" : " (size " + SiteGuards.html(size) + ")")
                    .append(" × ").append(i.getQuantity()).append("</li>");
        }
        String when = plan == null ? ""
                : "<p>You planned to collect on <strong>" + plan.getPickupDate().format(DAY) + "</strong>, "
                + SiteGuards.html(plan.getWindowLabel()) + ".</p>";
        String pay = order.getPaymentState() != null && "AWAITING_PAYMENT".equals(order.getPaymentState().name())
                ? "<p>Try everything on at the counter and pay when you collect.</p>" : "";
        return frame("Your clothes are ready",
                "<p>Hi " + SiteGuards.html(user.getFirstName()) + ",</p>"
                        + "<p>Your clothes are ready at <strong>" + SiteGuards.html(where) + "</strong>. "
                        + "We'll hold them for " + hold + " hours.</p>"
                        + when + "<ul>" + items + "</ul>" + pay
                        + "<p>Order <strong>" + SiteGuards.html(order.getOrderNumber()) + "</strong> · "
                        + "<a href='" + appBaseUrl + "/orders/" + order.getId() + "'>View your order</a></p>");
    }

    /** The order line's size: the snapshot label if set, else looked up from the variant id in variantKey. */
    private String sizeLabel(OrderItem i) {
        if (i.getVariantLabel() != null && !i.getVariantLabel().isBlank()) {
            return i.getVariantLabel();
        }
        if (i.getVariantKey() == null || !i.getVariantKey().trim().matches("\\d+")) {
            return null;
        }
        return variantRepository.findById(Long.parseLong(i.getVariantKey().trim()))
                .map(ProductVariant::getLabel).orElse(null);
    }

    private String visitBooked(Order order, User user) {
        VisitRequest v = visitRequestRepository.findByOrderId(order.getId()).orElse(null);
        if (v == null) {
            return frame("Your visit is booked", "<p>Hi " + SiteGuards.html(user.getFirstName())
                    + ",</p><p>Your personal shopping visit is booked. We'll WhatsApp you to confirm.</p>");
        }
        Branch branch = branchRepository.findBySlug(v.getBranchSlug()).orElse(null);
        String how = v.getMode() == VisitMode.WHATSAPP_VIDEO
                ? "on a WhatsApp video call"
                : "at " + SiteGuards.html(placeName(branch));
        return frame("Your visit is booked",
                "<p>Hi " + SiteGuards.html(user.getFirstName()) + ",</p>"
                        + "<p>Your free personal shopping visit is booked for <strong>" + v.getVisitDate().format(DAY)
                        + " at " + v.getSlotStart().format(TIME) + "</strong>, " + how + ".</p>"
                        + "<p>We'll WhatsApp you on " + SiteGuards.html(v.getWhatsappPhone())
                        + " to confirm and ask about sizes.</p>"
                        + "<p>Booking <strong>" + SiteGuards.html(order.getOrderNumber()) + "</strong> · "
                        + "<a href='" + appBaseUrl + "/orders/" + order.getId() + "'>View or cancel</a></p>");
    }

    private String placeName(Branch branch) {
        if (branch == null || "aundh-road".equals(branch.getSlug())) {
            return "Showroom No. 1, Madhukunj, Aundh Road";
        }
        return branch.getName() + (branch.getAddressLine() == null ? "" : ", " + branch.getAddressLine());
    }

    private String frame(String heading, String inner) {
        return "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#212121'>"
                + "<h2 style='color:#7A1F2B'>" + heading + "</h2>" + inner
                + "<hr style='border:none;border-top:1px solid #eee'>"
                + "<p style='color:#888;font-size:12px'>Prakash Stores · Call or WhatsApp " + PHONE + "</p>"
                + "</div>";
    }
}
