package com.hospital.app.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "patient_profiles")
@Getter
@Setter
@NoArgsConstructor
public class PatientProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    private LocalDate dateOfBirth;

    private String gender;

    @Column(length = 500)
    private String address;

    private String bloodGroup;

    private Integer age;

    private Double heightCm;

    private Double weightKg;

    @Column(length = 2000)
    private String existingConditions;

    @Column(length = 2000)
    private String chronicDiseases;

    @Column(length = 2000)
    private String surgeries;

    private Boolean currentlyTakingMedications;

    @Column(length = 3000)
    private String currentMedications;

    @Column(length = 2000)
    private String medicationDosageFrequency;

    private Boolean smokes;

    @Column(length = 2000)
    private String allergies;

    private String emergencyContactName;

    private String emergencyContactPhone;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
