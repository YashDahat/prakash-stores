package com.webappfoundation.site.visit;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface VisitRequestRepository extends JpaRepository<VisitRequest, Long> {

    Optional<VisitRequest> findByOrderId(Long orderId);

    List<VisitRequest> findByUserIdOrderByVisitDateDescSlotStartDesc(Integer userId);

    List<VisitRequest> findByVisitDateBetweenOrderByVisitDateAscSlotStartAsc(LocalDate from, LocalDate to);

    long countByUserId(Integer userId);

    /** Live (not cancelled) bookings in one slot on one date at one branch. */
    @Query("select count(v) from VisitRequest v, Order o where o.id = v.orderId and v.visitDate = :visitDate "
            + "and v.slotId = :slotId and v.branchSlug = :branchSlug and o.currentStageCode <> 'CANCELLED'")
    long countLive(@Param("visitDate") LocalDate visitDate, @Param("slotId") Long slotId,
                   @Param("branchSlug") String branchSlug);

    /** Rows of [visitDate, slotId, count] of live bookings at a branch in a date range. */
    @Query("select v.visitDate, v.slotId, count(v) from VisitRequest v, Order o where o.id = v.orderId "
            + "and v.visitDate between :fromDate and :toDate and v.branchSlug = :branchSlug "
            + "and o.currentStageCode <> 'CANCELLED' group by v.visitDate, v.slotId")
    List<Object[]> liveCounts(@Param("fromDate") LocalDate fromDate, @Param("toDate") LocalDate toDate,
                              @Param("branchSlug") String branchSlug);
}
