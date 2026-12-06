
package com.backend.service;

import com.backend.dto.gis.PlotBoundaryRequest;
import com.backend.dto.gis.PlotBoundaryResponse;
import com.backend.entity.Farm;
import com.backend.entity.Plot;
import com.backend.repository.FarmRepository;
import com.backend.repository.FarmWorkerAssignmentRepository;
import com.backend.repository.PlotRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class GisMappingService {

    private static final double EARTH_RADIUS_METERS = 6_378_137.0;

    private final FarmRepository farmRepository;
    private final PlotRepository plotRepository;
    private final FarmWorkerAssignmentRepository assignmentRepository;

    public PlotBoundaryResponse saveBoundary(
            Long farmId,
            Long plotId,
            Long userId,
            String role,
            PlotBoundaryRequest request) {

        Plot plot = getAccessiblePlot(farmId, plotId, userId, role);

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Boundary request cannot be empty");
        }

        List<List<Double>> coordinates =
                validateAndCloseCoordinates(request.getCoordinates());

        double areaInSquareMeters = calculateArea(coordinates);

        if (areaInSquareMeters <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The boundary must have a valid area");
        }

        plot.setBoundaryGeoJson(buildGeoJson(coordinates));
        plot.setArea(convertArea(areaInSquareMeters, plot.getAreaUnit()));

        return mapToResponse(plotRepository.save(plot));
    }

    @Transactional(readOnly = true)
    public PlotBoundaryResponse getBoundary(
            Long farmId,
            Long plotId,
            Long userId,
            String role) {

        Plot plot = getAccessiblePlot(farmId, plotId, userId, role);

        if (plot.getBoundaryGeoJson() == null
                || plot.getBoundaryGeoJson().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No boundary has been saved for this plot");
        }

        return mapToResponse(plot);
    }

    public PlotBoundaryResponse updateBoundary(
            Long farmId,
            Long plotId,
            Long userId,
            String role,
            PlotBoundaryRequest request) {

        return saveBoundary(farmId, plotId, userId, role, request);
    }

    public void deleteBoundary(
            Long farmId,
            Long plotId,
            Long userId,
            String role) {

        Plot plot = getAccessiblePlot(farmId, plotId, userId, role);

        if (plot.getBoundaryGeoJson() == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No boundary exists for this plot");
        }

        plot.setBoundaryGeoJson(null);
        plotRepository.save(plot);

        // Keep the last area because it may have been entered manually.
    }

    private Plot getAccessiblePlot(
            Long farmId,
            Long plotId,
            Long userId,
            String role) {

        Plot plot = plotRepository.findById(plotId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Plot not found"));

        Farm farm = plot.getFarm();

        if (farm == null || !farm.getId().equals(farmId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Plot not found in this farm");
        }

        if (role == null || userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access denied");
        }

        if ("ADMIN".equalsIgnoreCase(role)) {
            return plot;
        }

        if ("FIELD_WORKER".equalsIgnoreCase(role)) {

            boolean assigned =
                    assignmentRepository
                            .existsByFarmIdAndWorkerIdAndStatusIgnoreCase(
                                    farmId, userId, "ACTIVE");

            if (assigned) {
                return plot;
            }

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not assigned to this farm");
        }

        if (farm.getOwner() != null
                && farm.getOwner().getId().equals(userId)) {
            return plot;
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You do not have access to this plot");
    }

    private List<List<Double>> validateAndCloseCoordinates(
            List<List<Double>> coordinates) {

        if (coordinates == null || coordinates.size() < 3) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least three boundary points are required");
        }

        List<List<Double>> result = new ArrayList<>();

        for (List<Double> point : coordinates) {

            if (point == null || point.size() < 2
                    || point.get(0) == null
                    || point.get(1) == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Each point must contain longitude and latitude");
            }

            double longitude = point.get(0);
            double latitude = point.get(1);

            if (!Double.isFinite(longitude)
                    || !Double.isFinite(latitude)
                    || longitude < -180 || longitude > 180
                    || latitude < -90 || latitude > 90) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid longitude or latitude");
            }

            result.add(List.of(longitude, latitude));
        }

        if (result.size() < 3) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least three boundary points are required");
        }

        List<Double> first = result.get(0);
        List<Double> last = result.get(result.size() - 1);

        if (!first.equals(last)) {
            result.add(new ArrayList<>(first));
        }

        return result;
    }

    private double calculateArea(List<List<Double>> coordinates) {

        double total = 0;

        for (int i = 0; i < coordinates.size() - 1; i++) {

            double longitude1 =
                    Math.toRadians(coordinates.get(i).get(0));

            double latitude1 =
                    Math.toRadians(coordinates.get(i).get(1));

            double longitude2 =
                    Math.toRadians(coordinates.get(i + 1).get(0));

            double latitude2 =
                    Math.toRadians(coordinates.get(i + 1).get(1));

            total += (longitude2 - longitude1)
                    * (2 + Math.sin(latitude1)
                    + Math.sin(latitude2));
        }

        return Math.abs(total
                * EARTH_RADIUS_METERS
                * EARTH_RADIUS_METERS / 2.0);
    }

    private String buildGeoJson(List<List<Double>> coordinates) {

        StringBuilder json = new StringBuilder();

        json.append("{\"type\":\"Polygon\",\"coordinates\":[[");

        for (int i = 0; i < coordinates.size(); i++) {

            List<Double> point = coordinates.get(i);

            if (i > 0) {
                json.append(",");
            }

            json.append("[")
                    .append(point.get(0))
                    .append(",")
                    .append(point.get(1))
                    .append("]");
        }

        json.append("]]}");

        return json.toString();
    }

    private BigDecimal convertArea(
            double areaInSquareMeters,
            String areaUnit) {

        double convertedArea = areaInSquareMeters;

        if (areaUnit != null) {

            String unit = areaUnit.trim().toLowerCase();

            if (unit.equals("acre") || unit.equals("acres")) {
                convertedArea = areaInSquareMeters / 4046.8564224;

            } else if (unit.equals("hectare")
                    || unit.equals("hectares")
                    || unit.equals("ha")) {

                convertedArea = areaInSquareMeters / 10000.0;

            } else if (unit.equals("sq ft")
                    || unit.equals("sqft")
                    || unit.equals("square feet")) {

                convertedArea = areaInSquareMeters * 10.7639104167;
            }
        }

        return BigDecimal.valueOf(convertedArea)
                .setScale(2, RoundingMode.HALF_UP);
    }

    private PlotBoundaryResponse mapToResponse(Plot plot) {

        return PlotBoundaryResponse.builder()
                .plotId(plot.getId())
                .plotName(plot.getName())
                .boundaryGeoJson(plot.getBoundaryGeoJson())
                .area(plot.getArea())
                .areaUnit(plot.getAreaUnit())
                .build();
    }
}
