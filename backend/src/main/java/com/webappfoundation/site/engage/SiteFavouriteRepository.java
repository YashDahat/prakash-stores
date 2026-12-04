package com.webappfoundation.site.engage;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SiteFavouriteRepository extends JpaRepository<SiteFavourite, Long> {

    List<SiteFavourite> findByUserIdOrderByCreatedAtDesc(Integer userId);

    Optional<SiteFavourite> findByUserIdAndProductId(Integer userId, Long productId);

    long countByUserId(Integer userId);
}
