package com.hospital.app.service;

import com.hospital.app.dto.ApiDtos;
import com.hospital.app.entity.Appointment;
import com.hospital.app.entity.DoctorAvailability;
import com.hospital.app.entity.DoctorProfile;
import com.hospital.app.entity.User;
import com.hospital.app.enums.AppointmentStatus;
import com.hospital.app.enums.Role;
import com.hospital.app.repository.AppointmentRepository;
import com.hospital.app.repository.DoctorAvailabilityRepository;
import com.hospital.app.repository.DoctorProfileRepository;
import com.hospital.app.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final DoctorAvailabilityRepository availabilityRepository;
    private final UserRepository userRepository;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            DoctorProfileRepository doctorProfileRepository,
            DoctorAvailabilityRepository availabilityRepository,
            UserRepository userRepository) {
        this.appointmentRepository = appointmentRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.availabilityRepository = availabilityRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ApiDtos.AppointmentView book(String email, ApiDtos.AppointmentRequest request) {
        User patient = requireUser(email, Role.PATIENT);
        DoctorProfile doctorProfile = doctorProfileRepository.findByIdForUpdate(request.doctorProfileId())
                .filter(DoctorProfile::isAcceptingAppointments)
                .filter(profile -> profile.getUser().isEnabled())
                .orElseThrow(() -> new IllegalArgumentException("Doctor is not accepting appointments"));
        LocalDateTime endAt = validateSlot(doctorProfile, request.startAt());
        if (appointmentRepository.existsByDoctor_IdAndStatusAndStartAtLessThanAndEndAtGreaterThan(
                doctorProfile.getUser().getId(), AppointmentStatus.SCHEDULED, endAt, request.startAt())) {
            throw new IllegalArgumentException("The selected appointment time is already booked");
        }

        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctor(doctorProfile.getUser());
        appointment.setStartAt(request.startAt());
        appointment.setEndAt(endAt);
        appointment.setReason(trimToNull(request.reason()));
        return toView(appointmentRepository.save(appointment));
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.AppointmentView> getPatientAppointments(String email) {
        User patient = requireUser(email, Role.PATIENT);
        return appointmentRepository.findByPatient_IdOrderByStartAtDesc(patient.getId())
                .stream().map(this::toView).toList();
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.AppointmentView> getDoctorAppointments(String email) {
        User doctor = requireUser(email, Role.DOCTOR);
        return appointmentRepository.findByDoctor_IdOrderByStartAtDesc(doctor.getId())
                .stream().map(this::toView).toList();
    }

    @Transactional(readOnly = true)
    public List<ApiDtos.AppointmentSlotView> getAvailableSlots(
            UUID doctorProfileId, LocalDate from, LocalDate to) {
        LocalDate today = LocalDate.now();
        if (from.isBefore(today)
                || to.isBefore(from)
                || to.isAfter(today.plusDays(30))
                || Duration.between(from.atStartOfDay(), to.atStartOfDay()).toDays() > 30) {
            throw new IllegalArgumentException("Date range must be within the next 31 days");
        }

        DoctorProfile doctorProfile = doctorProfileRepository.findById(doctorProfileId)
                .filter(DoctorProfile::isAcceptingAppointments)
                .filter(profile -> profile.getUser().isEnabled())
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        LocalDateTime rangeStart = from.atStartOfDay();
        LocalDateTime rangeEnd = to.plusDays(1).atStartOfDay();
        List<Appointment> bookedAppointments = appointmentRepository
                .findByDoctor_IdAndStatusAndStartAtLessThanAndEndAtGreaterThan(
                        doctorProfile.getUser().getId(), AppointmentStatus.SCHEDULED, rangeEnd, rangeStart);
        LocalDateTime now = LocalDateTime.now();
        List<ApiDtos.AppointmentSlotView> slots = new ArrayList<>();

        for (LocalDate date = from; !date.isAfter(to); date = date.plusDays(1)) {
            LocalDate slotDate = date;
            List<DoctorAvailability> windows = availabilityRepository
                    .findByDoctorProfile_IdAndDayOfWeekAndEnabledTrueOrderByStartTimeAsc(
                            doctorProfileId, slotDate.getDayOfWeek());
            windows = windows.stream()
                    .filter(window -> window.getAvailableDate() == null
                            || window.getAvailableDate().equals(slotDate))
                    .toList();
            for (DoctorAvailability window : windows) {
                int durationMinutes = window.getSlotDurationMinutes();
                LocalDateTime windowEnd = LocalDateTime.of(date, window.getEndTime());
                for (LocalDateTime slotStart = LocalDateTime.of(date, window.getStartTime());
                     !slotStart.plusMinutes(durationMinutes).isAfter(windowEnd);
                     slotStart = slotStart.plusMinutes(durationMinutes)) {
                    LocalDateTime slotEnd = slotStart.plusMinutes(durationMinutes);
                    LocalDateTime candidateStart = slotStart;
                    boolean isBooked = bookedAppointments.stream().anyMatch(appointment ->
                            candidateStart.isBefore(appointment.getEndAt())
                                    && slotEnd.isAfter(appointment.getStartAt()));
                    if (slotStart.isAfter(now) && !isBooked) {
                        slots.add(new ApiDtos.AppointmentSlotView(slotStart, slotEnd));
                    }
                }
            }
        }
        return slots;
    }

    @Transactional
    public ApiDtos.AppointmentView reschedule(String email, UUID appointmentId, ApiDtos.RescheduleRequest request) {
        User patient = requireUser(email, Role.PATIENT);
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .filter(item -> item.getPatient().getId().equals(patient.getId()))
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found"));
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED) {
            throw new IllegalArgumentException("Only scheduled appointments can be rescheduled");
        }
        DoctorProfile doctorProfile = doctorProfileRepository.findByUserIdForUpdate(appointment.getDoctor().getId())
                .filter(DoctorProfile::isAcceptingAppointments)
                .orElseThrow(() -> new IllegalArgumentException("Doctor is not accepting appointments"));
        LocalDateTime newEndAt = validateSlot(doctorProfile, request.startAt());
        if (appointmentRepository.existsByDoctor_IdAndStatusAndStartAtLessThanAndEndAtGreaterThanAndIdNot(
                appointment.getDoctor().getId(), AppointmentStatus.SCHEDULED, newEndAt, request.startAt(), appointmentId)) {
            throw new IllegalArgumentException("The selected appointment time is already booked");
        }
        appointment.setStartAt(request.startAt());
        appointment.setEndAt(newEndAt);
        appointment.setUpdatedAt(LocalDateTime.now());
        return toView(appointmentRepository.save(appointment));
    }

    @Transactional
    public ApiDtos.AppointmentView cancel(String email, UUID appointmentId) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found"));
        boolean participant = appointment.getPatient().getId().equals(user.getId())
                || appointment.getDoctor().getId().equals(user.getId());
        if (!participant) {
            throw new IllegalArgumentException("You may only cancel your own appointments");
        }
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED) {
            throw new IllegalArgumentException("Only scheduled appointments can be cancelled");
        }
        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointment.setUpdatedAt(LocalDateTime.now());
        return toView(appointmentRepository.save(appointment));
    }

    private LocalDateTime validateSlot(DoctorProfile doctorProfile, LocalDateTime startAt) {
        if (!startAt.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Appointment must be in the future");
        }
        if (startAt.getSecond() != 0 || startAt.getNano() != 0) {
            throw new IllegalArgumentException("Appointment time must be on a whole minute");
        }
        List<DoctorAvailability> windows = availabilityRepository
                .findByDoctorProfile_IdAndDayOfWeekAndEnabledTrueOrderByStartTimeAsc(
                        doctorProfile.getId(), startAt.getDayOfWeek());
        for (DoctorAvailability window : windows) {
            if (window.getAvailableDate() != null
                    && !window.getAvailableDate().equals(startAt.toLocalDate())) {
                continue;
            }
            long offset = Duration.between(window.getStartTime(), startAt.toLocalTime()).toMinutes();
            if (offset >= 0 && offset % window.getSlotDurationMinutes() == 0) {
                LocalDateTime endAt = startAt.plusMinutes(window.getSlotDurationMinutes());
                if (!startAt.toLocalTime().isBefore(window.getStartTime())
                        && !endAt.toLocalTime().isAfter(window.getEndTime())
                        && endAt.toLocalDate().equals(startAt.toLocalDate())) {
                    return endAt;
                }
            }
        }
        throw new IllegalArgumentException("The selected time is outside the doctor's available slots");
    }

    private User requireUser(String email, Role role) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (user.getRole() != role) {
            throw new IllegalArgumentException("This operation is not available for your account");
        }
        return user;
    }

    private ApiDtos.AppointmentView toView(Appointment appointment) {
        return new ApiDtos.AppointmentView(appointment.getId(), appointment.getPatient().getId(),
                appointment.getPatient().getFullName(), appointment.getDoctor().getId(),
                appointment.getDoctor().getFullName(), appointment.getStartAt(), appointment.getEndAt(),
                appointment.getReason(), appointment.getStatus().name(), appointment.getCreatedAt());
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}