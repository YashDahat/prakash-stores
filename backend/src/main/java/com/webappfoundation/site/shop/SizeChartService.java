package com.webappfoundation.site.shop;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.webappfoundation.dto.BulkUploadResult;
import com.webappfoundation.service.AuditActions;
import com.webappfoundation.service.AuditService;
import com.webappfoundation.service.SpreadsheetParser;
import com.webappfoundation.site.SiteAuditActions;
import com.webappfoundation.site.SiteGuards;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Size guides: public read, admin CRUD + bulk import (audited). */
@Service
public class SizeChartService {

    private static final TypeReference<List<Map<String, String>>> ROWS = new TypeReference<>() {
    };

    private final SizeChartRepository repository;
    private final ObjectMapper objectMapper;
    private final SpreadsheetParser spreadsheetParser;
    private final AuditService auditService;

    public SizeChartService(SizeChartRepository repository, ObjectMapper objectMapper,
                            SpreadsheetParser spreadsheetParser, AuditService auditService) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.spreadsheetParser = spreadsheetParser;
        this.auditService = auditService;
    }

    public List<ShopDtos.SizeChartDto> list() {
        return repository.findAllByOrderByCodeAsc().stream().map(this::toDto).toList();
    }

    public Optional<ShopDtos.SizeChartDto> byCode(String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        return repository.findByCode(code.trim()).map(this::toDto);
    }

    @Transactional
    public ShopDtos.SizeChartDto create(ShopDtos.SizeChartUpsertRequest req) {
        String code = code(req.code());
        if (repository.existsByCode(code)) {
            throw SiteGuards.conflict("A size chart with code '" + code + "' already exists");
        }
        Instant now = Instant.now();
        SizeChart c = SizeChart.builder().code(code).createdAt(now).updatedAt(now).build();
        apply(c, req);
        c = repository.save(c);
        auditService.record(SiteAuditActions.SIZE_CHART_UPSERT, AuditActions.SUCCESS, "SIZE_CHART", String.valueOf(c.getId()), "code=" + code);
        return toDto(c);
    }

    @Transactional
    public ShopDtos.SizeChartDto update(Long id, ShopDtos.SizeChartUpsertRequest req) {
        SizeChart c = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Size chart not found"));
        String code = code(req.code());
        if (!code.equals(c.getCode()) && repository.existsByCode(code)) {
            throw SiteGuards.conflict("A size chart with code '" + code + "' already exists");
        }
        c.setCode(code);
        apply(c, req);
        c.setUpdatedAt(Instant.now());
        c = repository.save(c);
        auditService.record(SiteAuditActions.SIZE_CHART_UPSERT, AuditActions.SUCCESS, "SIZE_CHART", String.valueOf(id), "code=" + code);
        return toDto(c);
    }

    @Transactional
    public void delete(Long id) {
        SizeChart c = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Size chart not found"));
        repository.delete(c);
        auditService.record(SiteAuditActions.SIZE_CHART_DELETE, AuditActions.SUCCESS, "SIZE_CHART", String.valueOf(id), "code=" + c.getCode());
    }

    /** Columns: code,title,audience,unit,rowsjson,howtomeasure. Existing codes are updated. */
    @Transactional
    public BulkUploadResult bulkImport(MultipartFile file) {
        BulkUploadResult result = BulkUploadResult.builder().build();
        int rowNum = 1;
        for (Map<String, String> row : spreadsheetParser.parse(file)) {
            rowNum++;
            try {
                List<Map<String, String>> rows = parseRows(row.get("rowsjson"));
                ShopDtos.SizeChartUpsertRequest req = new ShopDtos.SizeChartUpsertRequest(row.get("code"), row.get("title"),
                        row.get("audience"), row.get("unit"), rows, row.get("howtomeasure"));
                String code = code(req.code());
                Optional<SizeChart> existing = repository.findByCode(code);
                if (existing.isPresent()) {
                    SizeChart c = existing.get();
                    apply(c, req);
                    c.setUpdatedAt(Instant.now());
                    repository.save(c);
                } else {
                    Instant now = Instant.now();
                    SizeChart c = SizeChart.builder().code(code).createdAt(now).updatedAt(now).build();
                    apply(c, req);
                    repository.save(c);
                }
                result.setCreated(result.getCreated() + 1);
            } catch (ResponseStatusException e) {
                result.addError(rowNum, e.getReason());
            }
        }
        auditService.record(SiteAuditActions.SIZE_CHART_IMPORT, AuditActions.SUCCESS, "SIZE_CHART", null,
                "upserted=" + result.getCreated() + " failed=" + result.getFailed());
        return result;
    }

    private void apply(SizeChart c, ShopDtos.SizeChartUpsertRequest req) {
        c.setTitle(SiteGuards.text(req.title(), 80, "title", true));
        c.setAudience(SiteGuards.enumValue(Audience.class, req.audience(), "audience", true));
        ChartUnit unit = SiteGuards.enumValue(ChartUnit.class, req.unit(), "unit", false);
        c.setUnit(unit == null ? ChartUnit.IN : unit);
        c.setRowsJson(writeRows(req.rows()));
        c.setHowToMeasure(SiteGuards.text(req.howToMeasure(), 1000, "howToMeasure", false));
    }

    private String code(String raw) {
        String code = SiteGuards.text(raw, 40, "code", true).toLowerCase();
        if (!code.matches("[a-z0-9-]{2,40}")) {
            throw SiteGuards.bad("code may use only lowercase letters, digits and hyphens");
        }
        return code;
    }

    private String writeRows(List<Map<String, String>> rows) {
        if (rows == null || rows.isEmpty()) {
            throw SiteGuards.bad("A size chart needs at least one row");
        }
        if (rows.size() > 40) {
            throw SiteGuards.bad("A size chart may have at most 40 rows");
        }
        List<Map<String, String>> clean = new ArrayList<>();
        for (Map<String, String> r : rows) {
            if (r == null || SiteGuards.clean(r.get("size")) == null) {
                throw SiteGuards.bad("Every size chart row needs a size");
            }
            Map<String, String> m = new LinkedHashMap<>();
            for (String k : List.of("size", "chest", "waist", "length", "age")) {
                String v = SiteGuards.text(r.get(k), 40, k, false);
                if (v != null) {
                    m.put(k, v);
                }
            }
            clean.add(m);
        }
        try {
            return objectMapper.writeValueAsString(clean);
        } catch (Exception e) {
            throw SiteGuards.bad("Could not store size chart rows");
        }
    }

    private List<Map<String, String>> parseRows(String json) {
        String t = SiteGuards.clean(json);
        if (t == null) {
            throw SiteGuards.bad("rowsJson is required");
        }
        try {
            return objectMapper.readValue(t, ROWS);
        } catch (Exception e) {
            throw SiteGuards.bad("rowsJson must be a JSON array like [{\"size\":\"M\",\"chest\":\"40\"}]");
        }
    }

    ShopDtos.SizeChartDto toDto(SizeChart c) {
        List<Map<String, String>> rows;
        try {
            rows = c.getRowsJson() == null ? List.of() : objectMapper.readValue(c.getRowsJson(), ROWS);
        } catch (Exception e) {
            rows = List.of();
        }
        return new ShopDtos.SizeChartDto(c.getId(), c.getCode(), c.getTitle(), c.getAudience(), c.getUnit(), rows,
                c.getHowToMeasure());
    }
}
