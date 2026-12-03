package com.webappfoundation.site.shop;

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

/** Shop-only attributes of a foundation Product (audience, colour, fabric, …), keyed 1:1 by productId. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "site_product_facet")
public class ProductFacet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_id", nullable = false, unique = true)
    private Long productId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Audience audience;

    private String brand;
    private String colour;
    private String colourHex;
    private String fabric;
    private String occasion;
    private String sizeChartCode;

    @Column(name = "new_arrival", nullable = false)
    private boolean newArrival;

    @Column(nullable = false)
    private boolean festive;

    private Integer sortWeight;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;
}
