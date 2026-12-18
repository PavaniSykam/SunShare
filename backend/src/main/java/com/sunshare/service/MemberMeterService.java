package com.sunshare.service;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.installation.DeleteResultDto;
import com.sunshare.dto.meter.MemberMeterDto;
import com.sunshare.dto.meter.MemberMeterRequest;
import com.sunshare.entity.MemberMeter;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.exception.DuplicateResourceException;
import com.sunshare.exception.ForbiddenOperationException;
import com.sunshare.exception.ResourceNotFoundException;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.MemberMeterRepository;
import org.hibernate.Hibernate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

/**
 * Business logic and ownership enforcement for member consumption meters.
 */
@Service
public class MemberMeterService {

    private final MemberMeterRepository memberMeterRepository;
    private final EnergyReadingRepository energyReadingRepository;
    private final CurrentUserService currentUserService;

    public MemberMeterService(
            MemberMeterRepository memberMeterRepository,
            EnergyReadingRepository energyReadingRepository,
            CurrentUserService currentUserService) {
        this.memberMeterRepository = memberMeterRepository;
        this.energyReadingRepository = energyReadingRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public MemberMeterDto create(MemberMeterRequest request) {
        User owner = currentUserService.getCurrentUser();
        String normalizedMeterNo = request.meterNumber().trim();

        if (memberMeterRepository.existsByMeterNumberIgnoreCase(normalizedMeterNo)) {
            throw new DuplicateResourceException("A meter with number '" + normalizedMeterNo + "' already exists");
        }

        MemberMeter meter = new MemberMeter();
        meter.setOwner(owner);
        meter.setMeterNumber(normalizedMeterNo);
        meter.setLabel(request.label().trim());
        meter.setLocationArea(request.locationArea().trim());
        meter.setActive(true);

        return MemberMeterDto.from(memberMeterRepository.save(meter));
    }

    @Transactional(readOnly = true)
    public PagedResponse<MemberMeterDto> list(int page, int size) {
        User currentUser = currentUserService.getCurrentUser();
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<MemberMeterDto> result = (currentUser.getRole() == Role.COORDINATOR
                ? memberMeterRepository.findAll(pageable)
                : memberMeterRepository.findByOwnerId(currentUser.getId(), pageable))
                .map(MemberMeterDto::from);

        return PagedResponse.from(result);
    }

    @Transactional(readOnly = true)
    public MemberMeterDto getById(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        return MemberMeterDto.from(findReadableMeter(id, currentUser));
    }

    @Transactional
    public MemberMeterDto deactivate(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        MemberMeter meter = findOwnedMeter(id, currentUser);
        meter.setActive(false);
        return MemberMeterDto.from(memberMeterRepository.save(meter));
    }

    @Transactional
    public DeleteResultDto delete(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        MemberMeter meter = findOwnedMeter(id, currentUser);

        if (energyReadingRepository.existsByMemberMeterId(id)) {
            meter.setActive(false);
            memberMeterRepository.save(meter);
            return new DeleteResultDto("Meter deactivated because historical readings exist", true);
        }

        memberMeterRepository.delete(meter);
        return new DeleteResultDto("Meter deleted", false);
    }

    @Transactional(readOnly = true)
    public MemberMeter findReadableMeter(Long id, User currentUser) {
        MemberMeter meter = findOrThrow(id);
        User owner = (User) Hibernate.unproxy(meter.getOwner());
        boolean isOwner = owner != null && Objects.equals(owner.getId(), currentUser.getId());
        boolean isCoordinator = currentUser.getRole() == Role.COORDINATOR;
        if (!isOwner && !isCoordinator) {
            throw new ForbiddenOperationException("You do not have access to this meter");
        }
        return meter;
    }

    @Transactional(readOnly = true)
    public MemberMeter findOwnedMeter(Long id, User currentUser) {
        MemberMeter meter = findOrThrow(id);
        User owner = (User) Hibernate.unproxy(meter.getOwner());
        if (owner == null || !Objects.equals(owner.getId(), currentUser.getId())) {
            throw new ForbiddenOperationException("Only the meter owner can access or modify this meter");
        }
        return meter;
    }

    private MemberMeter findOrThrow(Long id) {
        return memberMeterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Meter not found with id: " + id));
    }
}
