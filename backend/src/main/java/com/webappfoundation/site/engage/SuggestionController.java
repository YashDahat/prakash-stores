package com.webappfoundation.site.engage;

import com.webappfoundation.dto.BulkUploadResult;
import com.webappfoundation.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Suggestions: customer submit/mine, public "ideas we acted on", admin management. */
@RestController
@RequestMapping("/api/v1")
public class SuggestionController {

    private final SuggestionService service;

    public SuggestionController(SuggestionService service) {
        this.service = service;
    }

    @PostMapping("/suggestions")
    @ResponseStatus(HttpStatus.CREATED)
    public EngageDtos.SuggestionSubmitResponse submit(@CurrentUser Integer userId,
                                                      @RequestBody EngageDtos.SuggestionRequest request) {
        return service.submit(userId, request);
    }

    @GetMapping("/suggestions/mine")
    public List<EngageDtos.SuggestionDto> mine(@CurrentUser Integer userId) {
        return service.mine(userId);
    }

    @GetMapping("/suggestions/public")
    public List<EngageDtos.PublicSuggestionDto> publicList() {
        return service.publicList();
    }

    @GetMapping("/admin/suggestions")
    public List<EngageDtos.AdminSuggestionDto> adminList() {
        return service.adminList();
    }

    @PostMapping("/admin/suggestions")
    public EngageDtos.AdminSuggestionDto adminCreate(@RequestBody EngageDtos.AdminSuggestionRequest request) {
        return service.adminCreate(request);
    }

    @PutMapping("/admin/suggestions/{id}")
    public EngageDtos.AdminSuggestionDto adminUpdate(@PathVariable Long id,
                                                     @RequestBody EngageDtos.AdminSuggestionRequest request) {
        return service.adminUpdate(id, request);
    }

    @PutMapping("/admin/suggestions/{id}/status")
    public EngageDtos.AdminSuggestionDto setStatus(@PathVariable Long id,
                                                   @RequestBody EngageDtos.SuggestionStatusRequest request) {
        return service.setStatus(id, request);
    }

    @DeleteMapping("/admin/suggestions/{id}")
    public ResponseEntity<Void> adminDelete(@PathVariable Long id) {
        service.adminDelete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/suggestions/bulk-upload")
    public BulkUploadResult bulk(@RequestPart("file") MultipartFile file) {
        return service.bulkImport(file);
    }
}
