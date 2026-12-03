package com.webappfoundation.site.engage;

import com.webappfoundation.security.CurrentUser;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Signed-in customer's favourites. */
@RestController
@RequestMapping("/api/v1/me/favourites")
public class FavouriteController {

    private final FavouriteService service;

    public FavouriteController(FavouriteService service) {
        this.service = service;
    }

    @GetMapping
    public List<EngageDtos.FavouriteDto> list(@CurrentUser Integer userId) {
        return service.list(userId);
    }

    @GetMapping("/ids")
    public List<Long> ids(@CurrentUser Integer userId) {
        return service.ids(userId);
    }

    @PostMapping("/{productId}")
    public List<Long> add(@CurrentUser Integer userId, @PathVariable Long productId) {
        return service.add(userId, productId);
    }

    @DeleteMapping("/{productId}")
    public List<Long> remove(@CurrentUser Integer userId, @PathVariable Long productId) {
        return service.remove(userId, productId);
    }
}
