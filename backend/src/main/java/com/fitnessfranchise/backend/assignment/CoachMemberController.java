package com.fitnessfranchise.backend.assignment;

import java.util.List;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coach/adherents")
public class CoachMemberController {
    private final CoachAssignmentService assignments;

    public CoachMemberController(CoachAssignmentService assignments) {
        this.assignments = assignments;
    }

    @GetMapping
    public List<CoachAssignmentService.CoachMember> list(Authentication authentication) {
        return assignments.myMembers(authentication.getName());
    }

    @GetMapping("/{memberId}")
    public CoachAssignmentService.CoachMember get(@PathVariable long memberId, Authentication authentication) {
        return assignments.myMember(authentication.getName(), memberId);
    }
}
