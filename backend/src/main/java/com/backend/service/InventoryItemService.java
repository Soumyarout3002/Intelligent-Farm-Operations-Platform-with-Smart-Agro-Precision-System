
package com.backend.service;

import com.backend.dto.inventory.InventoryItemRequest;
import com.backend.dto.inventory.InventoryItemResponse;
import com.backend.entity.Farm;
import com.backend.entity.InventoryItem;
import com.backend.entity.User;
import com.backend.repository.FarmRepository;
import com.backend.repository.InventoryItemRepository;
import com.backend.repository.InventoryStockRepository;
import com.backend.repository.StockMovementRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class InventoryItemService {

    private final InventoryItemRepository inventoryItemRepository;
    private final FarmRepository farmRepository;
    private final InventoryStockRepository inventoryStockRepository;
    private final StockMovementRepository stockMovementRepository;

    public InventoryItemResponse createItem(
            Long farmId,
            InventoryItemRequest request,
            User user) {

        Farm farm = getAccessibleFarm(farmId, user);

        String itemName = request.getName().trim();

        if (inventoryItemRepository.existsByNameIgnoreCaseAndFarmId(
                itemName, farmId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An inventory item with this name already exists in this farm"
            );
        }

        InventoryItem item = InventoryItem.builder()
                .farm(farm)
                .name(itemName)
                .category(request.getCategory())
                .quantity(request.getQuantity())
                .unit(request.getUnit().trim())
                .minimum(request.getMinimum())
                .expiryDate(request.getExpiryDate())
                .build();

        return toResponse(inventoryItemRepository.save(item));
    }

    @Transactional(readOnly = true)
    public List<InventoryItemResponse> getFarmItems(
            Long farmId,
            User user) {

        getAccessibleFarm(farmId, user);

        return inventoryItemRepository.findByFarmId(farmId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public InventoryItemResponse getItemById(
            Long farmId,
            Long itemId,
            User user) {

        getAccessibleFarm(farmId, user);

        return toResponse(getFarmItem(itemId, farmId));
    }

    public InventoryItemResponse updateItem(
            Long farmId,
            Long itemId,
            InventoryItemRequest request,
            User user) {

        getAccessibleFarm(farmId, user);

        InventoryItem item = getFarmItem(itemId, farmId);

        if (request.getQuantity() == null
                || request.getQuantity().compareTo(item.getQuantity()) != 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Inventory quantity cannot be updated directly. "
                            + "Use stock IN or stock OUT operations."
            );
        }

        String itemName = request.getName().trim();

        boolean duplicateExists =
                inventoryItemRepository.existsByNameIgnoreCaseAndFarmId(
                        itemName, farmId);

        if (duplicateExists
                && !item.getName().equalsIgnoreCase(itemName)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An inventory item with this name already exists in this farm"
            );
        }

        item.setName(itemName);
        item.setCategory(request.getCategory());
        item.setUnit(request.getUnit().trim());
        item.setMinimum(request.getMinimum());
        item.setExpiryDate(request.getExpiryDate());

        return toResponse(inventoryItemRepository.save(item));
    }

    public void deleteItem(
            Long farmId,
            Long itemId,
            User user) {

        getAccessibleFarm(farmId, user);

        InventoryItem item = getFarmItem(itemId, farmId);

        boolean hasWarehouseStock =
                inventoryStockRepository.existsByInventoryItemId(itemId);

        boolean hasStockMovements =
                stockMovementRepository.existsByInventoryItemId(itemId);

        if (hasWarehouseStock || hasStockMovements) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete inventory item because warehouse stock "
                            + "or stock movement history exists."
            );
        }

        inventoryItemRepository.delete(item);
    }

    private Farm getAccessibleFarm(Long farmId, User user) {

        String role = user.getRole();

        if (role != null && "ADMIN".equalsIgnoreCase(role)) {
            return farmRepository.findById(farmId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"
                    ));
        }

        if (role != null && "FARMER".equalsIgnoreCase(role)) {
            return farmRepository.findByIdAndOwnerId(farmId, user.getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Farm not found"
                    ));
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You are not allowed to access farm inventory"
        );
    }

    private InventoryItem getFarmItem(Long itemId, Long farmId) {
        return inventoryItemRepository.findByIdAndFarmId(itemId, farmId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Inventory item not found"
                ));
    }

    private InventoryItemResponse toResponse(InventoryItem item) {
        return InventoryItemResponse.builder()
                .id(item.getId())
                .farmId(item.getFarm().getId())
                .name(item.getName())
                .category(item.getCategory())
                .quantity(item.getQuantity())
                .unit(item.getUnit())
                .minimum(item.getMinimum())
                .expiryDate(item.getExpiryDate())
                .createdAt(item.getCreatedAt())
                .updatedAt(item.getUpdatedAt())
                .build();
    }
}
