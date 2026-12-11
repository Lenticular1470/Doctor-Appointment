
package com.hospital.app.service;

import com.hospital.app.dto.request.RegisterRequest;
import com.hospital.app.entity.User;
import com.hospital.app.enums.Role;
import com.hospital.app.repository.UserRepository;
import com.hospital.app.repository.PatientProfileRepository;
import com.hospital.app.entity.PatientProfile;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PatientProfileRepository patientProfileRepository;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            PatientProfileRepository patientProfileRepository) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.patientProfileRepository = patientProfileRepository;
    }

    @Transactional
    public User registerUser(RegisterRequest request) {

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already registered");
        }

        User user = new User();

        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setPhoneNumber(request.getPhoneNumber());
        user.setRole(Role.PATIENT);

        User savedUser = userRepository.save(user);
        PatientProfile profile = new PatientProfile();
        profile.setUser(savedUser);
        profile.setDateOfBirth(request.getDateOfBirth());
        profile.setAddress(clean(request.getAddress()));
        profile.setAge(request.getAge());
        profile.setGender(clean(request.getGender()));
        profile.setBloodGroup(clean(request.getBloodGroup()));
        profile.setHeightCm(request.getHeightCm());
        profile.setWeightKg(request.getWeightKg());
        profile.setExistingConditions(clean(request.getExistingConditions()));
        profile.setChronicDiseases(clean(request.getChronicDiseases()));
        profile.setSurgeries(clean(request.getSurgeries()));
        profile.setCurrentlyTakingMedications(request.getCurrentlyTakingMedications());
        profile.setCurrentMedications(clean(request.getCurrentMedications()));
        profile.setMedicationDosageFrequency(clean(request.getMedicationDosageFrequency()));
        profile.setAllergies(clean(request.getAllergies()));
        profile.setSmokes(request.getSmokes());
        profile.setEmergencyContactName(clean(request.getEmergencyContactName()));
        profile.setEmergencyContactPhone(clean(request.getEmergencyContactPhone()));
        patientProfileRepository.save(profile);
        return savedUser;
    }

    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

public User authenticateUser(String email, String password) {

    String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

    User user = userRepository.findByEmail(normalizedEmail)
            .orElseThrow(() ->
                    new IllegalArgumentException("Invalid email or password"));

    if (!user.isEnabled()) {
        throw new IllegalArgumentException("Account is disabled");
    }

    if (!passwordEncoder.matches(password, user.getPassword())) {
        throw new IllegalArgumentException("Invalid email or password");
    }

    return user;
}

}
