package com.webappfoundation.site.shop;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Public shop reads: filtered catalogue, filter facets, product detail with size guide, pickup windows. */
@RestController
@RequestMapping("/api/v1")
public class ShopController {

    private final ShopCatalogService catalogService;
    private final SizeChartService sizeChartService;
    private final PickupWindowService pickupWindowService;

    public ShopController(ShopCatalogService catalogService, SizeChartService sizeChartService,
                          PickupWindowService pickupWindowService) {
        this.catalogService = catalogService;
        this.sizeChartService = sizeChartService;
        this.pickupWindowService = pickupWindowService;
    }

    @GetMapping("/shop/products")
    public List<ShopDtos.ShopProductDto> products(@RequestParam(required = false) String audience,
                                                  @RequestParam(required = false) String size,
                                                  @RequestParam(required = false) String colour,
                                                  @RequestParam(required = false) String brand,
                                                  @RequestParam(required = false) BigDecimal minPrice,
                                                  @RequestParam(required = false) BigDecimal maxPrice,
                                                  @RequestParam(required = false) String q,
                                                  @RequestParam(required = false) String sort,
                                                  @RequestParam(required = false) Boolean festive,
                                                  @RequestParam(required = false) Boolean newOnly,
                                                  @RequestParam(required = false) Long branchId) {
        return catalogService.list(audience, size, colour, brand, minPrice, maxPrice, q, sort, festive, newOnly, branchId);
    }

    @GetMapping("/shop/facets")
    public ShopDtos.ShopFacetsDto facets() {
        return catalogService.facets();
    }

    @GetMapping("/shop/products/{slug}")
    public ShopDtos.ShopProductDetailDto product(@PathVariable String slug) {
        return catalogService.detail(slug);
    }

    @GetMapping("/size-charts")
    public List<ShopDtos.SizeChartDto> sizeCharts() {
        return sizeChartService.list();
    }

    @GetMapping("/pickup-windows")
    public List<ShopDtos.PickupWindowOptionDto> pickupWindows(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return pickupWindowService.options(date);
    }
}
