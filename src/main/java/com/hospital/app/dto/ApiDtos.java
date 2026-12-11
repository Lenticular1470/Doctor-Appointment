package com.hospital.app.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public final class ApiDtos {

    private ApiDtos() {
    }

    public record PatientProfileRequest(
            @Past LocalDate dateOfBirth,
            @Size(max = 50) String gender,
            @Size(max = 500) String address,
            @Size(max = 20) String bloodGroup,
            @Size(max = 2000) String allergies,
            @Min(0) @jakarta.validation.constraints.Max(130) Integer age,
            @DecimalMin("1") @jakarta.validation.constraints.DecimalMax("300") BigDecimal heightCm,
            @DecimalMin("1") @jakarta.validation.constraints.DecimalMax("500") BigDecimal weightKg,
            @Size(max = 2000) String existingConditions,
            @Size(max = 2000) String chronicDiseases,
            @Size(max = 2000) String surgeries,
            Boolean currentlyTakingMedications,
            @Size(max = 3000) String currentMedications,
            @Size(max = 2000) String medicationDosageFrequency,
            Boolean smokes,
            @Size(max = 150) String emergencyContactName,
            @Size(max = 40) String emergencyContactPhone) {
    }

    public record PatientProfileView(
            UUID id,
            UUID userId,
            String fullName,
            String email,
            String phoneNumber,
            LocalDate dateOfBirth,
            String gender,
            String address,
            String bloodGroup,
            String allergies,
            Integer age,
            Double heightCm,
            Double weightKg,
            String existingConditions,
            String chronicDiseases,
            String surgeries,
            Boolean currentlyTakingMedications,
            String currentMedications,
            String medicationDosageFrequency,
            Boolean smokes,
            String emergencyContactName,
            String emergencyContactPhone) {
    }

    public record DoctorCreateRequest(
            @NotBlank @Size(max = 150) String fullName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @Size(max = 40) String phoneNumber,
            @NotBlank @Size(max = 120) String specialization,
            @NotBlank @Size(max = 300) String qualifications,
            @NotBlank @Size(max = 100) String licenseNumber,
            @Size(max = 2000) String biography,
            @DecimalMin("0.00") BigDecimal consultationFee,
            @Min(0) Integer yearsOfExperience) {
    }

    public record DoctorProfileRequest(
            @NotBlank @Size(max = 120) String specialization,
            @NotBlank @Size(max = 300) String qualifications,
            @Size(max = 2000) String biography,
            @DecimalMin("0.00") BigDecimal consultationFee,
            @Min(0) Integer yearsOfExperience,
            boolean acceptingAppointments) {
    }

    public record DoctorView(
            UUID id,
            UUID userId,
            String fullName,
            String email,
            String phoneNumber,
            String specialization,
            String qualifications,
            String licenseNumber,
            String biography,
            BigDecimal consultationFee,
            Integer yearsOfExperience,
            boolean acceptingAppointments) {
    }

    public record AvailabilityRequest(
            @NotNull DayOfWeek dayOfWeek,
            @NotNull LocalDate availableDate,
            @NotNull LocalTime startTime,
            @NotNull LocalTime endTime,
            @Min(10) @jakarta.validation.constraints.Max(240) int slotDurationMinutes) {
    }

    public record AvailabilityView(
            UUID id,
            UUID doctorProfileId,
            DayOfWeek dayOfWeek,
            LocalDate availableDate,
            LocalTime startTime,
            LocalTime endTime,
            int slotDurationMinutes,
            boolean enabled) {
    }

    public record AppointmentSlotView(
            LocalDateTime startAt,
            LocalDateTime endAt) {
    }

    public record AppointmentRequest(
            @NotNull UUID doctorProfileId,
            @NotNull @Future LocalDateTime startAt,
            @Size(max = 1000) String reason) {
    }

    public record RescheduleRequest(@NotNull @Future LocalDateTime startAt) {
    }

    public record AppointmentView(
            UUID id,
            UUID patientId,
            String patientName,
            UUID doctorId,
            String doctorName,
            LocalDateTime startAt,
            LocalDateTime endAt,
            String reason,
            String status,
            LocalDateTime createdAt) {
    }

    public record MedicationRequest(
            @NotBlank @Size(max = 150) String medicationName,
            @NotBlank @Size(max = 100) String dosage,
            @NotBlank @Size(max = 100) String frequency,
            @NotBlank @Size(max = 100) String duration,
            @Size(max = 1000) String instructions) {
    }

    public record ConsultationRequest(
            @NotBlank @Size(max = 2000) String diagnosis,
            @Size(max = 5000) String notes,
            @Size(max = 1000) String reportReference,
            @Size(max = 2000) String prescriptionInstructions,
            @Size(max = 30) List<@Valid MedicationRequest> medications) {
    }

    public record MedicationView(
            UUID id,
            String medicationName,
            String dosage,
            String frequency,
            String duration,
            String instructions) {
    }

    public record PrescriptionView(
            UUID id,
            String instructions,
            LocalDateTime issuedAt,
            List<MedicationView> medications) {
    }

    public record MedicalRecordView(
            UUID id,
            UUID appointmentId,
            UUID patientId,
            String patientName,
            UUID doctorId,
            String doctorName,
            String diagnosis,
            String notes,
            String reportReference,
            LocalDateTime createdAt,
            PrescriptionView prescription) {
    }

    public record UserAdminView(
            UUID id,
            String fullName,
            String email,
            String phoneNumber,
            String role,
            boolean enabled,
            LocalDateTime createdAt) {
    }

    public record UserEnabledRequest(@NotNull Boolean enabled) {
    }
}
