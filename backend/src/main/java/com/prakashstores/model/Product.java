package com.prakashstores.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import com.prakashstores.model.Brand;
import com.prakashstores.model.ProductCategory;

@Entity
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String description;
    private BigDecimal price;
    private String imageUrl;
    // Aggregate/total stock. For sized products this is kept as the SUM of sizeStock so all existing
    // listing/filter/sort/out-of-stock(stock<=0) logic keeps working unchanged.
    private Integer stock;

    // Per-size stock: size label -> units. Empty ⇒ unsized product (single `stock`). The available size
    // labels come from the product's category (ProductCategory.sizes).
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_size_stock", joinColumns = @JoinColumn(name = "product_id"))
    @MapKeyColumn(name = "size")
    @Column(name = "stock")
    private Map<String, Integer> sizeStock = new HashMap<>();

    // Additional gallery images (multi-angle views), ordered. `imageUrl` stays the primary/thumbnail
    // shown in listings/cart; these are the extra angles shown on the product detail gallery.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
    @OrderColumn(name = "image_order")
    @Column(name = "image_url", length = 1024)
    private List<String> images = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "brand_id")
    private Brand brand;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_category_id")
    private ProductCategory productCategory;

    public Product() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public Map<String, Integer> getSizeStock() {
        return sizeStock;
    }

    public void setSizeStock(Map<String, Integer> sizeStock) {
        this.sizeStock = (sizeStock == null) ? new HashMap<>() : sizeStock;
    }

    public List<String> getImages() {
        return images;
    }

    public void setImages(List<String> images) {
        this.images = (images == null) ? new ArrayList<>() : images;
    }

    public Brand getBrand() {
        return brand;
    }

    public void setBrand(Brand brand) {
        this.brand = brand;
    }

    public ProductCategory getProductCategory() {
        return productCategory;
    }

    public void setProductCategory(ProductCategory productCategory) {
        this.productCategory = productCategory;
    }
}