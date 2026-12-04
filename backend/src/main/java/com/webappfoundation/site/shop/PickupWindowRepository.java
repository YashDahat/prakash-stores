package com.webappfoundation.site.shop;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PickupWindowRepository extends JpaRepository<PickupWindow, Long> {

    List<PickupWindow> findAllByOrderBySortOrderAscStartTimeAsc();

    List<PickupWindow> findByActiveTrueOrderBySortOrderAscStartTimeAsc();

    Optional<PickupWindow> findFirstByLabelIgnoreCase(String label);

    boolean existsByLabelIgnoreCase(String label);
}
