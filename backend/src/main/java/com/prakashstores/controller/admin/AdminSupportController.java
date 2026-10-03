package com.prakashstores.controller.admin;

import com.prakashstores.dto.SupportCaseDto;
import com.prakashstores.dto.UpdateSupportCaseRequest;
import com.prakashstores.service.SupportCaseService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Admin helpdesk: list all support cases and respond (set status + reply). ADMIN-gated by SecurityConfig. */
@RestController
@RequestMapping("/api/v1/admin/support")
public class AdminSupportController {

    private final SupportCaseService supportCaseService;

    public AdminSupportController(SupportCaseService supportCaseService) {
        this.supportCaseService = supportCaseService;
    }

    @GetMapping
    public ResponseEntity<List<SupportCaseDto>> getAll() {
        return ResponseEntity.ok(supportCaseService.getAll());
    }

    @PutMapping("/{id}")
    public ResponseEntity<SupportCaseDto> respond(@PathVariable Long id,
                                                  @RequestBody UpdateSupportCaseRequest request) {
        return ResponseEntity.ok(supportCaseService.respond(id, request));
    }
}
