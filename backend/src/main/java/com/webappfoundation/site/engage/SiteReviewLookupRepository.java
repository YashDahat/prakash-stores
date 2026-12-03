package com.webappfoundation.site.engage;

import com.webappfoundation.model.ProductReview;
import org.springframework.data.jpa.repository.JpaRepository;

/** Read-only lookup over the foundation's product reviews (for the Get-started checklist). */
public interface SiteReviewLookupRepository extends JpaRepository<ProductReview, Long> {

    boolean existsByUserId(Integer userId);
}
