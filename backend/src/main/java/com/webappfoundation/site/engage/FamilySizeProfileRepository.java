package com.webappfoundation.site.engage;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FamilySizeProfileRepository extends JpaRepository<FamilySizeProfile, Long> {

    List<FamilySizeProfile> findByUserIdOrderByCreatedAtAsc(Integer userId);

    long countByUserId(Integer userId);
}
