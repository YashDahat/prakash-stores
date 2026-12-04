package com.webappfoundation.site.engage;

import com.webappfoundation.site.shop.Audience;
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

/** One family member's sizes on the customer's Family Size Card (max 8 per user). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "site_family_size")
public class FamilySizeProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Integer userId;

    @Column(name = "member_name", nullable = false)
    private String name;

    private String relation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Audience audience;

    private String topSize;
    private String bottomSize;
    private String ageBand;

    @Column(length = 400)
    private String notes;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;
}
