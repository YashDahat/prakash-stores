package com.webappfoundation.site.shop;

import com.webappfoundation.connector.demo.DemoDeliveryConnector;
import com.webappfoundation.dto.ConnectorUpdateRequest;
import com.webappfoundation.dto.UpsertProductRequest;
import com.webappfoundation.model.Branch;
import com.webappfoundation.model.BranchScope;
import com.webappfoundation.repository.BranchRepository;
import com.webappfoundation.repository.ConnectorConfigRepository;
import com.webappfoundation.repository.ProductRepository;
import com.webappfoundation.service.ConnectorAdminService;
import com.webappfoundation.service.ProductService;
import com.webappfoundation.site.engage.SiteSettingService;
import com.webappfoundation.site.visit.VisitSlot;
import com.webappfoundation.site.visit.VisitSlotMode;
import com.webappfoundation.site.visit.VisitSlotRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Idempotent demo data for Prakash Stores: both branches, size charts, placeholder-priced products (sizes as
 * stock-tracked variants), shop facets, pickup windows, visit slots, site settings, and switching off the demo
 * delivery connector (pickup-only shop) once via the sanctioned ConnectorAdminService. Each section is guarded
 * so a failure is logged and never blocks startup; everything is checked before insert.
 */
@Component
@Order(11)
public class ShopDemoSeeder {

    private static final Logger log = LoggerFactory.getLogger(ShopDemoSeeder.class);
    private static final String HOURS = "Mon–Sun 11:00 am – 9:00 pm";

    private final BranchRepository branchRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;
    private final ProductFacetRepository facetRepository;
    private final SizeChartRepository sizeChartRepository;
    private final SizeChartService sizeChartService;
    private final PickupWindowRepository pickupWindowRepository;
    private final VisitSlotRepository visitSlotRepository;
    private final SiteSettingService siteSettingService;
    private final ConnectorConfigRepository connectorConfigRepository;
    private final ConnectorAdminService connectorAdminService;

    public ShopDemoSeeder(BranchRepository branchRepository, ProductRepository productRepository,
                          ProductService productService, ProductFacetRepository facetRepository,
                          SizeChartRepository sizeChartRepository, SizeChartService sizeChartService,
                          PickupWindowRepository pickupWindowRepository, VisitSlotRepository visitSlotRepository,
                          SiteSettingService siteSettingService, ConnectorConfigRepository connectorConfigRepository,
                          ConnectorAdminService connectorAdminService) {
        this.branchRepository = branchRepository;
        this.productRepository = productRepository;
        this.productService = productService;
        this.facetRepository = facetRepository;
        this.sizeChartRepository = sizeChartRepository;
        this.sizeChartService = sizeChartService;
        this.pickupWindowRepository = pickupWindowRepository;
        this.visitSlotRepository = visitSlotRepository;
        this.siteSettingService = siteSettingService;
        this.connectorConfigRepository = connectorConfigRepository;
        this.connectorAdminService = connectorAdminService;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Order(11)
    public void seed() {
        guarded("branches", this::seedBranches);
        guarded("size charts", this::seedSizeCharts);
        guarded("products", this::seedProducts);
        guarded("pickup windows", this::seedPickupWindows);
        guarded("visit slots", this::seedVisitSlots);
        guarded("site settings", siteSettingService::ensureDefaults);
        guarded("delivery connector", this::disableDemoDelivery);
    }

    private void guarded(String what, Runnable step) {
        try {
            step.run();
        } catch (RuntimeException e) {
            log.warn("[prakash] seeding {} failed: {}", what, e.getMessage());
        }
    }

    // ── Branches ──

    private void seedBranches() {
        Instant now = Instant.now();
        if (!branchRepository.existsBySlug("aundh-road")) {
            branchRepository.save(Branch.builder()
                    .name("Prakash Stores, Aundh Road").slug("aundh-road").phone("+91 93710 25731")
                    .addressLine("Showroom No 1, 90 Madhukunj, Aundh Rd").city("Pune").state("Maharashtra")
                    .pincode("411020").latitude(18.5621959).longitude(73.8331163)
                    .googleMapsUrl("https://www.google.com/maps/place/?q=place_id:ChIJXYK9-O-_wjsRN8Gkw95vQ5g")
                    .openingHours(HOURS).active(true).createdAt(now).updatedAt(now).build());
        }
        if (!branchRepository.existsBySlug("khadki")) {
            branchRepository.save(Branch.builder()
                    .name("Prakash Stores, Khadki").slug("khadki").phone("+91 98505 01343")
                    .addressLine("43 Elphinston Rd, Khadki").city("Pune").state("Maharashtra").pincode("411003")
                    .latitude(null).longitude(null)
                    .googleMapsUrl("https://www.google.com/maps/search/?api=1&query=Prakash+Stores+43+Elphinston+Rd+Khadki+Pune+411003")
                    .openingHours(HOURS).active(true).createdAt(now).updatedAt(now).build());
        }
    }

    // ── Size charts (approximate standard Indian retail measurements, inches) ──

    private void seedSizeCharts() {
        chart("men-tops", "Men's shirts, kurtas & tops", "MEN",
                rows(new String[][]{{"S", "36-38", "30-32", "28", null}, {"M", "38-40", "32-34", "29", null},
                        {"L", "40-42", "34-36", "30", null}, {"XL", "42-44", "36-38", "31", null},
                        {"XXL", "44-46", "38-40", "32", null}}),
                "Chest: measure around the fullest part of your chest, under the arms. Length is from the shoulder to the hem. Sizes are approximate – try them on at the counter.");
        chart("men-bottoms", "Men's jeans & trousers", "MEN",
                rows(new String[][]{{"30", null, "30", "40", null}, {"32", null, "32", "40", null},
                        {"34", null, "34", "41", null}, {"36", null, "36", "41", null},
                        {"38", null, "38", "42", null}, {"40", null, "40", "42", null}}),
                "Waist: measure around where you usually wear your trousers. Length is the outer leg from waist to hem. Sizes are approximate.");
        chart("women-tops", "Women's kurtis, sets & nightwear", "WOMEN",
                rows(new String[][]{{"S", "34", "28", "44", null}, {"M", "36", "30", "44", null},
                        {"L", "38", "32", "45", null}, {"XL", "40", "34", "45", null},
                        {"XXL", "42", "36", "46", null}, {"3XL", "44", "38", "46", null}}),
                "Bust: measure around the fullest part. Waist: around the natural waistline. Length is kurti length from the shoulder. Sizes are approximate.");
        chart("kids", "Kids' clothing", "KIDS",
                rows(new String[][]{{"2–3 y", "21", "20", "16", "2-3 years"}, {"4–5 y", "23", "21", "18", "4-5 years"},
                        {"6–7 y", "25", "22", "20", "6-7 years"}, {"8–9 y", "27", "23", "22", "8-9 years"},
                        {"10–11 y", "29", "24", "24", "10-11 years"}, {"12–13 y", "31", "25", "26", "12-13 years"}}),
                "Go by age first, then check the chest. Children grow fast – if between sizes, pick the larger one.");
    }

    private void chart(String code, String title, String audience, List<Map<String, String>> rows, String how) {
        if (sizeChartRepository.existsByCode(code)) {
            return;
        }
        sizeChartService.create(new ShopDtos.SizeChartUpsertRequest(code, title, audience, "IN", rows, how));
    }

    private static List<Map<String, String>> rows(String[][] data) {
        List<Map<String, String>> out = new ArrayList<>();
        for (String[] r : data) {
            Map<String, String> m = new LinkedHashMap<>();
            m.put("size", r[0]);
            if (r[1] != null) m.put("chest", r[1]);
            if (r[2] != null) m.put("waist", r[2]);
            if (r[3] != null) m.put("length", r[3]);
            if (r[4] != null) m.put("age", r[4]);
            out.add(m);
        }
        return out;
    }

    // ── Products + facets ──

    private void seedProducts() {
        List<String> letter5 = List.of("S", "M", "L", "XL", "XXL");
        product("mens-cotton-formal-shirt", "Men's cotton formal shirt", "Men", 1199, "MSH", letter5,
                "A plain cotton formal shirt for office days.", Audience.MEN, "White", "#FFFFFF", "Cotton", "Office",
                "men-tops", false, false, 50);
        product("mens-stretch-denim-jeans", "Men's stretch denim jeans", "Men", 1499, "MJN",
                List.of("30", "32", "34", "36", "38", "40"),
                "Everyday denim jeans with a little stretch.", Audience.MEN, "Blue", "#1F3A5F", "Denim", "Everyday",
                "men-bottoms", false, false, 45);
        product("mens-cotton-kurta", "Men's cotton kurta", "Men", 999, "MKU", letter5,
                "A simple cotton kurta for festivals and family functions.", Audience.MEN, "Cream", "#F3E9D2",
                "Cotton", "Festival", "men-tops", false, true, 40);
        product("mens-thermal-set", "Men's thermal set", "Men", 699, "MTH", List.of("M", "L", "XL", "XXL"),
                "A warm thermal top and bottom set for winter mornings.", Audience.MEN, "Charcoal", "#36454F",
                "Thermal knit", "Winter layers", "men-tops", true, false, 35);
        product("womens-printed-cotton-kurti", "Women's printed cotton kurti", "Women", 799, "WKT",
                List.of("S", "M", "L", "XL", "XXL", "3XL"),
                "A printed cotton kurti for everyday wear.", Audience.WOMEN, "Indigo", "#3F51B5", "Cotton",
                "Everyday", "women-tops", true, false, 50);
        product("womens-kurta-palazzo-set", "Women's kurta and palazzo set", "Women", 1599, "WKP", letter5,
                "A matching kurta and palazzo set for festive days.", Audience.WOMEN, "Maroon", "#800000",
                "Cotton blend", "Festival", "women-tops", false, true, 45);
        product("womens-woollen-stole", "Women's woollen stole", "Women", 599, "WST", List.of("Free size"),
                "A soft woollen stole for cool evenings.", Audience.WOMEN, "Beige", "#D8C3A5", "Wool blend",
                "Winter layers", null, true, false, 30);
        product("womens-cotton-nightwear-set", "Women's cotton nightwear set", "Women", 699, "WNW",
                List.of("M", "L", "XL", "XXL"),
                "A comfortable cotton nightwear set.", Audience.WOMEN, "Pink", "#E8A0B4", "Cotton", "Everyday",
                "women-tops", false, false, 25);
        product("boys-festive-kurta-pyjama-set", "Boys' festive kurta-pyjama set", "Kids", 899, "BKP",
                List.of("2–3 y", "4–5 y", "6–7 y", "8–9 y", "10–11 y"),
                "A kurta-pyjama set for little ones on festival days.", Audience.KIDS, "Yellow", "#F2C14E",
                "Cotton blend", "Festival", "kids", false, true, 40);
        product("girls-cotton-frock", "Girls' cotton frock", "Kids", 649, "GFR",
                List.of("2–3 y", "4–5 y", "6–7 y", "8–9 y"),
                "A light cotton frock for play and parties.", Audience.KIDS, "Peach", "#FFCBA4", "Cotton",
                "Everyday", "kids", false, false, 35);
        product("kids-hooded-sweatshirt", "Kids' hooded sweatshirt", "Kids", 749, "KHS",
                List.of("4–5 y", "6–7 y", "8–9 y", "10–11 y", "12–13 y"),
                "A hooded sweatshirt to keep kids warm in winter.", Audience.KIDS, "Navy", "#1B2A49", "Fleece",
                "Winter layers", "kids", true, false, 40);

        if (!productRepository.existsBySlug("personal-shopping-visit")) {
            productService.create(UpsertProductRequest.builder()
                    .name("Personal shopping visit").slug("personal-shopping-visit")
                    .description("Tell us who you're shopping for and we'll pick out sizes and options before you arrive – in the showroom or on a WhatsApp video call.")
                    .price(BigDecimal.ZERO).category(ShopCatalogService.SERVICES_CATEGORY).active(true)
                    .workflowCode(ShopWorkflowSeeder.STYLE_VISIT).branchScope(BranchScope.GLOBAL)
                    .stockTracked(false).stockPerBranch(false)
                    .features(List.of("Free, about 45 minutes", "In the showroom or on WhatsApp video"))
                    .build());
        }
    }

    private void product(String slug, String name, String category, int price, String skuPrefix, List<String> sizes,
                         String description, Audience audience, String colour, String hex, String fabric,
                         String occasion, String chartCode, boolean newArrival, boolean festive, int weight) {
        Long productId;
        if (productRepository.existsBySlug(slug)) {
            productId = productRepository.findBySlug(slug).map(p -> p.getId()).orElse(null);
        } else {
            List<UpsertProductRequest.VariantInput> variants = new ArrayList<>();
            for (String size : sizes) {
                variants.add(UpsertProductRequest.VariantInput.builder()
                        .label(size).sku(skuPrefix + "-" + skuPart(size)).stockTracked(true).stock(4).build());
            }
            List<String> features = new ArrayList<>();
            features.add("Sizes: " + (sizes.size() == 1 ? sizes.get(0) : sizes.get(0) + " to " + sizes.get(sizes.size() - 1)));
            features.add("Reserve online, collect at our counter");
            features.add("Try it on before you pay at collection");
            productId = productService.create(UpsertProductRequest.builder()
                    .name(name).slug(slug).description(description).price(BigDecimal.valueOf(price))
                    .category(category).active(true).workflowCode(ShopWorkflowSeeder.CLICK_COLLECT)
                    .branchScope(BranchScope.GLOBAL).stockTracked(true).stockPerBranch(false)
                    .features(features).variants(variants)
                    .build()).getId();
        }
        if (productId == null || facetRepository.findByProductId(productId).isPresent()) {
            return;
        }
        Instant now = Instant.now();
        facetRepository.save(ProductFacet.builder()
                .productId(productId).audience(audience).brand(null).colour(colour).colourHex(hex).fabric(fabric)
                .occasion(occasion).sizeChartCode(chartCode).newArrival(newArrival).festive(festive)
                .sortWeight(weight).createdAt(now).updatedAt(now).build());
    }

    private static String skuPart(String size) {
        String s = size.toUpperCase().replace("–", "-").replace(" ", "");
        if (s.startsWith("FREE")) {
            return "FREE";
        }
        return s.replaceAll("[^A-Z0-9-]", "");
    }

    // ── Pickup windows ──

    private void seedPickupWindows() {
        if (pickupWindowRepository.count() > 0) {
            return;
        }
        window("11 am – 1 pm", 11, 13, 1);
        window("1 pm – 4 pm", 13, 16, 2);
        window("4 pm – 7 pm", 16, 19, 3);
        window("7 pm – 9 pm", 19, 21, 4);
    }

    private void window(String label, int from, int to, int order) {
        pickupWindowRepository.save(PickupWindow.builder().label(label).startTime(LocalTime.of(from, 0))
                .endTime(LocalTime.of(to, 0)).weekdays("1,2,3,4,5,6,7").active(true).sortOrder(order).build());
    }

    // ── Visit slots ──

    private void seedVisitSlots() {
        if (visitSlotRepository.count() > 0) {
            return;
        }
        List<LocalTime> times = List.of(LocalTime.of(11, 30), LocalTime.of(13, 0), LocalTime.of(15, 0),
                LocalTime.of(17, 0), LocalTime.of(19, 0));
        for (int day = 1; day <= 7; day++) {
            for (LocalTime t : times) {
                visitSlotRepository.save(VisitSlot.builder().weekday(day).startTime(t).durationMinutes(45)
                        .capacity(2).mode(VisitSlotMode.BOTH).active(true).build());
            }
        }
    }

    // ── Pickup-only shop: switch the demo delivery connector off once (admin can re-enable it) ──

    private void disableDemoDelivery() {
        if (connectorConfigRepository.findByConnectorId(DemoDeliveryConnector.ID).isPresent()) {
            return; // an admin (or an earlier boot) already decided
        }
        connectorAdminService.update(DemoDeliveryConnector.ID, ConnectorUpdateRequest.builder().enabled(false).build());
        log.info("[prakash] disabled {} (Click & Collect only)", DemoDeliveryConnector.ID);
    }
}
