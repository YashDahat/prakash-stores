package com.webappfoundation.site.shop;

import com.webappfoundation.dto.ProductDto;
import com.webappfoundation.dto.ProductVariantDto;
import com.webappfoundation.service.ProductService;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Public shop read model: foundation products (via ProductService) joined with their shop facets. */
@Service
public class ShopCatalogService {

    public static final String SERVICES_CATEGORY = "Services";
    private static final List<String> LETTER_SIZES = List.of("XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL");

    private final ProductService productService;
    private final ProductFacetRepository facetRepository;
    private final SizeChartService sizeChartService;

    public ShopCatalogService(ProductService productService, ProductFacetRepository facetRepository,
                              SizeChartService sizeChartService) {
        this.productService = productService;
        this.facetRepository = facetRepository;
        this.sizeChartService = sizeChartService;
    }

    public List<ShopDtos.ShopProductDto> list(String audience, String size, String colour, String brand,
                                              BigDecimal minPrice, BigDecimal maxPrice, String q, String sort,
                                              Boolean festive, Boolean newOnly, Long branchId) {
        Audience aud = SiteGuards.enumValue(Audience.class, audience, "audience", false);
        String sizeQ = SiteGuards.clean(size);
        String colourQ = SiteGuards.clean(colour);
        String brandQ = SiteGuards.clean(brand);
        String text = SiteGuards.clean(q) == null ? null : q.trim().toLowerCase(Locale.ROOT);

        List<ProductDto> products = shopProducts(branchId);
        Map<Long, ProductFacet> facets = facetMap(products);

        List<ShopDtos.ShopProductDto> out = new ArrayList<>();
        for (ProductDto p : products) {
            ProductFacet f = facets.get(p.getId());
            if (aud != null && (f == null || f.getAudience() != aud)) continue;
            if (colourQ != null && (f == null || f.getColour() == null || !f.getColour().equalsIgnoreCase(colourQ))) continue;
            if (brandQ != null && (f == null || f.getBrand() == null || !f.getBrand().equalsIgnoreCase(brandQ))) continue;
            if (Boolean.TRUE.equals(festive) && (f == null || !f.isFestive())) continue;
            if (Boolean.TRUE.equals(newOnly) && (f == null || !f.isNewArrival())) continue;
            if (minPrice != null && p.getPrice() != null && p.getPrice().compareTo(minPrice) < 0) continue;
            if (maxPrice != null && p.getPrice() != null && p.getPrice().compareTo(maxPrice) > 0) continue;
            if (sizeQ != null && !hasSizeInStock(p, sizeQ)) continue;
            if (text != null && !matchesText(p, f, text)) continue;
            out.add(new ShopDtos.ShopProductDto(p, toFacetDto(f, p)));
        }
        out.sort(comparator(sort));
        return out;
    }

    public ShopDtos.ShopFacetsDto facets() {
        List<ProductDto> products = shopProducts(null);
        Map<Long, ProductFacet> facets = facetMap(products);
        Set<Audience> audiences = new TreeSet<>();
        Set<String> sizes = new LinkedHashSet<>();
        Map<String, ShopDtos.ColourOption> colours = new LinkedHashMap<>();
        Set<String> brands = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        BigDecimal min = null;
        BigDecimal max = null;
        for (ProductDto p : products) {
            ProductFacet f = facets.get(p.getId());
            if (f != null) {
                audiences.add(f.getAudience());
                if (f.getColour() != null) {
                    colours.putIfAbsent(f.getColour().toLowerCase(Locale.ROOT),
                            new ShopDtos.ColourOption(f.getColour(), f.getColourHex()));
                }
                if (f.getBrand() != null) {
                    brands.add(f.getBrand());
                }
            }
            if (p.getVariants() != null) {
                p.getVariants().forEach(v -> sizes.add(v.getLabel()));
            }
            if (p.getPrice() != null) {
                min = min == null || p.getPrice().compareTo(min) < 0 ? p.getPrice() : min;
                max = max == null || p.getPrice().compareTo(max) > 0 ? p.getPrice() : max;
            }
        }
        List<String> sortedSizes = sizes.stream().sorted(SIZE_ORDER).toList();
        return new ShopDtos.ShopFacetsDto(audiences.stream().map(Enum::name).toList(), sortedSizes,
                new ArrayList<>(colours.values()), new ArrayList<>(brands), min, max);
    }

    public ShopDtos.ShopProductDetailDto detail(String slug) {
        ProductDto p = productService.getBySlug(slug);
        if (!p.isActive()) {
            throw SiteGuards.notFound("Product not found");
        }
        ProductFacet f = facetRepository.findByProductId(p.getId()).orElse(null);
        ShopDtos.SizeChartDto chart = f == null ? null : sizeChartService.byCode(f.getSizeChartCode()).orElse(null);
        return new ShopDtos.ShopProductDetailDto(p, toFacetDto(f, p), chart);
    }

    // ── helpers ──

    private List<ProductDto> shopProducts(Long branchId) {
        return productService.listActive(null, null, branchId).stream()
                .filter(p -> p.getCategory() == null || !SERVICES_CATEGORY.equalsIgnoreCase(p.getCategory()))
                .toList();
    }

    private Map<Long, ProductFacet> facetMap(List<ProductDto> products) {
        List<Long> ids = products.stream().map(ProductDto::getId).toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return facetRepository.findByProductIdIn(ids).stream()
                .collect(Collectors.toMap(ProductFacet::getProductId, Function.identity(), (a, b) -> a));
    }

    private boolean hasSizeInStock(ProductDto p, String size) {
        if (p.getVariants() == null) return false;
        for (ProductVariantDto v : p.getVariants()) {
            if (v.getLabel() != null && v.getLabel().equalsIgnoreCase(size)
                    && (v.getAvailable() == null || v.getAvailable() > 0)) {
                return true;
            }
        }
        return false;
    }

    private boolean matchesText(ProductDto p, ProductFacet f, String text) {
        List<String> hay = new ArrayList<>();
        hay.add(p.getName());
        hay.add(p.getDescription());
        hay.add(p.getCategory());
        if (f != null) {
            hay.add(f.getColour());
            hay.add(f.getFabric());
            hay.add(f.getOccasion());
            hay.add(f.getBrand());
        }
        return hay.stream().anyMatch(h -> h != null && h.toLowerCase(Locale.ROOT).contains(text));
    }

    private Comparator<ShopDtos.ShopProductDto> comparator(String sort) {
        Comparator<ShopDtos.ShopProductDto> byName = Comparator.comparing(d -> d.product().getName(), String.CASE_INSENSITIVE_ORDER);
        String s = sort == null ? "featured" : sort.trim().toLowerCase(Locale.ROOT);
        switch (s) {
            case "price-asc":
                return Comparator.comparing((ShopDtos.ShopProductDto d) -> d.product().getPrice()).thenComparing(byName);
            case "price-desc":
                return Comparator.comparing((ShopDtos.ShopProductDto d) -> d.product().getPrice()).reversed().thenComparing(byName);
            case "new":
                return Comparator.comparing((ShopDtos.ShopProductDto d) -> d.facet() != null && d.facet().newArrival()).reversed()
                        .thenComparing((ShopDtos.ShopProductDto d) -> d.product().getCreatedAt() == null ? Instant.EPOCH : d.product().getCreatedAt(),
                                Comparator.reverseOrder());
            case "name":
                return byName;
            default:
                return Comparator.comparing((ShopDtos.ShopProductDto d) -> d.facet() == null || d.facet().sortWeight() == null ? 0 : d.facet().sortWeight())
                        .reversed().thenComparing(byName);
        }
    }

    /** Letter sizes, then waist numbers, then free size, then kids' age bands, then anything else. */
    static final Comparator<String> SIZE_ORDER = Comparator
            .comparingInt((String s) -> sizeGroup(s))
            .thenComparingInt(ShopCatalogService::sizeRank)
            .thenComparing(Comparator.naturalOrder());

    private static int sizeGroup(String s) {
        String u = s.trim().toUpperCase(Locale.ROOT);
        if (LETTER_SIZES.contains(u)) return 0;
        if (u.matches("\\d+")) return 1;
        if (u.startsWith("FREE")) return 2;
        if (u.matches("^\\d+.*Y.*$")) return 3;
        return 4;
    }

    private static int sizeRank(String s) {
        String u = s.trim().toUpperCase(Locale.ROOT);
        int idx = LETTER_SIZES.indexOf(u);
        if (idx >= 0) return idx;
        String lead = u.replaceAll("^(\\d+).*$", "$1");
        if (lead.matches("\\d+")) {
            try {
                return Integer.parseInt(lead);
            } catch (NumberFormatException e) {
                return 0;
            }
        }
        return 0;
    }

    static ShopDtos.FacetDto toFacetDto(ProductFacet f, ProductDto p) {
        if (f == null) {
            return null;
        }
        return new ShopDtos.FacetDto(f.getId(), f.getProductId(), p == null ? null : p.getSlug(),
                p == null ? null : p.getName(), f.getAudience(), f.getBrand(), f.getColour(), f.getColourHex(),
                f.getFabric(), f.getOccasion(), f.getSizeChartCode(), f.isNewArrival(), f.isFestive(), f.getSortWeight());
    }
}
