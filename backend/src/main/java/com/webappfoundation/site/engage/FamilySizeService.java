package com.webappfoundation.site.engage;

import com.webappfoundation.site.SiteGuards;
import com.webappfoundation.site.shop.Audience;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/** The signed-in customer's Family Size Card (owner-only CRUD, up to 8 members). */
@Service
public class FamilySizeService {

    public static final int MAX_MEMBERS = 8;
    public static final List<String> RELATIONS = List.of("Self", "Partner", "Child", "Parent", "Sibling", "Grandparent", "Other");

    private final FamilySizeProfileRepository repository;

    public FamilySizeService(FamilySizeProfileRepository repository) {
        this.repository = repository;
    }

    public List<EngageDtos.FamilySizeDto> list(Integer userId) {
        SiteGuards.requireUser(userId);
        return repository.findByUserIdOrderByCreatedAtAsc(userId).stream().map(FamilySizeService::toDto).toList();
    }

    @Transactional
    public EngageDtos.FamilySizeDto create(Integer userId, EngageDtos.FamilySizeRequest req) {
        SiteGuards.requireUser(userId);
        if (repository.countByUserId(userId) >= MAX_MEMBERS) {
            throw SiteGuards.conflict("Your Family Size Card holds up to " + MAX_MEMBERS + " people");
        }
        Instant now = Instant.now();
        FamilySizeProfile p = FamilySizeProfile.builder().userId(userId).createdAt(now).build();
        apply(p, req);
        p.setUpdatedAt(now);
        return toDto(repository.save(p));
    }

    @Transactional
    public EngageDtos.FamilySizeDto update(Integer userId, Long id, EngageDtos.FamilySizeRequest req) {
        FamilySizeProfile p = owned(userId, id);
        apply(p, req);
        p.setUpdatedAt(Instant.now());
        return toDto(repository.save(p));
    }

    @Transactional
    public void delete(Integer userId, Long id) {
        repository.delete(owned(userId, id));
    }

    private FamilySizeProfile owned(Integer userId, Long id) {
        SiteGuards.requireUser(userId);
        FamilySizeProfile p = repository.findById(id).orElseThrow(() -> SiteGuards.notFound("Family member not found"));
        if (!userId.equals(p.getUserId())) {
            throw SiteGuards.notFound("Family member not found");
        }
        return p;
    }

    private void apply(FamilySizeProfile p, EngageDtos.FamilySizeRequest req) {
        if (req == null) {
            throw SiteGuards.bad("Details are required");
        }
        p.setName(SiteGuards.text(req.name(), 40, "name", true));
        String relation = SiteGuards.clean(req.relation());
        if (relation != null) {
            String match = RELATIONS.stream().filter(r -> r.equalsIgnoreCase(relation)).findFirst()
                    .orElseThrow(() -> SiteGuards.bad("relation must be one of " + RELATIONS));
            p.setRelation(match);
        } else {
            p.setRelation(null);
        }
        p.setAudience(SiteGuards.enumValue(Audience.class, req.audience(), "audience", true));
        p.setTopSize(SiteGuards.text(req.topSize(), 12, "topSize", false));
        p.setBottomSize(SiteGuards.text(req.bottomSize(), 12, "bottomSize", false));
        p.setAgeBand(SiteGuards.text(req.ageBand(), 20, "ageBand", false));
        p.setNotes(SiteGuards.text(req.notes(), 200, "notes", false));
    }

    static EngageDtos.FamilySizeDto toDto(FamilySizeProfile p) {
        return new EngageDtos.FamilySizeDto(p.getId(), p.getName(), p.getRelation(), p.getAudience(), p.getTopSize(),
                p.getBottomSize(), p.getAgeBand(), p.getNotes(), p.getCreatedAt(), p.getUpdatedAt());
    }
}
