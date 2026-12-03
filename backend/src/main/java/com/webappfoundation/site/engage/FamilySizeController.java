package com.webappfoundation.site.engage;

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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Family Size Card (signed-in owner only). */
@RestController
@RequestMapping("/api/v1/me/family-sizes")
public class FamilySizeController {

    private final FamilySizeService service;

    public FamilySizeController(FamilySizeService service) {
        this.service = service;
    }

    @GetMapping
    public List<EngageDtos.FamilySizeDto> list(@CurrentUser Integer userId) {
        return service.list(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EngageDtos.FamilySizeDto create(@CurrentUser Integer userId, @RequestBody EngageDtos.FamilySizeRequest request) {
        return service.create(userId, request);
    }

    @PutMapping("/{id}")
    public EngageDtos.FamilySizeDto update(@CurrentUser Integer userId, @PathVariable Long id,
                                           @RequestBody EngageDtos.FamilySizeRequest request) {
        return service.update(userId, id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@CurrentUser Integer userId, @PathVariable Long id) {
        service.delete(userId, id);
        return ResponseEntity.noContent().build();
    }
}
