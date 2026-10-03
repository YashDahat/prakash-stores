package com.prakashstores.controller;

import com.prakashstores.dto.CreateSupportCaseRequest;
import com.prakashstores.dto.SupportCaseDto;
import com.prakashstores.security.CurrentUser;
import com.prakashstores.service.SupportCaseService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Customer-facing support: open a case and view your own cases. Requires a logged-in user. */
@RestController
@RequestMapping("/api/v1/support")
public class SupportController {

    private final SupportCaseService supportCaseService;

    public SupportController(SupportCaseService supportCaseService) {
        this.supportCaseService = supportCaseService;
    }

    @PostMapping
    public ResponseEntity<SupportCaseDto> create(@RequestBody CreateSupportCaseRequest request,
                                                 @CurrentUser Integer userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in to contact support.");
        }
        return new ResponseEntity<>(supportCaseService.create(userId, request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<SupportCaseDto>> getMyCases(@CurrentUser Integer userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in to view your support cases.");
        }
        return ResponseEntity.ok(supportCaseService.getMyCases(userId));
    }
}
