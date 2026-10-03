package com.prakashstores.service;

import com.prakashstores.dto.CreateSupportCaseRequest;
import com.prakashstores.dto.SupportCaseDto;
import com.prakashstores.dto.UpdateSupportCaseRequest;
import com.prakashstores.exception.ResourceNotFoundException;
import com.prakashstores.model.SupportCase;
import com.prakashstores.model.SupportStatus;
import com.prakashstores.model.User;
import com.prakashstores.repository.SupportCaseRepository;
import com.prakashstores.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class SupportCaseService {

    private final SupportCaseRepository repository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    public SupportCaseService(SupportCaseRepository repository, UserRepository userRepository, EmailService emailService) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    /** Customer opens a new case. */
    @Transactional
    public SupportCaseDto create(Integer userId, CreateSupportCaseRequest request) {
        if (request.getSubject() == null || request.getSubject().isBlank()) {
            throw new IllegalArgumentException("Subject is required.");
        }
        if (request.getMessage() == null || request.getMessage().isBlank()) {
            throw new IllegalArgumentException("Message is required.");
        }
        Instant now = Instant.now();
        SupportCase saved = repository.save(SupportCase.builder()
                .userId(userId)
                .subject(request.getSubject().trim())
                .message(request.getMessage().trim())
                .status(SupportStatus.OPEN)
                .createdAt(now)
                .updatedAt(now)
                .build());
        return toDto(saved);
    }

    /** The current customer's cases, newest first. */
    public List<SupportCaseDto> getMyCases(Integer userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toDto).toList();
    }

    /** All cases (admin), newest first. */
    public List<SupportCaseDto> getAll() {
        return repository.findAllByOrderByCreatedAtDesc().stream().map(this::toDto).toList();
    }

    /** Admin sets a status and/or writes the response; emails the customer about the update. */
    @Transactional
    public SupportCaseDto respond(Long id, UpdateSupportCaseRequest request) {
        SupportCase c = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Support case not found with id: " + id));
        if (request.getStatus() != null) {
            c.setStatus(request.getStatus());
        }
        if (request.getResponse() != null) {
            c.setResponse(request.getResponse());
        }
        c.setUpdatedAt(Instant.now());
        SupportCaseDto dto = toDto(repository.save(c));

        // Notify the customer of the update (EmailService never throws — a mail failure is logged, not fatal).
        if (dto.getCustomerEmail() != null && !dto.getCustomerEmail().isBlank()) {
            emailService.sendHtml(dto.getCustomerEmail(),
                    "Update on your support request: " + dto.getSubject(),
                    supportEmailHtml(dto));
        }
        return dto;
    }

    private SupportCaseDto toDto(SupportCase c) {
        String name = null, email = null;
        if (c.getUserId() != null) {
            User u = userRepository.findById(c.getUserId()).orElse(null);
            if (u != null) {
                name = ((u.getFirstName() == null ? "" : u.getFirstName()) + " "
                        + (u.getLastName() == null ? "" : u.getLastName())).trim();
                email = u.getEmail();
            }
        }
        return SupportCaseDto.builder()
                .id(c.getId())
                .userId(c.getUserId())
                .customerName(name)
                .customerEmail(email)
                .subject(c.getSubject())
                .message(c.getMessage())
                .status(c.getStatus())
                .response(c.getResponse())
                .createdAt(c.getCreatedAt())
                .updatedAt(c.getUpdatedAt())
                .build();
    }

    private String supportEmailHtml(SupportCaseDto d) {
        String resp = (d.getResponse() == null || d.getResponse().isBlank())
                ? "" : "<p><strong>Our reply:</strong><br>" + d.getResponse() + "</p>";
        return "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#212121'>"
                + "<h2 style='color:#1A3A6D'>Support request update</h2>"
                + "<p>Your request <strong>#" + d.getId() + " — " + d.getSubject() + "</strong> is now <strong>"
                + d.getStatus() + "</strong>.</p>"
                + resp
                + "<hr style='border:none;border-top:1px solid #eee'>"
                + "<p style='color:#888;font-size:12px'>Prakash Stores support</p></div>";
    }
}
