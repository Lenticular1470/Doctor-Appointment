package com.hospital.app.controller;

import com.hospital.app.dto.ApiDtos;
import com.hospital.app.service.AppointmentService;
import com.hospital.app.service.ClinicalService;
import com.hospital.app.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final ProfileService profileService;
    private final AppointmentService appointmentService;
    private final ClinicalService clinicalService;

    public DoctorController(
            ProfileService profileService,
            AppointmentService appointmentService,
            ClinicalService clinicalService) {
        this.profileService = profileService;
        this.appointmentService = appointmentService;
        this.clinicalService = clinicalService;
    }

    @GetMapping
    public List<ApiDtos.DoctorView> listDoctors() {
        return profileService.listDoctors();
    }

    @GetMapping("/{doctorProfileId}")
    public ApiDtos.DoctorView getDoctor(@PathVariable UUID doctorProfileId) {
        return profileService.getDoctor(doctorProfileId);
    }

    @GetMapping("/{doctorProfileId}/availability")
    public List<ApiDtos.AvailabilityView> getDoctorAvailability(@PathVariable UUID doctorProfileId) {
        return profileService.getDoctorAvailability(doctorProfileId);
    }

    @GetMapping("/{doctorProfileId}/slots")
    public List<ApiDtos.AppointmentSlotView> getAvailableSlots(
            @PathVariable UUID doctorProfileId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return appointmentService.getAvailableSlots(doctorProfileId, from, to);
    }

    @GetMapping("/me/profile")
    public ApiDtos.DoctorView getOwnProfile(@AuthenticationPrincipal UserDetails user) {
        return profileService.getOwnDoctorProfile(user.getUsername());
    }

    @PutMapping("/me/profile")
    public ApiDtos.DoctorView updateOwnProfile(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody ApiDtos.DoctorProfileRequest request) {
        return profileService.updateOwnDoctorProfile(user.getUsername(), request);
    }

    @GetMapping("/me/availability")
    public List<ApiDtos.AvailabilityView> getOwnAvailability(@AuthenticationPrincipal UserDetails user) {
        return profileService.getOwnAvailability(user.getUsername());
    }

    @PostMapping("/me/availability")
    public ApiDtos.AvailabilityView addAvailability(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody ApiDtos.AvailabilityRequest request) {
        return profileService.addAvailability(user.getUsername(), request);
    }

    @DeleteMapping("/me/availability/{availabilityId}")
    public void removeAvailability(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable UUID availabilityId) {
        profileService.removeAvailability(user.getUsername(), availabilityId);
    }

    @GetMapping("/me/appointments")
    public List<ApiDtos.AppointmentView> getAppointments(@AuthenticationPrincipal UserDetails user) {
        return appointmentService.getDoctorAppointments(user.getUsername());
    }

    @PostMapping("/me/appointments/{appointmentId}/complete")
    public ApiDtos.MedicalRecordView completeAppointment(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable UUID appointmentId,
            @Valid @RequestBody ApiDtos.ConsultationRequest request) {
        return clinicalService.completeConsultation(user.getUsername(), appointmentId, request);
    }

    @GetMapping("/me/records")
    public List<ApiDtos.MedicalRecordView> getRecords(@AuthenticationPrincipal UserDetails user) {
        return clinicalService.getDoctorRecords(user.getUsername());
    }

    @GetMapping("/me/patients/{patientId}/profile")
    public ApiDtos.PatientProfileView getPatientProfile(
            @AuthenticationPrincipal UserDetails user, @PathVariable UUID patientId) {
        return profileService.getPatientProfileForDoctor(user.getUsername(), patientId);
    }

    @GetMapping("/me/patients/{patientId}/records")
    public List<ApiDtos.MedicalRecordView> getPatientRecords(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable UUID patientId) {
        return clinicalService.getPatientRecordsForDoctor(user.getUsername(), patientId);
    }
}
