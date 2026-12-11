package com.hospital.app.service;

import com.hospital.app.dto.ApiDtos;
import com.hospital.app.entity.DoctorProfile;
import com.hospital.app.entity.User;
import com.hospital.app.enums.Role;
import com.hospital.app.enums.DoctorSpecialization;
import com.hospital.app.repository.DoctorProfileRepository;
import com.hospital.app.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminService(
            UserRepository userRepository,
            DoctorProfileRepository doctorProfileRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public ApiDtos.DoctorView createDoctor(ApiDtos.DoctorCreateRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String licenseNumber = request.licenseNumber().trim();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already registered");
        }
        if (doctorProfileRepository.existsByLicenseNumber(licenseNumber)) {
            throw new IllegalArgumentException("License number already registered");
        }
        DoctorSpecialization.validate(request.specialization().trim());

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setPhoneNumber(trimToNull(request.phoneNumber()));
        user.setRole(Role.DOCTOR);
        user = userRepository.save(user);

        DoctorProfile profile = new DoctorProfile();
        profile.setUser(user);
        profile.setSpecialization(request.specialization().trim());
        profile.setQualifications(request.qualifications().trim());
        profile.setLicenseNumber(licenseNumber);
        profile.setBiography(trimToNull(request.biography()));
        profile.setConsultationFee(request.consultationFee());
        profile.setYearsOfExperience(request.yearsOfExperience());
        profile = doctorProfileRepository.save(profile);
        return toDoctorView(profile);
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.UserAdminView> getUsers() {
        return userRepository.findAll().stream().map(this::toUserView).toList();
    }

    @Transactional
    public ApiDtos.UserAdminView setUserEnabled(String adminEmail, UUID userId, boolean enabled) {
        User admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found"));
        if (admin.getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("Admin access required");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (admin.getId().equals(userId) && !enabled) {
            throw new IllegalArgumentException("You cannot disable your own admin account");
        }
        user.setEnabled(enabled);
        return toUserView(userRepository.save(user));
    }

    private ApiDtos.DoctorView toDoctorView(DoctorProfile profile) {
        User user = profile.getUser();
        return new ApiDtos.DoctorView(profile.getId(), user.getId(), user.getFullName(), user.getEmail(),
                user.getPhoneNumber(), profile.getSpecialization(), profile.getQualifications(),
                profile.getLicenseNumber(), profile.getBiography(), profile.getConsultationFee(),
                profile.getYearsOfExperience(), profile.isAcceptingAppointments());
    }

    private ApiDtos.UserAdminView toUserView(User user) {
        return new ApiDtos.UserAdminView(user.getId(), user.getFullName(), user.getEmail(),
                user.getPhoneNumber(), user.getRole().name(), user.isEnabled(), user.getCreatedAt());
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}