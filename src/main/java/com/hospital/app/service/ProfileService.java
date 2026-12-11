package com.hospital.app.service;

import com.hospital.app.dto.ApiDtos;
import com.hospital.app.entity.DoctorAvailability;
import com.hospital.app.entity.DoctorProfile;
import com.hospital.app.entity.PatientProfile;
import com.hospital.app.entity.User;
import com.hospital.app.enums.Role;
import com.hospital.app.enums.DoctorSpecialization;
import com.hospital.app.repository.DoctorAvailabilityRepository;
import com.hospital.app.repository.DoctorProfileRepository;
import com.hospital.app.repository.PatientProfileRepository;
import com.hospital.app.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final PatientProfileRepository patientProfileRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final DoctorAvailabilityRepository availabilityRepository;
    private final com.hospital.app.repository.AppointmentRepository appointmentRepository;

    public ProfileService(
            UserRepository userRepository,
            PatientProfileRepository patientProfileRepository,
            DoctorProfileRepository doctorProfileRepository,
            DoctorAvailabilityRepository availabilityRepository,
            com.hospital.app.repository.AppointmentRepository appointmentRepository) {
        this.userRepository = userRepository;
        this.patientProfileRepository = patientProfileRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.availabilityRepository = availabilityRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Transactional
    public ApiDtos.PatientProfileView getPatientProfile(String email) {
        User user = requireUser(email, Role.PATIENT);
        PatientProfile profile = patientProfileRepository.findByUser_Id(user.getId())
                .orElseGet(() -> createEmptyProfile(user));
        return toPatientView(profile);
    }

    @Transactional
    public ApiDtos.PatientProfileView getPatientProfileForDoctor(String email, UUID patientId) {
        User doctor = requireUser(email, Role.DOCTOR);
        boolean hasCareRelationship = appointmentRepository.existsByDoctor_IdAndPatient_IdAndStatusIn(
                doctor.getId(), patientId, List.of(com.hospital.app.enums.AppointmentStatus.SCHEDULED,
                        com.hospital.app.enums.AppointmentStatus.COMPLETED));
        if (!hasCareRelationship) throw new IllegalArgumentException("Patient not found");
        User patient = userRepository.findById(patientId)
                .filter(user -> user.getRole() == Role.PATIENT)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
        PatientProfile profile = patientProfileRepository.findByUser_Id(patientId)
                .orElseGet(() -> createEmptyProfile(patient));
        return toPatientView(profile);
    }

    @Transactional
    public ApiDtos.PatientProfileView savePatientProfile(String email, ApiDtos.PatientProfileRequest request) {
        User user = requireUser(email, Role.PATIENT);
        PatientProfile profile = patientProfileRepository.findByUser_Id(user.getId())
                .orElseGet(PatientProfile::new);
        profile.setUser(user);
        profile.setDateOfBirth(request.dateOfBirth());
        profile.setGender(trimToNull(request.gender()));
        profile.setAddress(trimToNull(request.address()));
        profile.setBloodGroup(trimToNull(request.bloodGroup()));
        profile.setAllergies(trimToNull(request.allergies()));
        profile.setAge(request.age());
        profile.setHeightCm(request.heightCm() == null ? null : request.heightCm().doubleValue());
        profile.setWeightKg(request.weightKg() == null ? null : request.weightKg().doubleValue());
        profile.setExistingConditions(trimToNull(request.existingConditions()));
        profile.setChronicDiseases(trimToNull(request.chronicDiseases()));
        profile.setSurgeries(trimToNull(request.surgeries()));
        profile.setCurrentlyTakingMedications(request.currentlyTakingMedications());
        profile.setCurrentMedications(trimToNull(request.currentMedications()));
        profile.setMedicationDosageFrequency(trimToNull(request.medicationDosageFrequency()));
        profile.setSmokes(request.smokes());
        profile.setEmergencyContactName(trimToNull(request.emergencyContactName()));
        profile.setEmergencyContactPhone(trimToNull(request.emergencyContactPhone()));
        return toPatientView(patientProfileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.DoctorView> listDoctors() {
        return doctorProfileRepository.findByAcceptingAppointmentsTrue().stream()
                .filter(profile -> profile.getUser().isEnabled())
                .map(this::toDoctorView)
                .toList();
    }

    @Transactional(readOnly = true)
    public ApiDtos.DoctorView getDoctor(UUID doctorProfileId) {
        DoctorProfile profile = doctorProfileRepository.findById(doctorProfileId)
                .filter(DoctorProfile::isAcceptingAppointments)
                .filter(item -> item.getUser().isEnabled())
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        return toDoctorView(profile);
    }

    @Transactional(readOnly = true)
    public ApiDtos.DoctorView getOwnDoctorProfile(String email) {
        User user = requireUser(email, Role.DOCTOR);
        DoctorProfile profile = doctorProfileRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Doctor profile not found"));
        return toDoctorView(profile);
    }

    @Transactional
    public ApiDtos.DoctorView updateOwnDoctorProfile(String email, ApiDtos.DoctorProfileRequest request) {
        User user = requireUser(email, Role.DOCTOR);
        DoctorProfile profile = doctorProfileRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Doctor profile not found"));
        DoctorSpecialization.validate(request.specialization().trim());
        profile.setSpecialization(request.specialization().trim());
        profile.setQualifications(request.qualifications().trim());
        profile.setBiography(trimToNull(request.biography()));
        profile.setConsultationFee(request.consultationFee());
        profile.setYearsOfExperience(request.yearsOfExperience());
        profile.setAcceptingAppointments(request.acceptingAppointments());
        return toDoctorView(doctorProfileRepository.save(profile));
    }

    @Transactional
    public ApiDtos.AvailabilityView addAvailability(String email, ApiDtos.AvailabilityRequest request) {
        User doctor = requireUser(email, Role.DOCTOR);
        DoctorProfile profile = doctorProfileRepository.findByUser_Id(doctor.getId())
                .orElseThrow(() -> new IllegalArgumentException("Doctor profile not found"));
        if (request.availableDate().isBefore(java.time.LocalDate.now())) {
            throw new IllegalArgumentException("Availability date cannot be in the past");
        }
        if (!request.availableDate().isBefore(java.time.LocalDate.now().plusDays(31))) {
            throw new IllegalArgumentException("Availability date must be within the next 31 days");
        }
        if (request.dayOfWeek() != request.availableDate().getDayOfWeek()) {
            throw new IllegalArgumentException("Day of week does not match the availability date");
        }
        if (!request.endTime().isAfter(request.startTime())) {
            throw new IllegalArgumentException("Availability end time must be after start time");
        }
        boolean overlaps = availabilityRepository
                .findByDoctorProfile_IdAndEnabledTrueOrderByDayOfWeekAscStartTimeAsc(profile.getId())
                .stream()
                .filter(existing -> existing.getAvailableDate() == null
                        || existing.getAvailableDate().equals(request.availableDate()))
                .anyMatch(existing -> request.startTime().isBefore(existing.getEndTime())
                        && request.endTime().isAfter(existing.getStartTime()));
        if (overlaps) {
            throw new IllegalArgumentException("Availability overlaps an existing time range");
        }
        DoctorAvailability availability = new DoctorAvailability();
        availability.setDoctorProfile(profile);
        availability.setDayOfWeek(request.dayOfWeek());
        availability.setAvailableDate(request.availableDate());
        availability.setStartTime(request.startTime());
        availability.setEndTime(request.endTime());
        availability.setSlotDurationMinutes(request.slotDurationMinutes());
        return toAvailabilityView(availabilityRepository.save(availability));
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.AvailabilityView> getOwnAvailability(String email) {
        User doctor = requireUser(email, Role.DOCTOR);
        DoctorProfile profile = doctorProfileRepository.findByUser_Id(doctor.getId())
                .orElseThrow(() -> new IllegalArgumentException("Doctor profile not found"));
        return availabilityRepository
                .findByDoctorProfile_IdAndEnabledTrueOrderByDayOfWeekAscStartTimeAsc(profile.getId())
                .stream().map(this::toAvailabilityView).toList();
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.AvailabilityView> getDoctorAvailability(UUID doctorProfileId) {
        doctorProfileRepository.findById(doctorProfileId)
                .filter(DoctorProfile::isAcceptingAppointments)
                .filter(profile -> profile.getUser().isEnabled())
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        return availabilityRepository
                .findByDoctorProfile_IdAndEnabledTrueOrderByDayOfWeekAscStartTimeAsc(doctorProfileId)
                .stream().map(this::toAvailabilityView).toList();
    }

    @Transactional
    public void removeAvailability(String email, UUID availabilityId) {
        User doctor = requireUser(email, Role.DOCTOR);
        DoctorAvailability availability = availabilityRepository.findById(availabilityId)
                .orElseThrow(() -> new IllegalArgumentException("Availability not found"));
        if (!availability.getDoctorProfile().getUser().getId().equals(doctor.getId())) {
            throw new IllegalArgumentException("You may only change your own availability");
        }
        availability.setEnabled(false);
        availabilityRepository.save(availability);
    }

    public User requireUser(String email, Role role) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (user.getRole() != role) {
            throw new IllegalArgumentException("This operation is not available for your account");
        }
        return user;
    }

    public ApiDtos.DoctorView toDoctorView(DoctorProfile profile) {
        User user = profile.getUser();
        return new ApiDtos.DoctorView(profile.getId(), user.getId(), user.getFullName(), user.getEmail(),
                user.getPhoneNumber(), profile.getSpecialization(), profile.getQualifications(),
                profile.getLicenseNumber(), profile.getBiography(), profile.getConsultationFee(),
                profile.getYearsOfExperience(), profile.isAcceptingAppointments());
    }

    private PatientProfile createEmptyProfile(User patient) {
        PatientProfile profile = new PatientProfile();
        profile.setUser(patient);
        return patientProfileRepository.save(profile);
    }

    private ApiDtos.PatientProfileView toPatientView(PatientProfile profile) {
        User user = profile.getUser();
        return new ApiDtos.PatientProfileView(profile.getId(), user.getId(), user.getFullName(), user.getEmail(),
                user.getPhoneNumber(), profile.getDateOfBirth(), profile.getGender(), profile.getAddress(),
                profile.getBloodGroup(), profile.getAllergies(), profile.getAge(), profile.getHeightCm(), profile.getWeightKg(),
                profile.getExistingConditions(), profile.getChronicDiseases(), profile.getSurgeries(),
                profile.getCurrentlyTakingMedications(), profile.getCurrentMedications(), profile.getMedicationDosageFrequency(),
                profile.getSmokes(), profile.getEmergencyContactName(),
                profile.getEmergencyContactPhone());
    }

    private ApiDtos.AvailabilityView toAvailabilityView(DoctorAvailability availability) {
        return new ApiDtos.AvailabilityView(availability.getId(), availability.getDoctorProfile().getId(),
                availability.getDayOfWeek(), availability.getAvailableDate(), availability.getStartTime(), availability.getEndTime(),
                availability.getSlotDurationMinutes(), availability.isEnabled());
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
