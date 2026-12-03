package com.webappfoundation.site.shop;

import com.webappfoundation.connector.LoyaltyEarnConnector;
import com.webappfoundation.connector.LoyaltyReversalConnector;
import com.webappfoundation.connector.builtin.EmailConnector;
import com.webappfoundation.connector.demo.DemoRefundConnector;
import com.webappfoundation.dto.WorkflowDto;
import com.webappfoundation.model.RefundPolicy;
import com.webappfoundation.service.WorkflowService;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.function.UnaryOperator;

/**
 * Defines Prakash Stores' two order workflows through the sanctioned {@link WorkflowService#defineWorkflow}
 * (idempotent: no-op once the code exists, so admin edits at /admin/workflow survive restarts).
 * <ul>
 *   <li>{@code click-collect} (default): PLACED → PACKING(onPaidEntry) → READY → COLLECTED, + CANCELLED</li>
 *   <li>{@code style-visit}: REQUESTED → BOOKED(onPaidEntry, ₹0 path lands here) → CONFIRMED → VISITED, + CANCELLED</li>
 * </ul>
 * The loyalty earn/reverse bindings are listed explicitly as well: LoyaltyWorkflowBindingInitializer skips
 * duplicates, and this guarantees they exist even if that initializer ran before this seeder on first boot.
 */
@Component
@Order(10)
public class ShopWorkflowSeeder {

    public static final String CLICK_COLLECT = "click-collect";
    public static final String STYLE_VISIT = "style-visit";

    private final WorkflowService workflowService;

    public ShopWorkflowSeeder(WorkflowService workflowService) {
        this.workflowService = workflowService;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Order(10)
    public void seed() {
        workflowService.defineWorkflow(WorkflowDto.builder()
                .code(CLICK_COLLECT).label("Click & Collect").staffRole("Counter").isDefault(true)
                .stages(List.of(
                        stage("PLACED", "Order received", b -> b.initial(true).cancellable(true)
                                .refundPolicy(RefundPolicy.FULL).refundPercent(100).targetMinutes(30)),
                        stage("PACKING", "Picking your sizes", b -> b.onPaidEntry(true).cancellable(true)
                                .refundPolicy(RefundPolicy.FULL).refundPercent(100).targetMinutes(120)
                                .bindings(bindings(
                                        binding(EmailConnector.ID, EmailConnector.EMAIL_CUSTOMER),
                                        binding(EmailConnector.ID, EmailConnector.EMAIL_STORE),
                                        binding(LoyaltyEarnConnector.ID, LoyaltyEarnConnector.LOYALTY_EARN)))),
                        stage("READY", "Ready at the counter", b -> b.cancellable(true)
                                .refundPolicy(RefundPolicy.FULL).refundPercent(100).targetMinutes(2880)
                                .bindings(bindings(
                                        binding(PrakashNotifyConnector.ID, PrakashNotifyConnector.PICKUP_READY)))),
                        stage("COLLECTED", "Collected, enjoy!", b -> b.terminal(true).cancellable(false)
                                .refundPolicy(RefundPolicy.NONE)
                                .bindings(bindings(binding(EmailConnector.ID, EmailConnector.EMAIL_CUSTOMER)))),
                        stage("CANCELLED", "Cancelled", b -> b.terminal(true).cancellable(false)
                                .refundPolicy(RefundPolicy.NONE)
                                .bindings(bindings(
                                        binding(EmailConnector.ID, EmailConnector.EMAIL_CUSTOMER),
                                        binding(EmailConnector.ID, EmailConnector.EMAIL_STORE),
                                        binding(DemoRefundConnector.ID, DemoRefundConnector.REFUND_ISSUE),
                                        binding(LoyaltyReversalConnector.ID, LoyaltyReversalConnector.LOYALTY_REVERSE))))))
                .build());

        workflowService.defineWorkflow(WorkflowDto.builder()
                .code(STYLE_VISIT).label("Personal shopping visit").staffRole("Stylist").isDefault(false)
                .stages(List.of(
                        stage("REQUESTED", "Request sent", b -> b.initial(true).cancellable(true)
                                .refundPolicy(RefundPolicy.FULL).refundPercent(100).targetMinutes(15)),
                        stage("BOOKED", "Booked, we'll WhatsApp you", b -> b.onPaidEntry(true).cancellable(true)
                                .refundPolicy(RefundPolicy.FULL).refundPercent(100).targetMinutes(120)
                                .bindings(bindings(
                                        binding(PrakashNotifyConnector.ID, PrakashNotifyConnector.VISIT_BOOKED),
                                        binding(EmailConnector.ID, EmailConnector.EMAIL_STORE),
                                        binding(LoyaltyEarnConnector.ID, LoyaltyEarnConnector.LOYALTY_EARN)))),
                        stage("CONFIRMED", "Confirmed by our team", b -> b.cancellable(true)
                                .refundPolicy(RefundPolicy.FULL).refundPercent(100).targetMinutes(4320)
                                .bindings(bindings(binding(EmailConnector.ID, EmailConnector.EMAIL_CUSTOMER)))),
                        stage("VISITED", "Visit done", b -> b.terminal(true).cancellable(false)
                                .refundPolicy(RefundPolicy.NONE)
                                .bindings(bindings(binding(EmailConnector.ID, EmailConnector.EMAIL_CUSTOMER)))),
                        stage("CANCELLED", "Cancelled", b -> b.terminal(true).cancellable(false)
                                .refundPolicy(RefundPolicy.NONE)
                                .bindings(bindings(
                                        binding(EmailConnector.ID, EmailConnector.EMAIL_CUSTOMER),
                                        binding(EmailConnector.ID, EmailConnector.EMAIL_STORE),
                                        binding(LoyaltyReversalConnector.ID, LoyaltyReversalConnector.LOYALTY_REVERSE))))))
                .build());
    }

    private static WorkflowDto.StageDto stage(String code, String label,
                                              UnaryOperator<WorkflowDto.StageDto.StageDtoBuilder> customise) {
        WorkflowDto.StageDto.StageDtoBuilder b = WorkflowDto.StageDto.builder().code(code).label(label)
                .bindings(new ArrayList<>());
        return customise.apply(b).build();
    }

    private static List<WorkflowDto.BindingDto> bindings(WorkflowDto.BindingDto... items) {
        List<WorkflowDto.BindingDto> out = new ArrayList<>();
        for (int i = 0; i < items.length; i++) {
            WorkflowDto.BindingDto b = items[i];
            b.setOrdinal(i);
            out.add(b);
        }
        return out;
    }

    private static WorkflowDto.BindingDto binding(String connectorId, String actionCode) {
        return WorkflowDto.BindingDto.builder().connectorId(connectorId).actionCode(actionCode).enabled(true).build();
    }
}
