package com.sunshare.repository;

import com.sunshare.entity.MemberMeter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Repository for member consumption meters.
 */
public interface MemberMeterRepository extends JpaRepository<MemberMeter, Long> {

    Page<MemberMeter> findByOwnerId(Long ownerId, Pageable pageable);

    boolean existsByMeterNumberIgnoreCase(String meterNumber);

    Optional<MemberMeter> findByMeterNumberIgnoreCase(String meterNumber);

    long countByOwnerIdAndActiveTrue(Long ownerId);
}
