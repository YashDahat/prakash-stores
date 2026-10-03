package com.prakashstores.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * A customer support case: the customer submits a subject + message; an admin sets a status and writes a
 * single response the customer can see. Links to the customer by {@code Integer userId} (same convention
 * as Order — no FK to the fenced User).
 */
@Entity
@Table(name = "support_case")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupportCase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer userId;

    private String subject;

    @Column(length = 2000)
    private String message;

    @Enumerated(EnumType.STRING)
    private SupportStatus status;

    @Column(length = 2000)
    private String response;

    private Instant createdAt;

    private Instant updatedAt;
}
