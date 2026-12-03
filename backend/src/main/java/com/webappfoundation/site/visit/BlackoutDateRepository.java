package com.webappfoundation.site.visit;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BlackoutDateRepository extends JpaRepository<BlackoutDate, Long> {

    Optional<BlackoutDate> findByBlackoutDate(LocalDate blackoutDate);

    boolean existsByBlackoutDate(LocalDate blackoutDate);

    List<BlackoutDate> findAllByOrderByBlackoutDateAsc();

    List<BlackoutDate> findByBlackoutDateBetween(LocalDate from, LocalDate to);
}
