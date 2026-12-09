package com.fitnessfranchise.backend.equipment;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface EquipmentRepository extends JpaRepository<Equipment, Long> {
    List<Equipment> findAllByOrderByCategoryAscNameAsc();

    boolean existsByType(String type);

    boolean existsByTypeIgnoreCase(String type);

    boolean existsByTypeIgnoreCaseAndStatus(String type, EquipmentStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select equipment from Equipment equipment where equipment.id = :id")
    Optional<Equipment> findByIdForUpdate(@Param("id") Long id);
}
