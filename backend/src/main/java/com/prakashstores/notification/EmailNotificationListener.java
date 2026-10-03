package com.prakashstores.notification;

import com.prakashstores.dto.EventDto;
import com.prakashstores.dto.OrderDto;
import com.prakashstores.dto.OrderItemDto;
import com.prakashstores.event.EventCreatedEvent;
import com.prakashstores.event.OrderPlacedEvent;
import com.prakashstores.model.User;
import com.prakashstores.repository.UserRepository;
import com.prakashstores.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Sends transactional email in reaction to domain events, off the request thread (@Async) and only
 * after the triggering transaction commits (AFTER_COMMIT; fallbackExecution=true so it also runs when
 * there is no surrounding transaction). Depends only on EmailService + UserRepository, so the
 * dependency direction is always domain → notification (no bean cycle).
 */
@Component
public class EmailNotificationListener {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationListener.class);

    private final EmailService emailService;
    private final UserRepository userRepository;

    public EmailNotificationListener(EmailService emailService, UserRepository userRepository) {
        this.emailService = emailService;
        this.userRepository = userRepository;
    }

    // ── Order confirmation → the customer ────────────────────────────────────
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onOrderPlaced(OrderPlacedEvent event) {
        OrderDto order = event.getOrder();
        if (order.getUserId() == null) {
            return; // guest order — no account to email
        }
        String to = userRepository.findById(order.getUserId()).map(User::getEmail).orElse(null);
        if (to == null || to.isBlank()) {
            log.warn("Order #{} has no customer email — skipping confirmation", order.getId());
            return;
        }
        emailService.sendHtml(to, "Your Prakash Stores order #" + order.getId() + " is confirmed",
                orderHtml(order));
    }

    // ── Event announcement → all registered users ────────────────────────────
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onEventCreated(EventCreatedEvent event) {
        EventDto e = event.getEvent();
        Set<String> recipients = new LinkedHashSet<>();
        for (User u : userRepository.findAll()) {
            if (u.getEmail() != null && !u.getEmail().isBlank()) {
                recipients.add(u.getEmail());
            }
        }
        String subject = "Upcoming event: " + e.getName();
        String html = eventHtml(e);
        int sent = 0;
        for (String to : recipients) {
            if (emailService.sendHtml(to, subject, html)) sent++;
        }
        log.info("Event '{}' announced to {}/{} users", e.getName(), sent, recipients.size());
    }

    // ── HTML builders (plain table-based markup — no template engine needed) ──
    private static String rupee(BigDecimal v) {
        return "₹" + (v == null ? "0" : v.toPlainString());
    }

    private String orderHtml(OrderDto o) {
        StringBuilder rows = new StringBuilder();
        for (OrderItemDto it : o.getOrderItems()) {
            String name = it.getProductName() + (it.getSize() != null && !it.getSize().isBlank()
                    ? " (Size " + it.getSize() + ")" : "");
            rows.append("<tr>")
                .append("<td style='padding:6px 10px;border-bottom:1px solid #eee'>").append(name).append("</td>")
                .append("<td style='padding:6px 10px;border-bottom:1px solid #eee;text-align:center'>").append(it.getQuantity()).append("</td>")
                .append("<td style='padding:6px 10px;border-bottom:1px solid #eee;text-align:right'>").append(rupee(it.getPriceAtPurchase())).append("</td>")
                .append("</tr>");
        }
        return "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#212121'>"
                + "<h2 style='color:#1A3A6D'>Thank you for your order!</h2>"
                + "<p>Your order <strong>#" + o.getId() + "</strong> has been placed and is <strong>"
                + o.getOrderStatus() + "</strong>.</p>"
                + "<table style='width:100%;border-collapse:collapse;margin:16px 0'>"
                + "<thead><tr>"
                + "<th style='text-align:left;padding:6px 10px;border-bottom:2px solid #ddd'>Item</th>"
                + "<th style='text-align:center;padding:6px 10px;border-bottom:2px solid #ddd'>Qty</th>"
                + "<th style='text-align:right;padding:6px 10px;border-bottom:2px solid #ddd'>Price</th>"
                + "</tr></thead><tbody>" + rows + "</tbody></table>"
                + "<p style='text-align:right;font-size:18px'><strong>Total: " + rupee(o.getTotalAmount()) + "</strong></p>"
                + "<p><strong>Delivery:</strong> " + o.getShippingMethod() + "<br>"
                + "<strong>Ship to:</strong> " + safe(o.getShippingAddress()) + "</p>"
                + "<hr style='border:none;border-top:1px solid #eee'>"
                + "<p style='color:#888;font-size:12px'>Prakash Stores · This is a demo store — no real payment was taken.</p>"
                + "</div>";
    }

    private String eventHtml(EventDto e) {
        String img = (e.getImageUrl() != null && !e.getImageUrl().isBlank())
                ? "<img src='" + e.getImageUrl() + "' alt='' style='max-width:100%;border-radius:8px;margin:12px 0'>" : "";
        return "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#212121'>"
                + "<h2 style='color:#1A3A6D'>You're invited: " + safe(e.getName()) + "</h2>"
                + img
                + "<p><strong>When:</strong> " + e.getDate() + (e.getTime() != null ? " at " + e.getTime() : "") + "<br>"
                + (e.getLocation() != null ? "<strong>Where:</strong> " + safe(e.getLocation()) : "") + "</p>"
                + "<p>" + safe(e.getDescription()) + "</p>"
                + "<hr style='border:none;border-top:1px solid #eee'>"
                + "<p style='color:#888;font-size:12px'>Prakash Stores · You're receiving this because you have an account with us.</p>"
                + "</div>";
    }

    private static String safe(String s) {
        return s == null ? "" : s;
    }
}
