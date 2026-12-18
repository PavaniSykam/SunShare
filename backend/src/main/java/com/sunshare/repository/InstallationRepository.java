package com.sunshare.repository;

import com.sunshare.entity.Installation;
import com.sunshare.entity.InstallationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Repository for renewable energy installations.
 */
public interface InstallationRepository extends JpaRepository<Installation, Long> {

    Page<Installation> findByOwnerId(Long ownerId, Pageable pageable);

    Optional<Installation> findByOwnerIdAndNameIgnoreCase(Long ownerId, String name);

    long countByOwnerIdAndActiveTrue(Long ownerId);

    long countByActiveTrue();

    @Query("""
        SELECT i FROM Installation i
        WHERE (:ownerId IS NULL OR i.owner.id = :ownerId)
          AND (:area IS NULL OR LOWER(i.locationArea) LIKE LOWER(CONCAT('%', :area, '%')))
          AND (:type IS NULL OR i.installationType = :type)
          AND (:activeOnly = false OR i.active = true)
        """)
    Page<Installation> searchInstallations(
            @Param("ownerId") Long ownerId,
            @Param("area") String area,
            @Param("type") InstallationType type,
            @Param("activeOnly") boolean activeOnly,
            Pageable pageable);
}
