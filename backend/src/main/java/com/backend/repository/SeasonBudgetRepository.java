
package com.backend.repository;

import com.backend.entity.SeasonBudget;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SeasonBudgetRepository
        extends JpaRepository<SeasonBudget, Long> {

    Optional<SeasonBudget> findByCropCycleId(Long cropCycleId);

    boolean existsByCropCycleId(Long cropCycleId);

    List<SeasonBudget> findByCropCycle_Plot_Farm_Id(Long farmId);
}
