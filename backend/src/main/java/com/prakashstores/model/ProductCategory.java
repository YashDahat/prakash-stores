package com.prakashstores.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "product_category")
public class ProductCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    // Standard sizes for this category (e.g. S/M/L/XL, or 6/7/8/9/10 for footwear). Ordered by the
    // admin. Empty ⇒ unsized category (products in it use single aggregate stock). EAGER so the category
    // endpoint (returns the entity directly) serializes sizes without a lazy-init error.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_category_sizes", joinColumns = @JoinColumn(name = "category_id"))
    @OrderColumn(name = "size_order")
    @Column(name = "size")
    private List<String> sizes = new ArrayList<>();
}
