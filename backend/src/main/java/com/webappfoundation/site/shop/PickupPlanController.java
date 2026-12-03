package com.webappfoundation.site.shop;

import com.webappfoundation.security.CurrentUser;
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

    @GetMapping("/{orderId}")
    public ShopDtos.PickupPlanDto get(@CurrentUser Integer userId, @PathVariable Long orderId) {
        return service.get(userId, orderId);
    }

    @PutMapping("/{orderId}")
    public ShopDtos.PickupPlanDto save(@CurrentUser Integer userId, @PathVariable Long orderId,
                                       @RequestBody ShopDtos.PickupPlanRequest request) {
        return service.save(userId, orderId, request);
    }
}
