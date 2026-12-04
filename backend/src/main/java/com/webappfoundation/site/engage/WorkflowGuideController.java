package com.webappfoundation.site.engage;

import com.webappfoundation.dto.WorkflowDto;
import com.webappfoundation.service.WorkflowService;
import com.webappfoundation.site.SiteGuards;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Public read-only view of a workflow's stages, for order/booking progress timelines. */
@RestController
public class WorkflowGuideController {

    private final WorkflowService workflowService;

    public WorkflowGuideController(WorkflowService workflowService) {
        this.workflowService = workflowService;
    }

    @GetMapping("/api/v1/workflow-guides/{code}")
    public EngageDtos.WorkflowGuideDto guide(@PathVariable String code) {
        WorkflowDto w = workflowService.getWorkflows().stream()
                .filter(x -> x.getCode().equals(code)).findFirst()
                .orElseThrow(() -> SiteGuards.notFound("Unknown workflow: " + code));
        List<EngageDtos.GuideStageDto> stages = w.getStages() == null ? List.of() : w.getStages().stream()
                .map(s -> new EngageDtos.GuideStageDto(s.getCode(), s.getLabel(), s.getLabel(), s.getTargetMinutes(),
                        s.isCancellable(), s.isInitial(), s.isTerminal(),
                        s.getRefundPolicy() == null ? null : s.getRefundPolicy().name(), s.getRefundPercent()))
                .toList();
        return new EngageDtos.WorkflowGuideDto(w.getCode(), w.getLabel(), w.getStaffRole(), stages);
    }
}
