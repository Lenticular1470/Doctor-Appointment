package com.hospital.app.enums;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

public final class DoctorSpecialization {

    private static final Set<String> VALUES = Arrays.stream(new String[]{
            "Allergy and Immunology",
            "Anesthesiology",
            "Cardiology",
            "Cardiothoracic Surgery",
            "Clinical Genetics",
            "Dermatology",
            "Emergency Medicine",
            "Endocrinology",
            "Family Medicine",
            "Gastroenterology",
            "Geriatrics",
            "Hematology",
            "Hepatology",
            "Infectious Disease",
            "Internal Medicine",
            "Medical Oncology",
            "Nephrology",
            "Neurology",
            "Neurosurgery",
            "Nuclear Medicine",
            "Obstetrics and Gynecology",
            "Ophthalmology",
            "Orthopedic Surgery",
            "Otolaryngology (ENT)",
            "Pain Medicine",
            "Pathology",
            "Pediatrics",
            "Physical Medicine and Rehabilitation",
            "Plastic Surgery",
            "Psychiatry",
            "Pulmonology",
            "Radiation Oncology",
            "Radiology",
            "Rheumatology",
            "Sports Medicine",
            "Thoracic Surgery",
            "Trauma Surgery",
            "Urology",
            "Vascular Surgery"
    }).collect(Collectors.toUnmodifiableSet());

    private DoctorSpecialization() {
    }

    public static void validate(String specialization) {
        if (!VALUES.contains(specialization)) {
            throw new IllegalArgumentException("Select a valid doctor specialization");
        }
    }
}
