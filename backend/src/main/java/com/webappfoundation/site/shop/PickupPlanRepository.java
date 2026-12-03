package com.webappfoundation.site.shop;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface PickupPlanRepository extends JpaRepository<PickupPlan, Long> {

    Optional<PickupPlan> findByOrderId(Long orderId);

    List<PickupPlan> findByPickupDateOrderByWindowLabelAsc(LocalDate pickupDate);

    List<PickupPlan> findByPickupDateGreaterThanEqualOrderByPickupDateAsc(LocalDate from);
}
