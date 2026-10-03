package com.prakashstores.dto;

import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.time.LocalDateTime;
import lombok.Data;
import lombok.Builder;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductDto {
    private Long id;
    private String name;
    private String description;
    private java.math.BigDecimal price;
    private String imageUrl;
    // Additional gallery images (multi-angle), ordered. Primary image stays in imageUrl.
    private List<String> images;
    // Aggregate/total stock (for sized products = sum of sizeStock, computed server-side).
    private Integer stock;
    // Per-size stock (size label -> units). Empty/null ⇒ unsized product.
    private Map<String, Integer> sizeStock;
    private Long brandId;
    private String brandName;
    private Long categoryId;
    private String categoryName;
}
