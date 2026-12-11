export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN'

export interface AuthUser {
  token: string
  userId: string
  fullName: string
  email: string
  role: Role
}

export interface Doctor {
  id: string
  userId: string
  fullName: string
  email: string
  phoneNumber: string | null
  specialization: string
  qualifications: string
  licenseNumber: string
  biography: string | null
  consultationFee: number | null
  yearsOfExperience: number | null
  acceptingAppointments: boolean
}

export interface AppointmentSlot {
  startAt: string
  endAt: string
}

export interface Appointment {
  id: string
  patientId: string
  patientName: string
  doctorId: string
  doctorName: string
  startAt: string
  endAt: string
  reason: string | null
  status: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED'
  createdAt: string
}

export interface Medication {
  id?: string
  medicationName: string
  dosage: string
  frequency: string
  duration: string
  instructions: string | null
}

export interface Prescription {
  id: string
  instructions: string | null
  issuedAt: string
  medications: Medication[]
}

export interface MedicalRecord {
  id: string
  appointmentId: string
  patientId: string
  patientName: string
  doctorId: string
  doctorName: string
  diagnosis: string
  notes: string | null
  reportReference: string | null
  createdAt: string
  prescription: Prescription | null
}

export interface Availability {
  id: string
  doctorProfileId: string
  dayOfWeek: string
  availableDate: string | null
  startTime: string
  endTime: string
  slotDurationMinutes: number
  enabled: boolean
}

export interface AdminUser {
  id: string
  fullName: string
  email: string
  phoneNumber: string | null
  role: Role
  enabled: boolean
  createdAt: string
}

export interface PatientProfile {
  id: string; userId: string; fullName: string; email: string; phoneNumber: string | null
  dateOfBirth: string | null; gender: string | null; address: string | null; bloodGroup: string | null
  allergies: string | null; age: number | null; heightCm: number | null; weightKg: number | null
  existingConditions: string | null; chronicDiseases: string | null; surgeries: string | null
  currentlyTakingMedications: boolean | null; currentMedications: string | null
  medicationDosageFrequency: string | null; smokes: boolean | null
  emergencyContactName: string | null; emergencyContactPhone: string | null
}
