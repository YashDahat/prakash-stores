package com.prakashstores.repository;

import com.prakashstores.model.SupportCase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupportCaseRepository extends JpaRepository<SupportCase, Long> {
    List<SupportCase> findByUserIdOrderByCreatedAtDesc(Integer userId);
    List<SupportCase> findAllByOrderByCreatedAtDesc();
}
