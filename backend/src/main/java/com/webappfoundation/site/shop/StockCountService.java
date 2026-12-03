package com.webappfoundation.site.shop;

import com.webappfoundation.dto.BulkUploadResult;
import com.webappfoundation.dto.UpsertProductRequest;
import com.webappfoundation.model.Product;
import com.webappfoundation.model.ProductVariant;
import com.webappfoundation.repository.ProductRepository;
import com.webappfoundation.service.AuditActions;
import com.webappfoundation.service.AuditService;
import com.webappfoundation.service.ProductService;
import com.webappfoundation.service.SpreadsheetParser;
import com.webappfoundation.site.SiteAuditActions;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Shelf stock-count import ({@code sku,stock}). {@code stock} is the number of units on the shelf that are free
 * to sell now (not counting pieces already set aside for orders). Because the foundation keeps sold and held
 * units inside {@code reserved}, the new tracked stock is {@code counted + reserved}. Every change goes through
 * the foundation {@link ProductService#update} (never a hand decrement). A variant-less product can be counted
 * by using its slug as the sku.
 */
@Service
public class StockCountService {

    private final ProductRepository productRepository;
    private final ProductService productService;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public StockCountService(ProductRepository productRepository, ProductService productService,
                             SpreadsheetParser spreadsheetParser, AuditService auditService) {
        this.productRepository = productRepository;
        this.productService = productService;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    @Transactional
    public BulkUploadResult importCounts(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        // sku (lower-case) -> [product, variant or null]
        Map<String, Product> productBySku = new HashMap<>();
        Map<String, ProductVariant> variantBySku = new HashMap<>();
        for (Product p : productRepository.findAll()) {
            for (ProductVariant v : p.getVariants()) {
                if (v.getSku() != null && !v.getSku().isBlank()) {
                    String key = v.getSku().trim().toLowerCase(Locale.ROOT);
                    productBySku.put(key, p);
                    variantBySku.put(key, v);
                }
            }
            if (p.getVariants().isEmpty() && p.getSlug() != null) {
                productBySku.putIfAbsent(p.getSlug().toLowerCase(Locale.ROOT), p);
            }
        }

        // productId -> (variantId or 0 for product-level) -> counted units
        Map<Long, Map<Long, Integer>> counts = new LinkedHashMap<>();
        Map<Long, Product> touched = new LinkedHashMap<>();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            String sku = SiteGuards.clean(row.get("sku"));
            String stockRaw = SiteGuards.clean(row.get("stock"));
            if (sku == null || stockRaw == null) {
                result.addError(rowNum, "sku and stock are required");
                continue;
            }
            int counted;
            try {
                counted = Integer.parseInt(stockRaw);
            } catch (NumberFormatException e) {
                result.addError(rowNum, "stock must be a whole number: " + stockRaw);
                continue;
            }
            if (counted < 0 || counted > 100000) {
                result.addError(rowNum, "stock must be between 0 and 100000");
                continue;
            }
            String key = sku.toLowerCase(Locale.ROOT);
            Product p = productBySku.get(key);
            if (p == null) {
                result.addError(rowNum, "unknown sku: " + sku);
                continue;
            }
            if (p.isStockPerBranch()) {
                result.addError(rowNum, "per-branch stock is managed on the product form, not by this import");
                continue;
            }
            ProductVariant v = variantBySku.get(key);
            counts.computeIfAbsent(p.getId(), k -> new HashMap<>()).put(v == null ? 0L : v.getId(), counted);
            touched.put(p.getId(), p);
            result.setCreated(result.getCreated() + 1);
        }

        for (Map.Entry<Long, Map<Long, Integer>> e : counts.entrySet()) {
            Product p = touched.get(e.getKey());
            productService.update(p.getId(), toRequest(p, e.getValue()));
        }
        auditService.record(SiteAuditActions.STOCK_COUNT_IMPORT, AuditActions.SUCCESS, "PRODUCT", null,
                "rows=" + result.getCreated() + " products=" + counts.size() + " failed=" + result.getFailed());
        return result;
    }

    private UpsertProductRequest toRequest(Product p, Map<Long, Integer> counted) {
        List<UpsertProductRequest.VariantInput> variants = new ArrayList<>();
        boolean anyTracked = p.isStockTracked();
        for (ProductVariant v : p.getVariants()) {
            Integer newCount = counted.get(v.getId());
            boolean tracked = v.isStockTracked() || newCount != null;
            Integer stock = v.getStock();
            if (newCount != null) {
                stock = newCount + (v.getReserved() == null ? 0 : v.getReserved());
            }
            anyTracked = anyTracked || tracked;
            variants.add(UpsertProductRequest.VariantInput.builder()
                    .id(v.getId()).label(v.getLabel()).sku(v.getSku()).price(v.getPrice())
                    .stockTracked(tracked).stock(tracked ? stock : null)
                    .build());
        }
        Integer productStock = p.getStock();
        Integer productCount = counted.get(0L);
        if (productCount != null) {
            productStock = productCount + (p.getReserved() == null ? 0 : p.getReserved());
            anyTracked = true;
        }
        return UpsertProductRequest.builder()
                .name(p.getName())
                .slug(p.getSlug())
                .description(p.getDescription())
                .price(p.getPrice())
                .category(p.getCategory())
                .active(p.isActive())
                .workflowCode(p.getWorkflowCode())
                .branchScope(p.getBranchScope())
                .availableBranchIds(p.getAvailableBranchIds() == null ? null : new LinkedHashSet<>(p.getAvailableBranchIds()))
                .stockTracked(anyTracked)
                .stockPerBranch(false)
                .stock(productStock)
                .imageUrl(p.getImageUrl())
                .images(p.getImages() == null ? null : new ArrayList<>(p.getImages()))
                .features(p.getFeatures() == null ? null : new ArrayList<>(p.getFeatures()))
                .variants(variants)
                .build();
    }
}
