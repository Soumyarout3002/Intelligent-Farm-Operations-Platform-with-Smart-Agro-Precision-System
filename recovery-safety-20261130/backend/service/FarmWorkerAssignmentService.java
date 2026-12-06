
package com.backend.service;

import com.backend.dto.farm.AvailableWorkerResponse;
import com.backend.dto.farm.WorkerAssignmentRequest;
import com.backend.dto.farm.WorkerAssignmentResponse;
import com.backend.entity.Farm;
import com.backend.entity.FarmWorkerAssignment;
import com.backend.entity.User;
import com.backend.repository.FarmRepository;
import com.backend.repository.FarmWorkerAssignmentRepository;
import com.backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional
public class FarmWorkerAssignmentService {

    private final FarmRepository farmRepository;
    private final UserRepository userRepository;
    private final FarmWorkerAssignmentRepository assignmentRepository;

    /**
     * Assign a farmer or field worker to a farm.
     */
    public WorkerAssignmentResponse assignWorker(
            Long farmId,
            Long userId,
            String role,
            WorkerAssignmentRequest request) {

        Farm farm = getManageableFarm(farmId, userId, role);

        User worker = userRepository.findById(request.getWorkerId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Worker not found"));

        String workerRole = worker.getRole() == null
                ? ""
                : worker.getRole().toUpperCase(Locale.ROOT);

        if (!List.of("FARMER", "FIELD_WORKER").contains(workerRole)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only farmers and field workers can be assigned");
        }

        if (!"ACTIVE".equalsIgnoreCase(worker.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot assign an inactive worker");
        }

        if (assignmentRepository.existsByFarmIdAndWorkerId(
                farmId, worker.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "User is already assigned to this farm");
        }

        FarmWorkerAssignment assignment =
                FarmWorkerAssignment.builder()
                        .farm(farm)
                        .worker(worker)
                        .assignmentRole(request.getAssignmentRole())
                        .status(request.getStatus() == null
                                ? "ACTIVE"
                                : request.getStatus())
                        .notes(request.getNotes())
                        .build();

        return mapToResponse(
                assignmentRepository.save(assignment));
    }

    /**
     * Get workers already assigned to a farm.
     */
    @Transactional(readOnly = true)
    public List<WorkerAssignmentResponse> getFarmWorkers(
            Long farmId,
            Long userId,
            String role) {

        getReadableFarm(farmId, userId, role);

        return assignmentRepository.findByFarmId(farmId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Get active FARMER and FIELD_WORKER users
     * who are not yet assigned to this farm.
     */
    @Transactional(readOnly = true)
    public List<AvailableWorkerResponse> getAvailableWorkers(
            Long farmId,
            Long userId,
            String role) {

        getManageableFarm(farmId, userId, role);

        return userRepository.findByRoleInAndStatusIgnoreCase(
                        List.of("FARMER", "FIELD_WORKER"),
                        "ACTIVE")
                .stream()
                .filter(worker -> !assignmentRepository
                        .existsByFarmIdAndWorkerId(
                                farmId,
                                worker.getId()))
                .map(worker -> AvailableWorkerResponse.builder()
                        .id(worker.getId())
                        .name(worker.getName())
                        .email(worker.getEmail())
                        .mobile(worker.getMobile())
                        .build())
                .toList();
    }

    /**
     * Get one worker assignment.
     */
    @Transactional(readOnly = true)
    public WorkerAssignmentResponse getAssignment(
            Long farmId,
            Long assignmentId,
            Long userId,
            String role) {

        getReadableFarm(farmId, userId, role);

        return mapToResponse(
                findAssignment(farmId, assignmentId));
    }

    /**
     * Update an existing worker assignment.
     */
    public WorkerAssignmentResponse updateAssignment(
            Long farmId,
            Long assignmentId,
            Long userId,
            String role,
            WorkerAssignmentRequest request) {

        getManageableFarm(farmId, userId, role);

        FarmWorkerAssignment assignment =
                findAssignment(farmId, assignmentId);

        assignment.setAssignmentRole(
                request.getAssignmentRole());

        assignment.setNotes(request.getNotes());

        if (request.getStatus() != null) {
            assignment.setStatus(request.getStatus());
        }

        return mapToResponse(
                assignmentRepository.save(assignment));
    }

    /**
     * Remove a worker from a farm.
     */
    public void removeWorker(
            Long farmId,
            Long assignmentId,
            Long userId,
            String role) {

        getManageableFarm(farmId, userId, role);

        FarmWorkerAssignment assignment =
                findAssignment(farmId, assignmentId);

        assignmentRepository.delete(assignment);
    }

    /**
     * Check whether the user can read the farm.
     */
    private Farm getReadableFarm(
            Long farmId,
            Long userId,
            String role) {

        if ("ADMIN".equalsIgnoreCase(role)) {
            return farmRepository.findById(farmId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"));
        }

        if ("FARMER".equalsIgnoreCase(role)) {
            return farmRepository.findByIdAndOwnerId(
                            farmId, userId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"));
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You are not allowed to view farm workers");
    }

    /**
     * Check whether the user can manage the farm.
     */
    private Farm getManageableFarm(
            Long farmId,
            Long userId,
            String role) {

        if ("ADMIN".equalsIgnoreCase(role)) {
            return farmRepository.findById(farmId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"));
        }

        if ("FARMER".equalsIgnoreCase(role)) {
            return farmRepository.findByIdAndOwnerId(
                            farmId, userId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"));
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You are not allowed to manage farm workers");
    }

    /**
     * Find an assignment belonging to the specified farm.
     */
    private FarmWorkerAssignment findAssignment(
            Long farmId,
            Long assignmentId) {

        return assignmentRepository
                .findByIdAndFarmId(assignmentId, farmId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Worker assignment not found"));
    }

    /**
     * Convert assignment entity into response DTO.
     */
    private WorkerAssignmentResponse mapToResponse(
            FarmWorkerAssignment assignment) {

        User worker = assignment.getWorker();

        return WorkerAssignmentResponse.builder()
                .id(assignment.getId())
                .farmId(assignment.getFarm().getId())
                .farmName(assignment.getFarm().getName())
                .workerId(worker.getId())
                .workerName(worker.getName())
                .workerEmail(worker.getEmail())
                .workerMobile(worker.getMobile())
                .assignmentRole(assignment.getAssignmentRole())
                .status(assignment.getStatus())
                .notes(assignment.getNotes())
                .assignedAt(assignment.getAssignedAt())
                .updatedAt(assignment.getUpdatedAt())
                .build();
    }
}
