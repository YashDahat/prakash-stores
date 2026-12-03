package com.webappfoundation.site.shop;

import com.webappfoundation.security.CurrentUser;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in owner's pickup plan for one Click &amp; Collect order. */
@RestController
@RequestMapping("/api/v1/pickup-plans")
public class PickupPlanController {

    private final PickupPlanService service;

    public PickupPlanController(PickupPlanService service) {
        this.service = service;
    }

    /** 200 with the plan, or 200 with a JSON {@code null} body when the owner hasn't saved one yet. */
    @GetMapping("/{orderId}")
    public ResponseEntity<Object> get(@CurrentUser Integer userId, @PathVariable Long orderId) {
        ShopDtos.PickupPlanDto plan = service.get(userId, orderId);
        if (plan == null) {
            return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).body("null");
        }
        return ResponseEntity.ok(plan);
    }

    @PutMapping("/{orderId}")
    public ShopDtos.PickupPlanDto save(@CurrentUser Integer userId, @PathVariable Long orderId,
                                       @RequestBody ShopDtos.PickupPlanRequest request) {
        return service.save(userId, orderId, request);
    }
}
