
package com.backend.service;

import com.backend.dto.gis.FarmMapResponse;
import com.backend.dto.gis.PlotMapResponse;
import com.backend.entity.Farm;
import com.backend.entity.FarmWorkerAssignment;
import com.backend.entity.Plot;
import com.backend.repository.FarmRepository;
import com.backend.repository.FarmWorkerAssignmentRepository;
import com.backend.repository.PlotRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GisMapDataService {

    private final FarmRepository farmRepository;
    private final PlotRepository plotRepository;
    private final FarmWorkerAssignmentRepository assignmentRepository;

    public List<FarmMapResponse> getMyFarmsMapData(
            Long userId, String role) {

        return getAccessibleFarms(userId, role).stream()
                .map(this::mapFarmToResponse)
                .toList();
    }

    public FarmMapResponse getFarmMapData(
            Long farmId, Long userId, String role) {

        return mapFarmToResponse(
                getAccessibleFarm(farmId, userId, role));
    }

    public List<FarmMapResponse> filterMyFarms(
            Long userId,
            String role,
            String farmName,
            String farmStatus,
            String crop,
            String plotName,
            String plotStatus) {

        return getAccessibleFarms(userId, role).stream()
                .filter(farm ->
                        containsIgnoreCase(farm.getName(), farmName))
                .filter(farm ->
                        equalsIgnoreCase(farm.getStatus(), farmStatus))
                .filter(farm ->
                        containsIgnoreCase(farm.getPrimaryCrop(), crop))
                .map(farm ->
                        mapFarmToFilteredResponse(
                                farm, plotName, plotStatus))
                .toList();
    }

    public List<PlotMapResponse> filterPlots(
            Long farmId,
            Long userId,
            String role,
            String plotName,
            String plotStatus,
            String crop) {

        Farm farm = getAccessibleFarm(farmId, userId, role);

        return plotRepository.findByFarmId(farmId).stream()
                .filter(plot ->
                        containsIgnoreCase(plot.getName(), plotName))
                .filter(plot ->
                        equalsIgnoreCase(plot.getStatus(), plotStatus))
                .filter(plot ->
                        containsIgnoreCase(
                                farm.getPrimaryCrop(), crop))
                .map(plot -> mapPlotToResponse(plot, farm))
                .toList();
    }

    private List<Farm> getAccessibleFarms(
            Long userId, String role) {

        if ("ADMIN".equalsIgnoreCase(role)) {
            return farmRepository.findAll();
        }

        if ("FIELD_WORKER".equalsIgnoreCase(role)) {

            List<Farm> farms = new ArrayList<>();
            Set<Long> includedIds = new HashSet<>();

            for (FarmWorkerAssignment assignment :
                    assignmentRepository
                            .findByWorker_IdAndStatusIgnoreCase(
                                    userId, "ACTIVE")) {

                Farm farm = assignment.getFarm();

                if (farm != null &&
                        farm.getId() != null &&
                        includedIds.add(farm.getId())) {

                    farms.add(farm);
                }
            }

            return farms;
        }

        // Farmer: show only farms owned by the logged-in user.
        return farmRepository.findAll().stream()
                .filter(farm ->
                        farm.getOwner() != null &&
                        farm.getOwner().getId().equals(userId))
                .toList();
    }

    private Farm getAccessibleFarm(
            Long farmId, Long userId, String role) {

        return getAccessibleFarms(userId, role).stream()
                .filter(farm ->
                        farm.getId().equals(farmId))
                .findFirst()
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Farm not found or access denied"));
    }

    private FarmMapResponse mapFarmToResponse(Farm farm) {

        List<PlotMapResponse> plots =
                plotRepository.findByFarmId(farm.getId())
                        .stream()
                        .map(plot -> mapPlotToResponse(plot, farm))
                        .toList();

        return FarmMapResponse.builder()
                .farmId(farm.getId())
                .farmName(farm.getName())
                .location(farm.getLocation())
                .farmArea(farm.getArea())
                .farmAreaUnit(farm.getAreaUnit())
                .primaryCrop(farm.getPrimaryCrop())
                .farmStatus(farm.getStatus())
                .plots(plots)
                .build();
    }

    private FarmMapResponse mapFarmToFilteredResponse(
            Farm farm,
            String plotName,
            String plotStatus) {

        List<PlotMapResponse> plots =
                plotRepository.findByFarmId(farm.getId())
                        .stream()
                        .filter(plot ->
                                containsIgnoreCase(
                                        plot.getName(), plotName))
                        .filter(plot ->
                                equalsIgnoreCase(
                                        plot.getStatus(), plotStatus))
                        .map(plot -> mapPlotToResponse(plot, farm))
                        .toList();

        return FarmMapResponse.builder()
                .farmId(farm.getId())
                .farmName(farm.getName())
                .location(farm.getLocation())
                .farmArea(farm.getArea())
                .farmAreaUnit(farm.getAreaUnit())
                .primaryCrop(farm.getPrimaryCrop())
                .farmStatus(farm.getStatus())
                .plots(plots)
                .build();
    }

    private PlotMapResponse mapPlotToResponse(
            Plot plot, Farm farm) {

        return PlotMapResponse.builder()
                .plotId(plot.getId())
                .plotName(plot.getName())
                .plotCode(plot.getPlotCode())
                .area(plot.getArea())
                .areaUnit(plot.getAreaUnit())
                .status(plot.getStatus())
                .boundaryGeoJson(plot.getBoundaryGeoJson())
                .cropName(farm.getPrimaryCrop())
                .description(plot.getDescription())
                .build();
    }

    private boolean containsIgnoreCase(
            String value, String search) {

        if (search == null || search.isBlank()) {
            return true;
        }

        return value != null &&
                value.toLowerCase(Locale.ROOT)
                        .contains(search.trim().toLowerCase(Locale.ROOT));
    }

    private boolean equalsIgnoreCase(
            String value, String search) {

        if (search == null || search.isBlank()) {
            return true;
        }

        return value != null &&
                value.equalsIgnoreCase(search.trim());
    }
}
