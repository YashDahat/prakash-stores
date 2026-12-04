package com.webappfoundation.site.shop;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SizeChartRepository extends JpaRepository<SizeChart, Long> {

    Optional<SizeChart> findByCode(String code);

    boolean existsByCode(String code);

    List<SizeChart> findAllByOrderByCodeAsc();
}
