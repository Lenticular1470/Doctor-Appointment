
package com.hospital.app.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Past;

import java.time.LocalDate;

public class RegisterRequest {

    @NotBlank(message = "Full name is required")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must contain at least 8 characters")
    private String password;

    private String phoneNumber;

    @Past private LocalDate dateOfBirth;
    @Size(max = 500) private String address;
    @Min(0) @Max(130) private Integer age;
    @Size(max = 50) private String gender;
    @Size(max = 20) private String bloodGroup;
    @Min(1) @Max(300) private Double heightCm;
    @Min(1) @Max(500) private Double weightKg;
    @Size(max = 2000) private String existingConditions;
    @Size(max = 2000) private String chronicDiseases;
    @Size(max = 2000) private String surgeries;
    private Boolean currentlyTakingMedications;
    @Size(max = 3000) private String currentMedications;
    @Size(max = 2000) private String medicationDosageFrequency;
    @Size(max = 2000) private String allergies;
    private Boolean smokes;
    @Size(max = 150) private String emergencyContactName;
    @Size(max = 40) private String emergencyContactPhone;

    public RegisterRequest() {
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public Integer getAge() { return age; }
    public void setAge(Integer age) { this.age = age; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public String getBloodGroup() { return bloodGroup; }
    public void setBloodGroup(String bloodGroup) { this.bloodGroup = bloodGroup; }
    public Double getHeightCm() { return heightCm; }
    public void setHeightCm(Double heightCm) { this.heightCm = heightCm; }
    public Double getWeightKg() { return weightKg; }
    public void setWeightKg(Double weightKg) { this.weightKg = weightKg; }
    public String getExistingConditions() { return existingConditions; }
    public void setExistingConditions(String value) { this.existingConditions = value; }
    public String getChronicDiseases() { return chronicDiseases; }
    public void setChronicDiseases(String value) { this.chronicDiseases = value; }
    public String getSurgeries() { return surgeries; }
    public void setSurgeries(String value) { this.surgeries = value; }
    public Boolean getCurrentlyTakingMedications() { return currentlyTakingMedications; }
    public void setCurrentlyTakingMedications(Boolean value) { this.currentlyTakingMedications = value; }
    public String getCurrentMedications() { return currentMedications; }
    public void setCurrentMedications(String value) { this.currentMedications = value; }
    public String getMedicationDosageFrequency() { return medicationDosageFrequency; }
    public void setMedicationDosageFrequency(String value) { this.medicationDosageFrequency = value; }
    public String getAllergies() { return allergies; }
    public void setAllergies(String allergies) { this.allergies = allergies; }
    public Boolean getSmokes() { return smokes; }
    public void setSmokes(Boolean smokes) { this.smokes = smokes; }
    public String getEmergencyContactName() { return emergencyContactName; }
    public void setEmergencyContactName(String emergencyContactName) { this.emergencyContactName = emergencyContactName; }
    public String getEmergencyContactPhone() { return emergencyContactPhone; }
    public void setEmergencyContactPhone(String emergencyContactPhone) { this.emergencyContactPhone = emergencyContactPhone; }
}
