package com.prakashstores.dto;

import com.prakashstores.model.SupportStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Admin update: set a new status and/or write the response shown to the customer. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateSupportCaseRequest {
    private SupportStatus status;
    private String response;
}
