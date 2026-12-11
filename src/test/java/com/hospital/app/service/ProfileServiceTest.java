package com.hospital.app.service;

import com.hospital.app.entity.PatientProfile;
import com.hospital.app.entity.User;
import com.hospital.app.enums.Role;
import com.hospital.app.repository.AppointmentRepository;
import com.hospital.app.repository.DoctorAvailabilityRepository;
import com.hospital.app.repository.DoctorProfileRepository;
import com.hospital.app.repository.PatientProfileRepository;
import com.hospital.app.repository.UserRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProfileServiceTest {

    @Test
    void createsMissingPatientProfileAutomatically() {
        String email = "patient@example.com";
        UUID patientId = UUID.randomUUID();
        User patient = new User();
        patient.setId(patientId);
        patient.setFullName("Existing Patient");
        patient.setEmail(email);
        patient.setRole(Role.PATIENT);

        UserRepository users = mock(UserRepository.class);
        PatientProfileRepository profiles = mock(PatientProfileRepository.class);
        DoctorProfileRepository doctorProfiles = mock(DoctorProfileRepository.class);
        DoctorAvailabilityRepository availability = mock(DoctorAvailabilityRepository.class);
        AppointmentRepository appointments = mock(AppointmentRepository.class);

        when(users.findByEmail(email)).thenReturn(Optional.of(patient));
        when(profiles.findByUser_Id(patientId)).thenReturn(Optional.empty());
        when(profiles.save(any(PatientProfile.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProfileService service = new ProfileService(
                users, profiles, doctorProfiles, availability, appointments);

        var result = service.getPatientProfile(email);

        assertEquals(patientId, result.userId());
        verify(profiles).save(any(PatientProfile.class));
    }
}
