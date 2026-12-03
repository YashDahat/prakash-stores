package com.webappfoundation.site.shop;

import com.webappfoundation.dto.BulkUploadResult;
import com.webappfoundation.model.Product;
import com.webappfoundation.repository.ProductRepository;
import com.webappfoundation.service.AuditActions;
import com.webappfoundation.service.AuditService;
import com.webappfoundation.service.SpreadsheetParser;
import com.webappfoundation.site.SiteAuditActions;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Admin management of shop facets (one row per product). All writes audited. */
@Service
public class ShopFacetAdminService {

    private final ProductFacetRepository facetRepository;
    private final ProductRepository productRepository;
    private final SizeChartRepository sizeChartRepository;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public ShopFacetAdminService(ProductFacetRepository facetRepository, ProductRepository productRepository,
                                 SizeChartRepository sizeChartRepository, SpreadsheetParser spreadsheetParser,
                                 AuditService auditService) {
        this.facetRepository = facetRepository;
        this.productRepository = productRepository;
        this.sizeChartRepository = sizeChartRepository;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    public List<ShopDtos.FacetDto> list() {
        Map<Long, Product> products = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        return facetRepository.findAll().stream()
                .map(f -> toDto(f, products.get(f.getProductId())))
                .toList();
    }

    /** Create or update the facet for the product given by productId or productSlug. */
    @Transactional
    public ShopDtos.FacetDto upsert(ShopDtos.FacetUpsertRequest req) {
        Product product = resolveProduct(req);
        ProductFacet f = facetRepository.findByProductId(product.getId()).orElse(null);
        Instant now = Instant.now();
        if (f == null) {
            f = ProductFacet.builder().productId(product.getId()).createdAt(now).build();
        }
        apply(f, req);
        f.setUpdatedAt(now);
        f = facetRepository.save(f);
        auditService.record(SiteAuditActions.SHOP_FACET_UPSERT, AuditActions.SUCCESS, "SHOP_FACET",
                String.valueOf(f.getId()), "product=" + product.getSlug());
        return toDto(f, product);
    }

    @Transactional
    public ShopDtos.FacetDto update(Long id, ShopDtos.FacetUpsertRequest req) {
        ProductFacet f = facetRepository.findById(id).orElseThrow(() -> SiteGuards.notFound("Facet not found"));
        Product product = productRepository.findById(f.getProductId())
                .orElseThrow(() -> SiteGuards.notFound("Product not found"));
        apply(f, req);
        f.setUpdatedAt(Instant.now());
        f = facetRepository.save(f);
        auditService.record(SiteAuditActions.SHOP_FACET_UPSERT, AuditActions.SUCCESS, "SHOP_FACET",
                String.valueOf(id), "product=" + product.getSlug());
        return toDto(f, product);
    }

    @Transactional
    public void delete(Long id) {
        ProductFacet f = facetRepository.findById(id).orElseThrow(() -> SiteGuards.notFound("Facet not found"));
        facetRepository.delete(f);
        auditService.record(SiteAuditActions.SHOP_FACET_DELETE, AuditActions.SUCCESS, "SHOP_FACET",
                String.valueOf(id), "productId=" + f.getProductId());
    }

    /** Columns: productslug,audience,brand,colour,colourhex,fabric,occasion,sizechartcode,isnew,festive,sortweight. */
    @Transactional
    public BulkUploadResult bulkImport(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            try {
                String isNew = row.getOrDefault("isnew", row.get("newarrival"));
                ShopDtos.FacetUpsertRequest req = new ShopDtos.FacetUpsertRequest(null, row.get("productslug"),
                        row.get("audience"), row.get("brand"), row.get("colour"), row.get("colourhex"),
                        row.get("fabric"), row.get("occasion"), row.get("sizechartcode"),
                        SiteGuards.truthy(isNew), SiteGuards.truthy(row.get("festive")),
                        SiteGuards.parseIntOrNull(row.get("sortweight")));
                Product product = resolveProduct(req);
                ProductFacet f = facetRepository.findByProductId(product.getId()).orElse(null);
                Instant now = Instant.now();
                if (f == null) {
                    f = ProductFacet.builder().productId(product.getId()).createdAt(now).build();
                }
                apply(f, req);
                f.setUpdatedAt(now);
                facetRepository.save(f);
                result.setCreated(result.getCreated() + 1);
            } catch (ResponseStatusException e) {
                result.addError(rowNum, e.getReason());
            }
        }
        auditService.record(SiteAuditActions.SHOP_FACET_IMPORT, AuditActions.SUCCESS, "SHOP_FACET", null,
                "upserted=" + result.getCreated() + " failed=" + result.getFailed());
        return result;
    }

    private Product resolveProduct(ShopDtos.FacetUpsertRequest req) {
        if (req.productId() != null) {
            return productRepository.findById(req.productId())
                    .orElseThrow(() -> SiteGuards.bad("Unknown product id " + req.productId()));
        }
        String slug = SiteGuards.text(req.productSlug(), 200, "productSlug", true);
        return productRepository.findBySlug(slug)
                .orElseThrow(() -> SiteGuards.bad("Unknown product slug: " + slug));
    }

    private void apply(ProductFacet f, ShopDtos.FacetUpsertRequest req) {
        f.setAudience(SiteGuards.enumValue(Audience.class, req.audience(), "audience", true));
        f.setBrand(SiteGuards.text(req.brand(), 60, "brand", false));
        f.setColour(SiteGuards.text(req.colour(), 40, "colour", false));
        String hex = SiteGuards.text(req.colourHex(), 7, "colourHex", false);
        if (hex != null && !hex.matches("#[0-9A-Fa-f]{6}")) {
            throw SiteGuards.bad("colourHex must look like #1A2B3C");
        }
        f.setColourHex(hex);
        f.setFabric(SiteGuards.text(req.fabric(), 60, "fabric", false));
        f.setOccasion(SiteGuards.text(req.occasion(), 60, "occasion", false));
        String chart = SiteGuards.text(req.sizeChartCode(), 40, "sizeChartCode", false);
        if (chart != null && !sizeChartRepository.existsByCode(chart)) {
            throw SiteGuards.bad("Unknown size chart code: " + chart);
        }
        f.setSizeChartCode(chart);
        f.setNewArrival(Boolean.TRUE.equals(req.newArrival()));
        f.setFestive(Boolean.TRUE.equals(req.festive()));
        Integer w = req.sortWeight();
        if (w != null && (w < -1000 || w > 1000)) {
            throw SiteGuards.bad("sortWeight must be between -1000 and 1000");
        }
        f.setSortWeight(w == null ? 0 : w);
    }

    private ShopDtos.FacetDto toDto(ProductFacet f, Product p) {
        return new ShopDtos.FacetDto(f.getId(), f.getProductId(), p == null ? null : p.getSlug(),
                p == null ? null : p.getName(), f.getAudience(), f.getBrand(), f.getColour(), f.getColourHex(),
                f.getFabric(), f.getOccasion(), f.getSizeChartCode(), f.isNewArrival(), f.isFestive(), f.getSortWeight());
    }
}
