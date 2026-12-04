package com.webappfoundation.site.visit;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface VisitSlotRepository extends JpaRepository<VisitSlot, Long> {

    List<VisitSlot> findAllByOrderByWeekdayAscStartTimeAsc();

    List<VisitSlot> findByActiveTrueOrderByWeekdayAscStartTimeAsc();

    Optional<VisitSlot> findFirstByWeekdayAndStartTime(Integer weekday, LocalTime startTime);

    /** Row lock used while booking so two people can't take the last place in a slot at once. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from VisitSlot s where s.id = :id")
    Optional<VisitSlot> lockById(@Param("id") Long id);
}
