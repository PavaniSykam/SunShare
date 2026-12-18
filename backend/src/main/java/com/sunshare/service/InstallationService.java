package com.sunshare.service;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.installation.DeleteResultDto;
import com.sunshare.dto.installation.InstallationDto;
import com.sunshare.dto.installation.InstallationRequest;
import com.sunshare.entity.Installation;
import com.sunshare.entity.InstallationType;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.exception.ForbiddenOperationException;
import com.sunshare.exception.ResourceNotFoundException;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.InstallationRepository;
import org.hibernate.Hibernate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

/**
 * Business logic and ownership enforcement for renewable energy installations.
 */
@Service
public class InstallationService {

    private final InstallationRepository installationRepository;
    private final EnergyReadingRepository energyReadingRepository;
    private final CurrentUserService currentUserService;

    public InstallationService(
            InstallationRepository installationRepository,
            EnergyReadingRepository energyReadingRepository,
            CurrentUserService currentUserService) {
        this.installationRepository = installationRepository;
        this.energyReadingRepository = energyReadingRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public InstallationDto create(InstallationRequest request) {
        User owner = currentUserService.getCurrentUser();

        Installation installation = new Installation();
        installation.setOwner(owner);
        applyFields(installation, request);
        installation.setActive(request.active() == null || request.active());

        return InstallationDto.from(installationRepository.save(installation));
    }

    @Transactional(readOnly = true)
    public PagedResponse<InstallationDto> list(
            String area, InstallationType type, boolean activeOnly, int page, int size) {
        User currentUser = currentUserService.getCurrentUser();
        Long ownerFilter = currentUser.getRole() == Role.COORDINATOR ? null : currentUser.getId();
        String normalizedArea = (area != null && !area.isBlank()) ? area.trim() : null;

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<InstallationDto> result = installationRepository
                .searchInstallations(ownerFilter, normalizedArea, type, activeOnly, pageable)
                .map(InstallationDto::from);

        return PagedResponse.from(result);
    }

    @Transactional(readOnly = true)
    public InstallationDto getById(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Installation installation = findReadableInstallation(id, currentUser);
        return InstallationDto.from(installation);
    }

    @Transactional
    public InstallationDto update(Long id, InstallationRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        Installation installation = findOwnedInstallation(id, currentUser);

        applyFields(installation, request);
        if (request.active() != null) {
            installation.setActive(request.active());
        }

        return InstallationDto.from(installationRepository.save(installation));
    }

    @Transactional
    public InstallationDto deactivate(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Installation installation = findOwnedInstallation(id, currentUser);
        installation.setActive(false);
        return InstallationDto.from(installationRepository.save(installation));
    }

    @Transactional
    public DeleteResultDto delete(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Installation installation = findOwnedInstallation(id, currentUser);

        if (energyReadingRepository.existsByInstallationId(id)) {
            installation.setActive(false);
            installationRepository.save(installation);
            return new DeleteResultDto(
                    "Installation deactivated because historical readings exist",
                    true
            );
        }

        installationRepository.delete(installation);
        return new DeleteResultDto("Installation deleted", false);
    }

    /**
     * Loads an installation readable by its owner or a cooperative coordinator.
     */
    @Transactional(readOnly = true)
    public Installation findReadableInstallation(Long id, User currentUser) {
        Installation installation = findOrThrow(id);
        User owner = (User) Hibernate.unproxy(installation.getOwner());
        boolean isOwner = owner != null && Objects.equals(owner.getId(), currentUser.getId());
        boolean isCoordinator = currentUser.getRole() == Role.COORDINATOR;
        if (!isOwner && !isCoordinator) {
            throw new ForbiddenOperationException("You do not have access to this installation");
        }
        return installation;
    }

    /**
     * Loads an installation and verifies strict ownership.
     */
    @Transactional(readOnly = true)
    public Installation findOwnedInstallation(Long id, User currentUser) {
        Installation installation = findOrThrow(id);
        User owner = (User) Hibernate.unproxy(installation.getOwner());
        if (owner == null || !Objects.equals(owner.getId(), currentUser.getId())) {
            throw new ForbiddenOperationException("Only the installation owner can modify this installation");
        }
        return installation;
    }

    private Installation findOrThrow(Long id) {
        return installationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found with id: " + id));
    }

    private void applyFields(Installation installation, InstallationRequest request) {
        installation.setName(request.name().trim());
        installation.setInstallationType(request.installationType());
        installation.setCapacityKw(request.capacityKw());
        installation.setCommissioningDate(request.commissioningDate());
        installation.setLocationArea(request.locationArea().trim());
    }
}
