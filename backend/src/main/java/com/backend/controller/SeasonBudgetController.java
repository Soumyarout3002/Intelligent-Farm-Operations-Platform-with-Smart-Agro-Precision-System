
package com.backend.controller;

import com.backend.dto.budget.BudgetAllocationRequest;
import com.backend.dto.budget.BudgetCategoryResponse;
import com.backend.dto.budget.SeasonBudgetRequest;
import com.backend.dto.budget.SeasonBudgetResponse;
import com.backend.entity.User;
import com.backend.service.SeasonBudgetService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/farms/{farmId}")
@RequiredArgsConstructor
public class SeasonBudgetController {

    private final SeasonBudgetService seasonBudgetService;

    @PostMapping("/budgets")
    public ResponseEntity<SeasonBudgetResponse> createBudget(
            @PathVariable Long farmId,
            @Valid @RequestBody SeasonBudgetRequest request,
            HttpServletRequest httpRequest) {

        User user = getAuthenticatedUser(httpRequest);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(seasonBudgetService.createBudget(
                        farmId, request, user));
    }

    @PostMapping("/budgets/{budgetId}/allocations")
    public ResponseEntity<BudgetCategoryResponse> addAllocation(
            @PathVariable Long farmId,
            @PathVariable Long budgetId,
            @Valid @RequestBody BudgetAllocationRequest request,
            HttpServletRequest httpRequest) {

        User user = getAuthenticatedUser(httpRequest);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(seasonBudgetService.addAllocation(
                        farmId, budgetId, request, user));
    }

    @GetMapping("/budgets")
    public ResponseEntity<List<SeasonBudgetResponse>> getBudgetsByFarm(
            @PathVariable Long farmId,
            HttpServletRequest httpRequest) {

        User user = getAuthenticatedUser(httpRequest);

        return ResponseEntity.ok(
                seasonBudgetService.getBudgetsByFarm(farmId, user));
    }

    @GetMapping("/budgets/{budgetId}")
    public ResponseEntity<SeasonBudgetResponse> getBudget(
            @PathVariable Long farmId,
            @PathVariable Long budgetId,
            HttpServletRequest httpRequest) {

        User user = getAuthenticatedUser(httpRequest);

        return ResponseEntity.ok(
                seasonBudgetService.getBudget(
                        farmId, budgetId, user));
    }

    @GetMapping("/crop-cycles/{cropCycleId}/budget")
    public ResponseEntity<SeasonBudgetResponse> getBudgetByCropCycle(
            @PathVariable Long farmId,
            @PathVariable Long cropCycleId,
            HttpServletRequest httpRequest) {

        User user = getAuthenticatedUser(httpRequest);

        return ResponseEntity.ok(
                seasonBudgetService.getBudgetByCropCycle(
                        farmId, cropCycleId, user));
    }

    private User getAuthenticatedUser(HttpServletRequest request) {

        User user = (User) request.getAttribute("authenticatedUser");

        if (user == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not authenticated");
        }

        return user;
    }
}
