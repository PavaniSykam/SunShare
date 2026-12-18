package com.sunshare.service;

import com.sunshare.dto.auth.AuthResponse;
import com.sunshare.dto.auth.LoginRequest;
import com.sunshare.dto.auth.RegisterRequest;
import com.sunshare.dto.auth.UserSummaryDto;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.exception.DuplicateResourceException;
import com.sunshare.repository.InstallationRepository;
import com.sunshare.repository.MemberMeterRepository;
import com.sunshare.repository.UserRepository;
import com.sunshare.security.JwtService;
import com.sunshare.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles user registration, login authentication, and authenticated profile retrieval.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final InstallationRepository installationRepository;
    private final MemberMeterRepository memberMeterRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final CurrentUserService currentUserService;

    public AuthService(
            UserRepository userRepository,
            InstallationRepository installationRepository,
            MemberMeterRepository memberMeterRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            CurrentUserService currentUserService) {
        this.userRepository = userRepository;
        this.installationRepository = installationRepository;
        this.memberMeterRepository = memberMeterRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        // Role is strictly assigned server-side; public registration only creates MEMBER accounts.
        user.setRole(Role.MEMBER);
        user.setLocality(request.locality() != null ? request.locality().trim() : null);

        User saved = userRepository.save(user);
        UserPrincipal principal = new UserPrincipal(saved);
        String token = jwtService.generateToken(principal);

        return new AuthResponse(token, "Bearer", jwtService.getExpirationSeconds(), toSummary(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password()));

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));

        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationSeconds(), toSummary(user));
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentProfile() {
        User currentUser = currentUserService.getCurrentUser();
        return toSummary(currentUser);
    }

    private UserSummaryDto toSummary(User user) {
        long installationCount = installationRepository.countByOwnerIdAndActiveTrue(user.getId());
        long meterCount = memberMeterRepository.countByOwnerIdAndActiveTrue(user.getId());
        return new UserSummaryDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getLocality(),
                installationCount > 0,
                installationCount,
                meterCount
        );
    }
}
