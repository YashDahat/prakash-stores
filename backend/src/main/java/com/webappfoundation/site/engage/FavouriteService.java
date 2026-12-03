package com.webappfoundation.site.engage;

import com.webappfoundation.model.LoyaltyEventType;
import com.webappfoundation.model.Product;
import com.webappfoundation.repository.ProductRepository;
import com.webappfoundation.service.LoyaltyEventService;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Customer favourites (the foundation ships no wishlist store; this is the site's own, keyed by productId). */
@Service
public class FavouriteService {

    public static final int MAX_FAVOURITES = 200;

    private final SiteFavouriteRepository repository;
    private final ProductRepository productRepository;
    private final LoyaltyEventService loyaltyEventService;

    public FavouriteService(SiteFavouriteRepository repository, ProductRepository productRepository,
                            LoyaltyEventService loyaltyEventService) {
        this.repository = repository;
        this.productRepository = productRepository;
        this.loyaltyEventService = loyaltyEventService;
    }

    public List<EngageDtos.FavouriteDto> list(Integer userId) {
        SiteGuards.requireUser(userId);
        List<SiteFavourite> favs = repository.findByUserIdOrderByCreatedAtDesc(userId);
        Map<Long, Product> products = productRepository.findByIdIn(favs.stream().map(SiteFavourite::getProductId).toList())
                .stream().collect(Collectors.toMap(Product::getId, Function.identity()));
        List<EngageDtos.FavouriteDto> out = new ArrayList<>();
        for (SiteFavourite f : favs) {
            Product p = products.get(f.getProductId());
            if (p == null) {
                continue;
            }
            out.add(new EngageDtos.FavouriteDto(p.getId(), p.getSlug(), p.getName(), p.getPrice(), p.getImageUrl(),
                    p.getCategory(), p.isActive(), f.getCreatedAt()));
        }
        return out;
    }

    public List<Long> ids(Integer userId) {
        SiteGuards.requireUser(userId);
        return repository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(SiteFavourite::getProductId).toList();
    }

    @Transactional
    public List<Long> add(Integer userId, Long productId) {
        SiteGuards.requireUser(userId);
        Product p = productRepository.findById(productId).orElseThrow(() -> SiteGuards.notFound("Product not found"));
        if (repository.findByUserIdAndProductId(userId, productId).isEmpty()) {
            if (repository.countByUserId(userId) >= MAX_FAVOURITES) {
                throw SiteGuards.conflict("You can keep up to " + MAX_FAVOURITES + " favourites");
            }
            repository.save(SiteFavourite.builder().userId(userId).productId(p.getId()).createdAt(Instant.now()).build());
            // Behavioural beacon: the loyalty engine only records it when the customer gave tracking consent.
            loyaltyEventService.recordActivity(userId, LoyaltyEventType.WISHLIST, "PRODUCT", p.getId());
        }
        return ids(userId);
    }

    @Transactional
    public List<Long> remove(Integer userId, Long productId) {
        SiteGuards.requireUser(userId);
        repository.findByUserIdAndProductId(userId, productId).ifPresent(repository::delete);
        return ids(userId);
    }
}
