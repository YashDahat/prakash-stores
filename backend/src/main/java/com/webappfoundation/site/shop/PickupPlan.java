package com.webappfoundation.site.shop;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;

/** When / where / who collects a Click &amp; Collect order. Keyed 1:1 by the foundation order id. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "site_pickup_plan")
public class PickupPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false, unique = true)
    private Long orderId;

    @Column(nullable = false)
    private Integer userId;

    @Column(name = "pickup_date", nullable = false)
    private LocalDate pickupDate;

    @Column(nullable = false)
    private Long windowId;

    /** Snapshot of the window label at save time. */
    private String windowLabel;

    /** aundh-road | khadki (a Branch slug). */
    @Column(nullable = false)
    private String branchSlug;

    private String collectorName;
    private String collectorPhone;

    @Column(length = 400)
    private String note;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;
}
