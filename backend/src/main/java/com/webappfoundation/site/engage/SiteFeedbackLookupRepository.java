package com.webappfoundation.site.engage;

import com.webappfoundation.model.OrderFeedback;
import org.springframework.data.jpa.repository.JpaRepository;

/** Read-only lookup over the foundation's order feedback (for the Get-started checklist). */
public interface SiteFeedbackLookupRepository extends JpaRepository<OrderFeedback, Long> {

    boolean existsByUserId(Integer userId);
}
