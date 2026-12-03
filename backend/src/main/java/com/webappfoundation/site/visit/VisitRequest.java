package com.webappfoundation.site.visit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
import java.time.LocalTime;

/** The details of a personal shopping visit, keyed 1:1 by the ₹0 style-visit order it rides on. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "site_visit_request")
public class VisitRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false, unique = true)
    private Long orderId;

    @Column(nullable = false)
    private Integer userId;

    /** aundh-road | khadki. */
    @Column(nullable = false)
    private String branchSlug;

    @Column(name = "visit_date", nullable = false)
    private LocalDate visitDate;

    @Column(nullable = false)
    private Long slotId;

    @Column(name = "slot_start", nullable = false)
    private LocalTime slotStart;

    @Enumerated(EnumType.STRING)
    @Column(name = "visit_mode", nullable = false)
    private VisitMode mode;

    /** CSV of Men, Women, Kids, Whole family. */
    @Column(nullable = false)
    private String shoppingFor;

    private String occasion;
    private String budgetBand;

    @Column(nullable = false)
    private Integer peopleCount;

    @Column(length = 400)
    private String sizesNote;

    @Column(length = 400)
    private String notes;

    @Column(nullable = false)
    private String whatsappPhone;

    @Column(nullable = false)
    private boolean contactConsent;

    @Column(nullable = false)
    private Instant createdAt;
}
