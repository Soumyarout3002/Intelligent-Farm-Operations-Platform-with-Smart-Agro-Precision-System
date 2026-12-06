
package com.backend.service;

import com.backend.dto.farm.FarmRequest;
import com.backend.dto.farm.FarmResponse;
import com.backend.entity.Farm;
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

@Service
@RequiredArgsConstructor
@Transactional
public class FarmService {

    private final FarmRepository farmRepository;
    private final UserRepository userRepository;
    private final FarmWorkerAssignmentRepository assignmentRepository;

    // CREATE FARM
    public FarmResponse createFarm(FarmRequest request, Long ownerId) {

        User owner = getUser(ownerId);

        if (farmRepository.existsByNameIgnoreCaseAndOwnerId(
                request.getName().trim(), ownerId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A farm with this name already exists"
            );
        }

        Farm farm = Farm.builder()
                .name(request.getName().trim())
                .location(request.getLocation().trim())
                .area(request.getArea())
                .areaUnit(request.getAreaUnit())
                .soilType(request.getSoilType())
                .primaryCrop(request.getPrimaryCrop())
                .notes(request.getNotes())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .owner(owner)
                .build();

        return toResponse(farmRepository.save(farm));
    }

    // GET FARMS VISIBLE TO AUTHENTICATED USER
    @Transactional(readOnly = true)
    public List<FarmResponse> getMyFarms(Long userId, String role) {

        String normalizedRole = normalizeRole(role);

        // ADMIN CAN VIEW ALL FARMS
        if ("ADMIN".equals(normalizedRole)) {

            return farmRepository.findAll()
                    .stream()
                    .map(this::toResponse)
                    .toList();
        }

        // FIELD WORKERS CAN VIEW ASSIGNED FARMS
        if ("FIELD_WORKER".equals(normalizedRole)) {

            return assignmentRepository
                    .findByWorker_IdAndStatusIgnoreCase(
                            userId, "ACTIVE")
                    .stream()
                    .map(assignment -> toResponse(assignment.getFarm()))
                    .toList();
        }

        // FARMERS CAN VIEW THEIR OWN FARMS
        return farmRepository.findByOwnerId(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // GET SINGLE FARM WITH ROLE-BASED ACCESS
    @Transactional(readOnly = true)
    public FarmResponse getFarmById(
            Long farmId, Long userId, String role) {

        String normalizedRole = normalizeRole(role);

        // ADMIN CAN VIEW ANY FARM
        if ("ADMIN".equals(normalizedRole)) {

            Farm farm = farmRepository.findById(farmId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"
                    ));

            return toResponse(farm);
        }

        // FIELD WORKER CAN VIEW ASSIGNED FARMS
        if ("FIELD_WORKER".equals(normalizedRole)) {

            boolean assigned = assignmentRepository
                    .findByWorker_IdAndStatusIgnoreCase(
                            userId, "ACTIVE")
                    .stream()
                    .anyMatch(assignment ->
                            assignment.getFarm() != null
                            && assignment.getFarm().getId().equals(farmId));

            if (!assigned) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Farm not found or not assigned to this worker"
                );
            }

            Farm farm = farmRepository.findById(farmId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"
                    ));

            return toResponse(farm);
        }

        // FARMERS CAN VIEW ONLY THEIR OWN FARMS
        return toResponse(getOwnedFarm(farmId, userId));
    }

    // UPDATE FARM - OWNER ONLY
    public FarmResponse updateFarm(
            Long farmId, FarmRequest request, Long ownerId) {

        Farm farm = getOwnedFarm(farmId, ownerId);

        farm.setName(request.getName().trim());
        farm.setLocation(request.getLocation().trim());
        farm.setArea(request.getArea());
        farm.setAreaUnit(request.getAreaUnit());
        farm.setSoilType(request.getSoilType());
        farm.setPrimaryCrop(request.getPrimaryCrop());
        farm.setNotes(request.getNotes());

        if ((request.getLatitude() == null) !=
                (request.getLongitude() == null)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Latitude and longitude must be provided together"
            );
        }

        if (request.getLatitude() != null) {
            farm.setLatitude(request.getLatitude());
            farm.setLongitude(request.getLongitude());
        }

        return toResponse(farmRepository.save(farm));
    }

    // DELETE FARM - OWNER ONLY
    public void deleteFarm(Long farmId, Long ownerId) {

        Farm farm = getOwnedFarm(farmId, ownerId);

        farmRepository.delete(farm);
    }

    // NORMALIZE USER ROLE
    private String normalizeRole(String role) {

        if (role == null || role.isBlank()) {
            return "";
        }

        String normalizedRole = role.trim().toUpperCase();

        if (normalizedRole.startsWith("ROLE_")) {
            normalizedRole = normalizedRole.substring(5);
        }

        return normalizedRole;
    }

    // GET USER
    private User getUser(Long userId) {

        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    // GET FARM OWNED BY USER
    private Farm getOwnedFarm(Long farmId, Long ownerId) {

        return farmRepository.findByIdAndOwnerId(farmId, ownerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Farm not found"
                ));
    }

    // CONVERT FARM ENTITY TO RESPONSE DTO
    private FarmResponse toResponse(Farm farm) {

        return FarmResponse.builder()
                .id(farm.getId())
                .name(farm.getName())
                .location(farm.getLocation())
                .area(farm.getArea())
                .areaUnit(farm.getAreaUnit())
                .soilType(farm.getSoilType())
                .primaryCrop(farm.getPrimaryCrop())
                .status(farm.getStatus())
                .notes(farm.getNotes())
                .latitude(farm.getLatitude())
                .longitude(farm.getLongitude())
                .ownerId(farm.getOwner().getId())
                .ownerName(farm.getOwner().getName())
                .createdAt(farm.getCreatedAt())
                .updatedAt(farm.getUpdatedAt())
                .build();
    }
}
