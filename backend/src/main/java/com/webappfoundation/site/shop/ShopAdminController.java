package com.webappfoundation.site.shop;

import com.webappfoundation.dto.BulkUploadResult;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

/** Admin (ADMIN/SUPER_ADMIN via SecurityConfig /api/v1/admin/**): shop facets, size charts, pickup windows/plans, stock count. */
@RestController
@RequestMapping("/api/v1/admin")
public class ShopAdminController {

    private final ShopFacetAdminService facetService;
    private final SizeChartService sizeChartService;
    private final PickupWindowService pickupWindowService;
    private final PickupPlanService pickupPlanService;
    private final StockCountService stockCountService;

    public ShopAdminController(ShopFacetAdminService facetService, SizeChartService sizeChartService,
                               PickupWindowService pickupWindowService, PickupPlanService pickupPlanService,
                               StockCountService stockCountService) {
        this.facetService = facetService;
        this.sizeChartService = sizeChartService;
        this.pickupWindowService = pickupWindowService;
        this.pickupPlanService = pickupPlanService;
        this.stockCountService = stockCountService;
    }

    // ── Shop facets ──

    @GetMapping("/shop-facets")
    public List<ShopDtos.FacetDto> facets() {
        return facetService.list();
    }

    @PostMapping("/shop-facets")
    public ShopDtos.FacetDto upsertFacet(@RequestBody ShopDtos.FacetUpsertRequest request) {
        return facetService.upsert(request);
    }

    @PutMapping("/shop-facets/{id}")
    public ShopDtos.FacetDto updateFacet(@PathVariable Long id, @RequestBody ShopDtos.FacetUpsertRequest request) {
        return facetService.update(id, request);
    }

    @DeleteMapping("/shop-facets/{id}")
    public ResponseEntity<Void> deleteFacet(@PathVariable Long id) {
        facetService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/shop-facets/bulk-upload")
    public BulkUploadResult bulkFacets(@RequestPart("file") MultipartFile file) {
        return facetService.bulkImport(file);
    }

    // ── Size charts ──

    @GetMapping("/size-charts")
    public List<ShopDtos.SizeChartDto> sizeCharts() {
        return sizeChartService.list();
    }

    @PostMapping("/size-charts")
    public ShopDtos.SizeChartDto createSizeChart(@RequestBody ShopDtos.SizeChartUpsertRequest request) {
        return sizeChartService.create(request);
    }

    @PutMapping("/size-charts/{id}")
    public ShopDtos.SizeChartDto updateSizeChart(@PathVariable Long id, @RequestBody ShopDtos.SizeChartUpsertRequest request) {
        return sizeChartService.update(id, request);
    }

    @DeleteMapping("/size-charts/{id}")
    public ResponseEntity<Void> deleteSizeChart(@PathVariable Long id) {
        sizeChartService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/size-charts/bulk-upload")
    public BulkUploadResult bulkSizeCharts(@RequestPart("file") MultipartFile file) {
        return sizeChartService.bulkImport(file);
    }

    // ── Pickup windows ──

    @GetMapping("/pickup-windows")
    public List<ShopDtos.PickupWindowDto> pickupWindows() {
        return pickupWindowService.list();
    }

    @PostMapping("/pickup-windows")
    public ShopDtos.PickupWindowDto createPickupWindow(@RequestBody ShopDtos.PickupWindowUpsertRequest request) {
        return pickupWindowService.create(request);
    }

    @PutMapping("/pickup-windows/{id}")
    public ShopDtos.PickupWindowDto updatePickupWindow(@PathVariable Long id,
                                                       @RequestBody ShopDtos.PickupWindowUpsertRequest request) {
        return pickupWindowService.update(id, request);
    }

    @DeleteMapping("/pickup-windows/{id}")
    public ResponseEntity<Void> deletePickupWindow(@PathVariable Long id) {
        pickupWindowService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/pickup-windows/bulk-upload")
    public BulkUploadResult bulkPickupWindows(@RequestPart("file") MultipartFile file) {
        return pickupWindowService.bulkImport(file);
    }

    // ── Pickup plans (read-only) ──

    @GetMapping("/pickup-plans")
    public List<ShopDtos.AdminPickupPlanDto> pickupPlans(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return pickupPlanService.adminList(date);
    }

    // ── Stock count import ──

    @PostMapping("/stock-count")
    public BulkUploadResult stockCount(@RequestPart("file") MultipartFile file) {
        return stockCountService.importCounts(file);
    }
}
