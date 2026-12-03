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

import java.time.LocalTime;

/** A Click &amp; Collect pickup time window (e.g. "11 am – 1 pm") offered on the listed weekdays. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "site_pickup_window")
public class PickupWindow {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String label;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    /** ISO weekdays CSV, 1 = Monday … 7 = Sunday. */
    @Column(nullable = false)
    private String weekdays;

    @Column(nullable = false)
    private boolean active;

    private Integer sortOrder;
}
