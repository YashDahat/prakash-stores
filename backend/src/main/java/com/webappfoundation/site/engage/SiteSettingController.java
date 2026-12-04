package com.webappfoundation.site.engage;

import com.webappfoundation.dto.BulkUploadResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Public read of site settings + admin edit. */
@RestController
@RequestMapping("/api/v1")
public class SiteSettingController {

    private final SiteSettingService service;

    public SiteSettingController(SiteSettingService service) {
        this.service = service;
    }

    @GetMapping("/site-settings/public")
    public EngageDtos.PublicSettingsDto publicSettings() {
        return service.publicSettings();
    }

    @GetMapping("/admin/site-settings")
    public List<EngageDtos.SettingDto> list() {
        return service.list();
    }

    @PutMapping("/admin/site-settings/{key}")
    public EngageDtos.SettingDto update(@PathVariable String key, @RequestBody EngageDtos.SettingUpdateRequest request) {
        return service.update(key, request == null ? null : request.value());
    }

    @PostMapping("/admin/site-settings/bulk-upload")
    public BulkUploadResult bulk(@RequestPart("file") MultipartFile file) {
        return service.bulkImport(file);
    }
}
