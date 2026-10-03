package com.prakashstores.dto;

import com.prakashstores.model.SupportStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupportCaseDto {
    private Long id;
    private Integer userId;
    private String customerName;
    private String customerEmail;
    private String subject;
    private String message;
    private SupportStatus status;
    private String response;
    private Instant createdAt;
    private Instant updatedAt;
}
