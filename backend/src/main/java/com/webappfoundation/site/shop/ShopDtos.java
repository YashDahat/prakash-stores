package com.webappfoundation.site.shop;

import com.webappfoundation.dto.ProductDto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

/** Request/response shapes for the shop, size guide and Click &amp; Collect pickup features. */
public final class ShopDtos {

    private ShopDtos() {
    }

    public record FacetDto(Long id, Long productId, String productSlug, String productName, Audience audience,
                           String brand, String colour, String colourHex, String fabric, String occasion,
                           String sizeChartCode, boolean newArrival, boolean festive, Integer sortWeight) {
    }

    public record FacetUpsertRequest(Long productId, String productSlug, String audience, String brand, String colour,
                                     String colourHex, String fabric, String occasion, String sizeChartCode,
                                     Boolean newArrival, Boolean festive, Integer sortWeight) {
    }

    public record ShopProductDto(ProductDto product, FacetDto facet) {
    }

    public record ShopProductDetailDto(ProductDto product, FacetDto facet, SizeChartDto sizeChart) {
    }

    public record ColourOption(String name, String hex) {
    }

    public record ShopFacetsDto(List<String> audiences, List<String> sizes, List<ColourOption> colours,
                                List<String> brands, BigDecimal priceMin, BigDecimal priceMax) {
    }

    public record SizeChartDto(Long id, String code, String title, Audience audience, ChartUnit unit,
                               List<Map<String, String>> rows, String howToMeasure) {
    }

    public record SizeChartUpsertRequest(String code, String title, String audience, String unit,
                                         List<Map<String, String>> rows, String howToMeasure) {
    }

    public record PickupWindowDto(Long id, String label, LocalTime startTime, LocalTime endTime,
                                  List<Integer> weekdays, boolean active, Integer sortOrder) {
    }

    public record PickupWindowUpsertRequest(String label, String startTime, String endTime, List<Integer> weekdays,
                                            Boolean active, Integer sortOrder) {
    }

    public record PickupWindowOptionDto(Long id, String label, LocalTime startTime, LocalTime endTime,
                                        boolean available) {
    }

    public record PickupPlanRequest(LocalDate pickupDate, Long windowId, String branchSlug, String collectorName,
                                    String collectorPhone, String note) {
    }

    public record PickupPlanDto(Long id, Long orderId, LocalDate pickupDate, Long windowId, String windowLabel,
                                String branchSlug, String branchName, String collectorName, String collectorPhone,
                                String note, boolean editable, Instant createdAt, Instant updatedAt) {
    }

    public record AdminPickupPlanDto(PickupPlanDto plan, String orderNumber, String currentStageCode,
                                     String paymentState, String paymentMode) {
    }
}
