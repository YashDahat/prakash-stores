package com.webappfoundation.site.engage;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SuggestionRepository extends JpaRepository<Suggestion, Long> {

    List<Suggestion> findByUserIdOrderByCreatedAtDesc(Integer userId);

    List<Suggestion> findByShowPublicTrueOrderByUpdatedAtDesc();

    List<Suggestion> findAllByOrderByCreatedAtDesc();

    long countByUserId(Integer userId);
}
