import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { api } from './api'
import type {
  AdminUser,
  Appointment,
  AppointmentSlot,
  AuthUser,
  Doctor,
  Medication,
  MedicalRecord,
  PatientProfile,
} from './types'
import './App.css'

const sessionKey = 'medical-appointment-session'
const doctorSpecializations = [
  'Allergy and Immunology',
  'Anesthesiology',
  'Cardiology',
  'Cardiothoracic Surgery',
  'Clinical Genetics',
  'Dermatology',
  'Emergency Medicine',
  'Endocrinology',
  'Family Medicine',
  'Gastroenterology',
  'Geriatrics',
  'Hematology',
  'Hepatology',
  'Infectious Disease',
  'Internal Medicine',
  'Medical Oncology',
  'Nephrology',
  'Neurology',
  'Neurosurgery',
  'Nuclear Medicine',
  'Obstetrics and Gynecology',
  'Ophthalmology',
  'Orthopedic Surgery',
  'Otolaryngology (ENT)',
  'Pain Medicine',
  'Pathology',
  'Pediatrics',
  'Physical Medicine and Rehabilitation',
  'Plastic Surgery',
  'Psychiatry',
  'Pulmonology',
  'Radiation Oncology',
  'Radiology',
  'Rheumatology',
  'Sports Medicine',
  'Thoracic Surgery',
  'Trauma Surgery',
  'Urology',
  'Vascular Surgery',
] as const

function readSession(): AuthUser | null {
  try {
    const saved = sessionStorage.getItem(sessionKey)
    return saved ? JSON.parse(saved) as AuthUser : null
  } catch {
    return null
  }
}

function localDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function shortDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function dayLabel(day: string) {
  return day.charAt(0) + day.slice(1).toLowerCase()
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function App() {
  const [session, setSession] = useState<AuthUser | null>(readSession)

  function signIn(user: AuthUser) {
    sessionStorage.setItem(sessionKey, JSON.stringify(user))
    setSession(user)
  }

  function signOut() {
    sessionStorage.removeItem(sessionKey)
    setSession(null)
  }

  if (!session) return <AuthScreen onSignIn={signIn} />
  if (session.role === 'PATIENT') return <PatientPortal user={session} onSignOut={signOut} />
  if (session.role === 'DOCTOR') return <DoctorPortal user={session} onSignOut={signOut} />
  return <AdminPortal user={session} onSignOut={signOut} />
}

function AuthScreen({ onSignIn }: { onSignIn: (user: AuthUser) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') || '').trim()
    const password = String(data.get('password') || '')

    try {
      if (mode === 'signup') {
        await api.register({
          fullName: String(data.get('fullName') || '').trim(),
          email,
          password,
          phoneNumber: String(data.get('phoneNumber') || '').trim(),
          dateOfBirth: String(data.get('dateOfBirth') || '') || null,
          address: String(data.get('address') || '').trim(),
          age: Number(data.get('age')),
          gender: String(data.get('gender') || ''), bloodGroup: String(data.get('bloodGroup') || ''),
          heightCm: Number(data.get('heightCm')), weightKg: Number(data.get('weightKg')),
          existingConditions: String(data.get('existingConditions') || ''), chronicDiseases: String(data.get('chronicDiseases') || ''),
          surgeries: String(data.get('surgeries') || ''),
          currentlyTakingMedications: data.get('currentlyTakingMedications') === 'yes',
          currentMedications: String(data.get('currentMedications') || ''),
          medicationDosageFrequency: String(data.get('medicationDosageFrequency') || ''),
          allergies: String(data.get('allergies') || ''),
          smokes: data.get('smokes') === 'prefer-not' ? null : data.get('smokes') === 'yes',
          emergencyContactName: String(data.get('emergencyContactName') || '').trim(),
          emergencyContactPhone: String(data.get('emergencyContactPhone') || '').trim(),
        })
      }
      onSignIn(await api.login(email, password))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-lockup"><span className="brand-mark">+</span><span>care<span className="brand-light">path</span></span></div>
        <div className="auth-story">
          <span className="eyebrow light-eyebrow">YOUR HEALTH, IN GOOD HANDS</span>
          <h1>Care that fits<br />your life.</h1>
          <p>Find the right specialist, book a time that works, and keep your care journey in one place.</p>
          <div className="story-points">
            <span><i>✓</i> Trusted specialists</span>
            <span><i>✓</i> Simple online booking</span>
            <span><i>✓</i> Your records, always close</span>
          </div>
        </div>
        <div className="auth-footer">A more thoughtful way to manage your health.</div>
      </section>
      <section className="auth-main">
        <div className="auth-form-wrap">
          <div className="mobile-brand brand-lockup"><span className="brand-mark">+</span><span>care<span className="brand-light">path</span></span></div>
          <span className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
          <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your patient account'}</h2>
          <p className="muted">{mode === 'login' ? 'Enter your details to continue your care.' : 'Your care journey starts with a few details.'}</p>
          <form className="stack-form auth-form" onSubmit={submit}>
            {mode === 'signup' && (
              <>
                <label>Full name<input name="fullName" autoComplete="name" required maxLength={150} placeholder="Jordan Lee" /></label>
                <label>Contact number<input name="phoneNumber" autoComplete="tel" required placeholder="+1 555 0100" /></label>
                <div className="form-divider"><span>Basic health information</span></div>
                <div className="form-grid two">
                  <label>Date of birth<input name="dateOfBirth" type="date" max={new Date().toISOString().slice(0, 10)} /></label>
                  <label>Age<input name="age" type="number" min="0" max="130" required /></label>
                </div>
                <label>Address<textarea name="address" rows={2} maxLength={500} placeholder="Home address" /></label>
                <div className="form-grid two">
                  <label>Gender<select name="gender" required defaultValue=""><option value="" disabled>Select</option><option>Female</option><option>Male</option><option>Non-binary</option><option>Prefer not to say</option></select></label>
                  <label>Emergency contact name<input name="emergencyContactName" maxLength={150} /></label>
                </div>
                <div className="form-grid three">
                  <label>Blood group<select name="bloodGroup" required defaultValue=""><option value="" disabled>Select</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown'].map((v) => <option key={v}>{v}</option>)}</select></label>
                  <label>Height (cm)<input name="heightCm" type="number" min="1" max="300" step="0.1" required /></label>
                  <label>Weight (kg)<input name="weightKg" type="number" min="1" max="500" step="0.1" required /></label>
                </div>
                <div className="form-divider"><span>Medical history</span></div>
                <label>Existing medical conditions<textarea name="existingConditions" rows={2} placeholder="List conditions, or enter None" /></label>
                <label>Chronic diseases<textarea name="chronicDiseases" rows={2} placeholder="List diagnoses, or enter None" /></label>
                <label>Previous surgeries<textarea name="surgeries" rows={2} placeholder="List surgeries, or enter None" /></label>
                <label>Allergies<textarea name="allergies" rows={2} placeholder="List allergies, or enter None" /></label>
                <label>Currently taking medication?<select name="currentlyTakingMedications" defaultValue="no"><option value="no">No</option><option value="yes">Yes</option></select></label>
                <label>Current medicines<textarea name="currentMedications" rows={2} placeholder="Medicine names, or enter None" /></label>
                <label>Dosage and frequency<textarea name="medicationDosageFrequency" rows={2} /></label>
                <label>Do you smoke?<select name="smokes" defaultValue="no"><option value="no">No</option><option value="yes">Yes</option><option value="prefer-not">Prefer not to say</option></select></label>
                <label>Emergency contact phone<input name="emergencyContactPhone" type="tel" maxLength={40} /></label>
              </>
            )}
            <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
            <label>Password<input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required placeholder="At least 8 characters" /></label>
            {error && <div className="alert error-alert" role="alert">{error}</div>}
            <button className="button primary wide" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              {!busy && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <p className="auth-switch">
            {mode === 'login' ? 'New to Carepath?' : 'Already have an account?'}
            {' '}<button className="text-button" onClick={() => { setError(''); setMode(mode === 'login' ? 'signup' : 'login') }}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
          <p className="role-note">Patient accounts can be created here. Doctor accounts are securely set up by an administrator.</p>
        </div>
      </section>
    </main>
  )
}

type PortalProps = {
  user: AuthUser
  onSignOut: () => void
}

type MedicationInput = Omit<Medication, 'id' | 'instructions'> & { instructions: string }

function PortalFrame({
  user,
  onSignOut,
  children,
}: PortalProps & { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand-lockup" href="#" aria-label="Carepath home">
          <span className="brand-mark">+</span><span>care<span className="brand-light">path</span></span>
        </a>
        <div className="topbar-right">
          <span className="topbar-greeting">Good day, <strong>{user.fullName.split(' ')[0]}</strong></span>
          <div className="avatar">{initials(user.fullName)}</div>
          <button className="button quiet-button signout-button" onClick={onSignOut}>Sign out</button>
        </div>
      </header>
      {children}
    </div>
  )
}

function SectionNav({
  items,
  active,
  onChange,
}: {
  items: { id: string; label: string; icon: string }[]
  active: string
  onChange: (id: string) => void
}) {
  return (
    <nav className="section-nav" aria-label="Dashboard">
      {items.map((item) => (
        <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} onClick={() => onChange(item.id)}>
          <span className="nav-icon">{item.icon}</span>{item.label}
        </button>
      ))}
    </nav>
  )
}

function PageHeading({ eyebrow, title, description, action }: {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>
      {action}
    </div>
  )
}

function PatientPortal({ user, onSignOut }: PortalProps) {
  const [section, setSection] = useState('overview')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [profile, setProfile] = useState<PatientProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const nav = [
    { id: 'overview', label: 'Overview', icon: '⌂' },
    { id: 'doctors', label: 'Find a doctor', icon: '⌕' },
    { id: 'appointments', label: 'Appointments', icon: '▦' },
    { id: 'profile', label: 'Health profile', icon: '◉' },
    { id: 'records', label: 'Health records', icon: '▤' },
  ]

  useEffect(() => {
    if (section !== 'appointments' && section !== 'overview') return
    api.appointments(user.token, 'PATIENT')
      .then(setAppointments)
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load appointments'))
      .finally(() => setLoading(false))
  }, [user.token, section, refresh])

  useEffect(() => {
    if (section !== 'records') return
    api.patientRecords(user.token)
      .then(setRecords)
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load health records'))
      .finally(() => setLoading(false))
  }, [user.token, section, refresh])

  useEffect(() => {
    if (section !== 'profile') return
    api.patientProfile(user.token)
      .then(setProfile)
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load your health profile'))
      .finally(() => setLoading(false))
  }, [user.token, section, refresh])

  async function saveProfile(input: PatientProfile) {
    setError('')
    try {
      const saved = await api.savePatientProfile(user.token, input)
      setProfile(saved)
      setNotice('Health profile updated. Your doctors can now see the latest information.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update your health profile')
    }
  }

  async function cancel(appointmentId: string) {
    setError('')
    try {
      await api.cancelAppointment(user.token, appointmentId)
      setLoading(true)
      setNotice('Your appointment has been cancelled.')
      setRefresh((value) => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not cancel the appointment')
    }
  }

  function navigate(next: string) {
    setSection(next)
    setError('')
    if (next !== section) setNotice('')
    if (next === 'appointments' || next === 'overview' || next === 'records' || next === 'profile') {
      if (next !== section) setLoading(true)
    }
  }

  return (
    <PortalFrame user={user} onSignOut={onSignOut}>
      <SectionNav items={nav} active={section} onChange={navigate} />
      <main className="content">
        {notice && <div className="alert success-alert">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
        {error && <div className="alert error-alert" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
        {section === 'overview' && (
          <PatientOverview
            appointments={appointments}
            onNavigate={navigate}
            loading={loading}
          />
        )}
        {section === 'doctors' && (
          <DoctorDirectory
            user={user}
            onBooked={(appointment) => {
              setAppointments((current) => [appointment, ...current])
              navigate('appointments')
              setNotice(`Appointment confirmed for ${shortDateTime(appointment.startAt)}.`)
            }}
            onError={setError}
          />
        )}
        {section === 'appointments' && (
          <AppointmentsPage appointments={appointments} loading={loading} onCancel={cancel} />
        )}
        {section === 'profile' && (
          <PatientProfilePage profile={profile} loading={loading} onSave={saveProfile} />
        )}
        {section === 'records' && <RecordsPage records={records} loading={loading} />}
      </main>
    </PortalFrame>
  )
}

function PatientOverview({
  appointments,
  onNavigate,
  loading,
}: {
  appointments: Appointment[]
  onNavigate: (section: string) => void
  loading: boolean
}) {
  const upcoming = appointments.filter((item) => item.status === 'SCHEDULED' && new Date(item.startAt) > new Date())
  const next = [...upcoming].sort((a, b) => a.startAt.localeCompare(b.startAt))[0]
  return (
    <>
      <div className="welcome-banner">
        <div><span className="eyebrow light-eyebrow">PATIENT PORTAL</span><h1>Your health journey,<br />all in one place.</h1><p>Book trusted care and keep track of every step.</p></div>
        <div className="banner-art" aria-hidden="true"><div className="art-ring"><span>+</span></div><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /></div>
        <button className="button white-button" onClick={() => onNavigate('doctors')}>Find a doctor <span>→</span></button>
      </div>
      <div className="metric-grid">
        <Metric label="Upcoming visits" value={loading ? '…' : String(upcoming.length)} icon="▦" tone="blue" />
        <Metric label="Health records" value="View records" icon="▤" tone="green" onClick={() => onNavigate('records')} />
        <Metric label="Your care team" value="Explore doctors" icon="♡" tone="peach" onClick={() => onNavigate('doctors')} />
      </div>
      <section className="panel next-visit-panel">
        <div className="panel-heading"><div><span className="eyebrow">UP NEXT</span><h2>Your next visit</h2></div><button className="text-button" onClick={() => onNavigate('appointments')}>All appointments →</button></div>
        {next ? (
          <div className="next-visit">
            <div className="date-tile"><strong>{new Date(next.startAt).toLocaleDateString(undefined, { day: '2-digit' })}</strong><span>{new Date(next.startAt).toLocaleDateString(undefined, { month: 'short' })}</span></div>
            <div className="visit-copy"><strong>Dr. {next.doctorName}</strong><span>{shortDateTime(next.startAt)} · {next.reason || 'General consultation'}</span></div>
            <span className="status-pill scheduled">Confirmed</span>
          </div>
        ) : <EmptyState title="No upcoming visits" text="Find a doctor and choose an open time that works for you." action="Browse doctors" onClick={() => onNavigate('doctors')} />}
      </section>
    </>
  )
}

function Metric({ label, value, icon, tone, onClick }: {
  label: string
  value: string
  icon: string
  tone: string
  onClick?: () => void
}) {
  return (
    <button className={`metric-card ${onClick ? 'clickable' : ''}`} onClick={onClick} disabled={!onClick}>
      <span className={`metric-icon ${tone}`}>{icon}</span><span className="metric-label">{label}</span><strong>{value}</strong>
    </button>
  )
}

function DoctorDirectory({
  user,
  onBooked,
  onError,
}: {
  user: AuthUser
  onBooked: (appointment: Appointment) => void
  onError: (message: string) => void
}) {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [selected, setSelected] = useState<Doctor | null>(null)
  const [slots, setSlots] = useState<AppointmentSlot[]>([])
  const [selectedDay, setSelectedDay] = useState('')
  const [search, setSearch] = useState('')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [booking, setBooking] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<AppointmentSlot | null>(null)

  useEffect(() => {
    api.doctors()
      .then(setDoctors)
      .catch((reason) => onError(reason instanceof Error ? reason.message : 'Could not load doctors'))
      .finally(() => setLoading(false))
  }, [onError])

  useEffect(() => {
    if (!selected) return
    let active = true
    const from = localDate(new Date())
    const throughDate = new Date()
    throughDate.setDate(throughDate.getDate() + 30)
    api.doctorSlots(selected.id, from, localDate(throughDate))
      .then((items) => {
        if (!active) return
        setSlots(items)
        const firstDay = items[0]?.startAt.slice(0, 10) || ''
        setSelectedDay(firstDay)
      })
      .catch((reason) => {
        if (active) onError(reason instanceof Error ? reason.message : 'Could not load appointment times')
      })
      .finally(() => {
        if (active) setSlotsLoading(false)
      })
    return () => { active = false }
  }, [selected, onError])

  const filteredDoctors = useMemo(() => {
    const value = search.trim().toLowerCase()
    return doctors.filter((doctor) => !value
      || doctor.fullName.toLowerCase().includes(value)
      || doctor.specialization.toLowerCase().includes(value))
  }, [doctors, search])

  const availableDays = [...new Set(slots.map((slot) => slot.startAt.slice(0, 10)))]
  const daySlots = slots.filter((slot) => slot.startAt.slice(0, 10) === selectedDay)

  function selectDoctor(doctor: Doctor) {
    setSlotsLoading(true)
    setSlots([])
    setSelectedSlot(null)
    setSelected(doctor)
  }

  async function book() {
    if (!selected || !selectedSlot) return
    setBooking(true)
    onError('')
    try {
      const appointment = await api.bookAppointment(
        user.token,
        selected.id,
        selectedSlot.startAt,
        reason.trim(),
      )
      onBooked(appointment)
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : 'This time may have just been booked. Refresh and choose another slot.')
    } finally {
      setBooking(false)
    }
  }

  return (
    <>
      <PageHeading eyebrow="CARE DIRECTORY" title="Find your doctor" description="Choose a specialist and see their live appointment times." />
      <div className="directory-layout">
        <section className="doctor-list-column">
          <label className="search-field"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by doctor or specialty" aria-label="Search doctors" /></label>
          {loading && <LoadingState />}
          {!loading && filteredDoctors.length === 0 && <EmptyState title="No doctors found" text="Try another name or specialty." />}
          <div className="doctor-list">
            {filteredDoctors.map((doctor) => (
              <button key={doctor.id} className={`doctor-card ${selected?.id === doctor.id ? 'selected' : ''}`} onClick={() => selectDoctor(doctor)}>
                <span className="doctor-avatar">{initials(doctor.fullName)}</span>
                <span className="doctor-main"><strong>Dr. {doctor.fullName}</strong><span>{doctor.specialization}</span><small>{doctor.qualifications}</small></span>
                <span className="doctor-arrow">→</span>
              </button>
            ))}
          </div>
        </section>
        <section className="panel slot-panel">
          {!selected ? (
            <div className="selection-prompt"><span className="prompt-icon">♧</span><h2>Choose a specialist</h2><p>Select a doctor to view their available dates and times.</p></div>
          ) : (
            <>
              <div className="selected-doctor">
                <span className="doctor-avatar large">{initials(selected.fullName)}</span>
                <div><span className="eyebrow">SPECIALIST</span><h2>Dr. {selected.fullName}</h2><p>{selected.specialization} · {selected.yearsOfExperience ?? '—'} years experience</p></div>
              </div>
              {selected.biography && <p className="doctor-bio">{selected.biography}</p>}
              <div className="slot-divider" />
              <div className="panel-heading slot-heading"><div><span className="eyebrow">NEXT 31 DAYS</span><h3>Choose a date</h3></div><span className="availability-label"><i /> Live availability</span></div>
              {slotsLoading ? <LoadingState /> : availableDays.length ? (
                <>
                  <div className="date-picker" role="group" aria-label="Available dates">
                    {availableDays.map((day) => {
                      const date = new Date(`${day}T12:00:00`)
                      return <button key={day} className={`date-option ${selectedDay === day ? 'active' : ''}`} onClick={() => { setSelectedDay(day); setSelectedSlot(null) }}>
                        <span>{date.toLocaleDateString(undefined, { weekday: 'short' })}</span><strong>{date.getDate()}</strong><small>{date.toLocaleDateString(undefined, { month: 'short' })}</small>
                      </button>
                    })}
                  </div>
                  <h3 className="time-label">Available times</h3>
                  <div className="time-slots">
                    {daySlots.map((slot) => <button key={slot.startAt} className={`time-slot ${selectedSlot?.startAt === slot.startAt ? 'active' : ''}`} onClick={() => setSelectedSlot(slot)}>
                      {new Date(slot.startAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                    </button>)}
                  </div>
                  {selectedSlot && (
                    <div className="booking-confirm">
                      <label className="compact-label">Reason for visit <span className="optional">(optional)</span><input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} placeholder="e.g. Routine check-up" /></label>
                      <div className="booking-summary"><span><strong>{shortDateTime(selectedSlot.startAt)}</strong><small>Appointment time</small></span>
                        <button className="button primary" disabled={booking} onClick={book}>{booking ? 'Booking…' : 'Confirm appointment'}</button>
                      </div>
                    </div>
                  )}
                </>
              ) : <EmptyState title="No open times right now" text="This doctor has no available appointments in the next 31 days." />}
            </>
          )}
        </section>
      </div>
    </>
  )
}

function AppointmentsPage({
  appointments,
  loading,
  onCancel,
}: {
  appointments: Appointment[]
  loading: boolean
  onCancel: (id: string) => void
}) {
  return (
    <>
      <PageHeading eyebrow="YOUR SCHEDULE" title="Appointments" description="Your upcoming and past visits, all together." />
      {loading ? <LoadingState /> : appointments.length ? (
        <div className="appointment-list">
          {appointments.map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} onCancel={onCancel} />)}
        </div>
      ) : <EmptyState title="No appointments yet" text="When you book a visit, it will appear here." />}
    </>
  )
}

function AppointmentCard({ appointment, onCancel }: { appointment: Appointment; onCancel?: (id: string) => void }) {
  return (
    <article className="panel appointment-card">
      <div className="date-tile"><strong>{new Date(appointment.startAt).toLocaleDateString(undefined, { day: '2-digit' })}</strong><span>{new Date(appointment.startAt).toLocaleDateString(undefined, { month: 'short' })}</span></div>
      <div className="appointment-info"><span className="eyebrow">{shortDateTime(appointment.startAt)}</span><h3>{appointment.doctorName.startsWith('Dr.') ? appointment.doctorName : `Dr. ${appointment.doctorName}`}</h3><p>{appointment.reason || 'General consultation'}</p></div>
      <div className="appointment-actions"><span className={`status-pill ${appointment.status.toLowerCase()}`}>{appointment.status.toLowerCase()}</span>
        {onCancel && appointment.status === 'SCHEDULED' && <button className="text-button danger-text" onClick={() => onCancel(appointment.id)}>Cancel</button>}
      </div>
    </article>
  )
}

function PatientProfilePage({
  profile,
  loading,
  onSave,
}: {
  profile: PatientProfile | null
  loading: boolean
  onSave: (profile: PatientProfile) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile) return
    const data = new FormData(event.currentTarget)
    setSaving(true)
    await onSave({
      ...profile,
      dateOfBirth: String(data.get('dateOfBirth') || '') || null,
      gender: String(data.get('gender') || ''),
      address: String(data.get('address') || ''),
      bloodGroup: String(data.get('bloodGroup') || ''),
      allergies: String(data.get('allergies') || ''),
      age: data.get('age') === '' ? null : Number(data.get('age')),
      heightCm: data.get('heightCm') === '' ? null : Number(data.get('heightCm')),
      weightKg: data.get('weightKg') === '' ? null : Number(data.get('weightKg')),
      existingConditions: String(data.get('existingConditions') || ''),
      chronicDiseases: String(data.get('chronicDiseases') || ''),
      surgeries: String(data.get('surgeries') || ''),
      currentlyTakingMedications: data.get('currentlyTakingMedications') === 'yes',
      currentMedications: String(data.get('currentMedications') || ''),
      medicationDosageFrequency: String(data.get('medicationDosageFrequency') || ''),
      smokes: data.get('smokes') === 'prefer-not' ? null : data.get('smokes') === 'yes',
      emergencyContactName: String(data.get('emergencyContactName') || ''),
      emergencyContactPhone: String(data.get('emergencyContactPhone') || ''),
    })
    setSaving(false)
  }

  if (loading) return <><PageHeading eyebrow="PERSONAL HEALTH" title="Health profile" description="Keep the information shared with your doctors accurate and up to date." /><LoadingState /></>
  if (!profile) return <><PageHeading eyebrow="PERSONAL HEALTH" title="Health profile" description="Keep the information shared with your doctors accurate and up to date." /><EmptyState title="Profile unavailable" text="Please refresh and try again." /></>

  const completionFields = [
    profile.dateOfBirth, profile.gender, profile.address, profile.bloodGroup, profile.age,
    profile.heightCm, profile.weightKg, profile.emergencyContactName, profile.emergencyContactPhone,
  ]
  const completion = Math.round((completionFields.filter((value) => value !== null && value !== '').length / completionFields.length) * 100)

  return (
    <>
      <PageHeading eyebrow="PERSONAL HEALTH" title="Health profile" description="Update the information available to doctors when they prepare for your appointments." />
      <div className="profile-layout">
        <article className="panel">
          <form className="stack-form" onSubmit={submit}>
            <div className="profile-edit-grid">
              <label>Date of birth<input name="dateOfBirth" type="date" defaultValue={profile.dateOfBirth || ''} max={new Date().toISOString().slice(0, 10)} /></label>
              <label>Age<input name="age" type="number" min="0" max="130" defaultValue={profile.age ?? ''} /></label>
              <label>Gender<select name="gender" defaultValue={profile.gender || ''}><option value="">Select</option><option>Female</option><option>Male</option><option>Non-binary</option><option>Prefer not to say</option></select></label>
              <label>Blood group<select name="bloodGroup" defaultValue={profile.bloodGroup || ''}><option value="">Select</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown'].map((value) => <option key={value}>{value}</option>)}</select></label>
              <label>Height (cm)<input name="heightCm" type="number" min="1" max="300" step="0.1" defaultValue={profile.heightCm ?? ''} /></label>
              <label>Weight (kg)<input name="weightKg" type="number" min="1" max="500" step="0.1" defaultValue={profile.weightKg ?? ''} /></label>
              <label className="full-width">Address<textarea name="address" rows={2} maxLength={500} defaultValue={profile.address || ''} /></label>
            </div>
            <div className="form-divider"><span>Medical history</span></div>
            <label>Existing medical conditions<textarea name="existingConditions" rows={2} maxLength={2000} defaultValue={profile.existingConditions || ''} /></label>
            <label>Chronic diseases<textarea name="chronicDiseases" rows={2} maxLength={2000} defaultValue={profile.chronicDiseases || ''} /></label>
            <label>Previous surgeries<textarea name="surgeries" rows={2} maxLength={2000} defaultValue={profile.surgeries || ''} /></label>
            <label>Allergies<textarea name="allergies" rows={2} maxLength={2000} defaultValue={profile.allergies || ''} /></label>
            <div className="profile-edit-grid">
              <label>Currently taking medication?<select name="currentlyTakingMedications" defaultValue={profile.currentlyTakingMedications ? 'yes' : 'no'}><option value="no">No</option><option value="yes">Yes</option></select></label>
              <label>Do you smoke?<select name="smokes" defaultValue={profile.smokes === null ? 'prefer-not' : profile.smokes ? 'yes' : 'no'}><option value="no">No</option><option value="yes">Yes</option><option value="prefer-not">Prefer not to say</option></select></label>
              <label className="full-width">Current medicines<textarea name="currentMedications" rows={2} maxLength={3000} defaultValue={profile.currentMedications || ''} /></label>
              <label className="full-width">Dosage and frequency<textarea name="medicationDosageFrequency" rows={2} maxLength={2000} defaultValue={profile.medicationDosageFrequency || ''} /></label>
            </div>
            <div className="form-divider"><span>Emergency contact</span></div>
            <div className="profile-edit-grid">
              <label>Contact name<input name="emergencyContactName" maxLength={150} defaultValue={profile.emergencyContactName || ''} /></label>
              <label>Phone number<input name="emergencyContactPhone" type="tel" maxLength={40} defaultValue={profile.emergencyContactPhone || ''} /></label>
            </div>
            <div className="profile-actions"><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save health profile'}</button></div>
          </form>
        </article>
        <aside className="panel completion-card">
          <span className="eyebrow">PROFILE STATUS</span>
          <h3>{completion}% complete</h3>
          <div className="completion-track"><span style={{ width: `${completion}%` }} /></div>
          <p>Complete profiles help doctors prepare for your visit and respond more safely.</p>
        </aside>
      </div>
    </>
  )
}

function RecordsPage({ records, loading }: { records: MedicalRecord[]; loading: boolean }) {
  return (
    <>
      <PageHeading eyebrow="YOUR CARE HISTORY" title="Health records" description="Consultation notes and prescriptions shared by your doctors." />
      {loading ? <LoadingState /> : records.length ? (
        <div className="record-list">{records.map((record) => <RecordCard key={record.id} record={record} />)}</div>
      ) : <EmptyState title="No records yet" text="Completed consultations and prescriptions will appear here." />}
    </>
  )
}

function RecordCard({ record }: { record: MedicalRecord }) {
  const doctorName = record.doctorName.startsWith('Dr.') ? record.doctorName : `Dr. ${record.doctorName}`
  return (
    <article className="panel record-card">
      <div className="record-top">
        <div>
          <span className="eyebrow">{shortDateTime(record.createdAt)}</span>
          <h3>{record.diagnosis}</h3>
          <p>{doctorName}</p>
        </div>
        <span className="record-icon" aria-hidden="true">▤</span>
      </div>
      {(record.notes || record.reportReference) && (
        <div className="record-details">
          {record.notes && <div><span>Consultation notes</span><p>{record.notes}</p></div>}
          {record.reportReference && <div><span>Report reference</span><p>{record.reportReference}</p></div>}
        </div>
      )}
      {record.prescription && (
        <div className="prescription">
          <div className="prescription-heading"><span aria-hidden="true">✚</span><div><strong>Prescription</strong>{record.prescription.instructions && <small>{record.prescription.instructions}</small>}</div></div>
          {record.prescription.medications.length > 0 && <div className="medication-list">{record.prescription.medications.map((medication, index) => (
            <div className="medication" key={medication.id || `${record.id}-${index}`}>
              <span className="medication-index">{String(index + 1).padStart(2, '0')}</span>
              <div className="medication-main">
                <strong>{medication.medicationName}</strong>
                <span>{medication.dosage} · {medication.frequency}</span>
              </div>
              <div className="medication-duration"><span>Duration</span><strong>{medication.duration}</strong></div>
              {medication.instructions && <small className="medication-instructions">{medication.instructions}</small>}
            </div>
          ))}</div>}
        </div>
      )}
    </article>
  )
}

function DoctorPortal({ user, onSignOut }: PortalProps) {
  const [section, setSection] = useState('overview')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [refresh, setRefresh] = useState(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const nav = [
    { id: 'overview', label: 'Overview', icon: '⌂' },
    { id: 'appointments', label: 'Appointments', icon: '▦' },
    { id: 'availability', label: 'Availability', icon: '◷' },
    { id: 'patients', label: 'Patient records', icon: '▤' },
  ]

  useEffect(() => {
    api.appointments(user.token, 'DOCTOR')
      .then(setAppointments)
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load appointments'))
      .finally(() => setLoading(false))
  }, [user.token, refresh])

  async function complete(appointmentId: string, input: {
    diagnosis: string
    notes: string
    prescriptionInstructions: string
    medications: MedicationInput[]
  }) {
    try {
      await api.completeAppointment(user.token, appointmentId, {
        diagnosis: input.diagnosis,
        notes: input.notes,
        prescriptionInstructions: input.prescriptionInstructions,
        medications: input.medications,
      })
      setLoading(true)
      setNotice('Consultation saved. The patient can now view the medical record and prescription.')
      setRefresh((value) => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not complete the consultation')
    }
  }

  return (
    <PortalFrame user={user} onSignOut={onSignOut}>
      <SectionNav items={nav} active={section} onChange={(next) => { setSection(next); setError(''); setNotice('') }} />
      <main className="content">
        {notice && <div className="alert success-alert">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
        {error && <div className="alert error-alert" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
        {section === 'overview' && <DoctorOverview user={user} appointments={appointments} loading={loading} onNavigate={setSection} />}
        {section === 'appointments' && <DoctorAppointments appointments={appointments} loading={loading} onComplete={complete} />}
        {section === 'availability' && <AvailabilityPage user={user} onNotice={setNotice} onError={setError} />}
        {section === 'patients' && <DoctorPatientRecords user={user} appointments={appointments} loading={loading} />}
      </main>
    </PortalFrame>
  )
}

function DoctorOverview({ user, appointments, loading, onNavigate }: {
  user: AuthUser
  appointments: Appointment[]
  loading: boolean
  onNavigate: (section: string) => void
}) {
  const scheduled = appointments.filter((appointment) =>
    appointment.status === 'SCHEDULED' && new Date(appointment.startAt) > new Date())
  const next = [...scheduled].sort((a, b) => a.startAt.localeCompare(b.startAt))[0]
  return (
    <>
      <div className="welcome-banner doctor-banner">
        <div><span className="eyebrow light-eyebrow">DOCTOR PORTAL</span><h1>Good care begins<br />with a clear view.</h1><p>Manage your schedule and stay close to each patient's progress.</p></div>
        <div className="banner-art doctor-art" aria-hidden="true"><div className="art-ring"><span>+</span></div><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /></div>
        <button className="button white-button" onClick={() => onNavigate('appointments')}>View appointments <span>→</span></button>
      </div>
      <div className="metric-grid">
        <Metric label="Scheduled visits" value={loading ? '…' : String(scheduled.length)} icon="▦" tone="blue" onClick={() => onNavigate('appointments')} />
        <Metric label="Patient records" value="Review records" icon="▤" tone="green" onClick={() => onNavigate('patients')} />
        <Metric label="Weekly hours" value="Manage availability" icon="◷" tone="peach" onClick={() => onNavigate('availability')} />
      </div>
      <section className="panel next-visit-panel">
        <div className="panel-heading"><div><span className="eyebrow">YOUR SCHEDULE</span><h2>Next appointment</h2></div><button className="text-button" onClick={() => onNavigate('appointments')}>See schedule →</button></div>
        {next ? <AppointmentCard appointment={next} /> : <EmptyState title="Your schedule is clear" text="Add availability so patients can book a consultation." action="Set availability" onClick={() => onNavigate('availability')} />}
      </section>
      <p className="portal-welcome">Signed in as <strong>{user.email}</strong></p>
    </>
  )
}

function DoctorAppointments({ appointments, loading, onComplete }: {
  appointments: Appointment[]
  loading: boolean
  onComplete: (id: string, input: {
    diagnosis: string
    notes: string
    prescriptionInstructions: string
    medications: MedicationInput[]
  }) => Promise<void>
}) {
  return (
    <>
      <PageHeading eyebrow="YOUR SCHEDULE" title="Appointments" description="Review visits and record the outcome of each consultation." />
      {loading ? <LoadingState /> : appointments.length ? (
        <div className="appointment-list">
          {appointments.map((appointment) => (
            <div className="doctor-appointment-wrap" key={appointment.id}>
              <article className="panel doctor-appointment">
                <div className="date-tile"><strong>{new Date(appointment.startAt).toLocaleDateString(undefined, { day: '2-digit' })}</strong><span>{new Date(appointment.startAt).toLocaleDateString(undefined, { month: 'short' })}</span></div>
                <div className="appointment-info"><span className="eyebrow">{shortDateTime(appointment.startAt)}</span><h3>{appointment.patientName}</h3><p>{appointment.reason || 'General consultation'}</p></div>
                <span className={`status-pill ${appointment.status.toLowerCase()}`}>{appointment.status.toLowerCase()}</span>
              </article>
              {appointment.status === 'SCHEDULED' && new Date(appointment.startAt) <= new Date() && (
                <details className="consultation-details">
                  <summary>Complete consultation and add medical record</summary>
                  <ConsultationForm appointmentId={appointment.id} onComplete={onComplete} />
                </details>
              )}
            </div>
          ))}
        </div>
      ) : <EmptyState title="No appointments yet" text="Your patients' bookings will appear here." />}
    </>
  )
}

function ConsultationForm({ appointmentId, onComplete }: {
  appointmentId: string
  onComplete: (id: string, input: {
    diagnosis: string
    notes: string
    prescriptionInstructions: string
    medications: MedicationInput[]
  }) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [medications, setMedications] = useState<MedicationInput[]>([
    { medicationName: '', dosage: '', frequency: '', duration: '', instructions: '' },
  ])

  function updateMedication(index: number, field: keyof MedicationInput, value: string) {
    setMedications((current) => current.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [field]: value } : item))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const enteredMedications = medications.filter((medication) =>
      medication.medicationName.trim()
      || medication.dosage.trim()
      || medication.frequency.trim()
      || medication.duration.trim()
      || medication.instructions.trim())
    if (enteredMedications.some((medication) =>
      !medication.medicationName.trim()
      || !medication.dosage.trim()
      || !medication.frequency.trim()
      || !medication.duration.trim())) {
      setError('Complete the name, dosage, frequency, and duration for each medication.')
      return
    }
    const input = {
      diagnosis: String(form.get('diagnosis') || '').trim(),
      notes: String(form.get('notes') || '').trim(),
      prescriptionInstructions: String(form.get('prescriptionInstructions') || '').trim(),
      medications: enteredMedications,
    }
    setBusy(true)
    setError('')
    await onComplete(appointmentId, input)
    setBusy(false)
  }
  return (
    <form className="consultation-form stack-form" onSubmit={submit}>
      <label>Diagnosis<input name="diagnosis" required maxLength={2000} /></label>
      <label>Consultation notes<textarea name="notes" rows={3} maxLength={5000} /></label>
      <div className="form-divider"><span>Prescription (optional)</span></div>
      <label>Prescription instructions<textarea name="prescriptionInstructions" rows={2} maxLength={2000} /></label>
      {medications.map((medication, index) => (
        <div className="medication-entry" key={index}>
          <div className="medication-entry-heading"><strong>Medication {index + 1}</strong>
            {medications.length > 1 && <button type="button" className="text-button danger-text" onClick={() => setMedications((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>}
          </div>
          <div className="form-grid three">
            <label>Medication<input value={medication.medicationName} onChange={(event) => updateMedication(index, 'medicationName', event.target.value)} maxLength={150} placeholder="Medicine name" /></label>
            <label>Dosage<input value={medication.dosage} onChange={(event) => updateMedication(index, 'dosage', event.target.value)} maxLength={100} placeholder="e.g. 1 tablet" /></label>
            <label>Frequency<input value={medication.frequency} onChange={(event) => updateMedication(index, 'frequency', event.target.value)} maxLength={100} placeholder="e.g. twice daily" /></label>
          </div>
          <div className="form-grid two medication-bottom">
            <label>Duration<input value={medication.duration} onChange={(event) => updateMedication(index, 'duration', event.target.value)} maxLength={100} placeholder="e.g. 7 days" /></label>
            <label>Instructions<input value={medication.instructions} onChange={(event) => updateMedication(index, 'instructions', event.target.value)} maxLength={1000} placeholder="Optional" /></label>
          </div>
        </div>
      ))}
      <button type="button" className="text-button add-medication" disabled={medications.length >= 30} onClick={() => setMedications((current) => [...current, { medicationName: '', dosage: '', frequency: '', duration: '', instructions: '' }])}>+ Add another medication</button>
      {error && <div className="alert error-alert">{error}</div>}
      <button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save consultation'}</button>
    </form>
  )
}

function AvailabilityPage({ user, onNotice, onError }: {
  user: AuthUser
  onNotice: (message: string) => void
  onError: (message: string) => void
}) {
  const [availability, setAvailability] = useState<Awaited<ReturnType<typeof api.doctorAvailability>>>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    api.doctorAvailability(user.token)
      .then(setAvailability)
      .catch((reason) => onError(reason instanceof Error ? reason.message : 'Could not load availability'))
      .finally(() => setLoading(false))
  }, [user.token, refresh, onError])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    setBusy(true)
    onError('')
    const form = new FormData(formElement)
    try {
      const availableDate = String(form.get('availableDate'))
      const weekdays = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
      const dayOfWeek = weekdays[new Date(`${availableDate}T12:00:00`).getDay()]
      await api.addAvailability(user.token, {
        dayOfWeek,
        availableDate,
        startTime: String(form.get('startTime')),
        endTime: String(form.get('endTime')),
        slotDurationMinutes: Number(form.get('slotDurationMinutes')),
      })
      formElement.reset()
      setLoading(true)
      onNotice('Availability added. Patients can now see the open slots.')
      setRefresh((value) => value + 1)
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : 'Could not add availability')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    try {
      await api.removeAvailability(user.token, id)
      setLoading(true)
      onNotice('Availability removed.')
      setRefresh((value) => value + 1)
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : 'Could not remove availability')
    }
  }

  return (
    <>
      <PageHeading eyebrow="YOUR CLINIC HOURS" title="Availability" description="Choose a date and time window. Patients will only be offered open slots." />
      <div className="availability-layout">
        <section className="panel availability-form-panel">
          <div className="panel-heading"><div><span className="eyebrow">ADD HOURS</span><h2>Create a time window</h2></div><span className="metric-icon blue">◷</span></div>
          <form className="stack-form" onSubmit={submit}>
            <label>Availability date<input name="availableDate" type="date" required min={localDate(new Date())} max={localDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000))} /></label>
            <div className="form-grid two">
              <label>Start time<input name="startTime" type="time" required /></label>
              <label>End time<input name="endTime" type="time" required /></label>
            </div>
            <label>Appointment length<select name="slotDurationMinutes" defaultValue="30"><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option></select></label>
            <p className="field-hint">Add separate windows if you have a break during the day.</p>
            <button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Add availability'}</button>
          </form>
        </section>
        <section className="availability-list">
          <div className="panel-heading"><div><span className="eyebrow">RECURRING SCHEDULE</span><h2>Your available hours</h2></div></div>
          {loading ? <LoadingState /> : availability.length ? availability.map((item) => (
            <article className="panel availability-card" key={item.id}>
              <span className="day-badge">{item.availableDate ? item.dayOfWeek.slice(0, 3) : 'ALL'}</span>
              <div>
                <strong>{item.availableDate ? new Date(`${item.availableDate}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }) : dayLabel(item.dayOfWeek)}</strong>
                <span>{item.startTime.slice(0, 5)} – {item.endTime.slice(0, 5)} · {item.slotDurationMinutes} min slots</span>
              </div>
              <button className="icon-button danger-text" onClick={() => remove(item.id)} aria-label={`Remove ${item.dayOfWeek} availability`}>×</button>
            </article>
          )) : <EmptyState title="No hours added" text="Create a time window to start accepting appointments." />}
        </section>
      </div>
    </>
  )
}

function DoctorPatientRecords({ user, appointments, loading }: {
  user: AuthUser
  appointments: Appointment[]
  loading: boolean
}) {
  const patients = useMemo(() => {
    const byId = new Map<string, { id: string; name: string; lastVisit: string }>()
    appointments.forEach((appointment) => {
      if (appointment.status === 'CANCELLED') return
      const current = byId.get(appointment.patientId)
      if (!current || appointment.startAt > current.lastVisit) {
        byId.set(appointment.patientId, {
          id: appointment.patientId,
          name: appointment.patientName,
          lastVisit: appointment.startAt,
        })
      }
    })
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [appointments])
  const [selectedPatientId, setSelectedPatientId] = useState('')
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [recordsLoading, setRecordsLoading] = useState(false)
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!selectedPatientId) return
    let active = true
    Promise.all([api.doctorPatientRecords(user.token, selectedPatientId), api.doctorPatientProfile(user.token, selectedPatientId)])
      .then(([items, profile]) => { if (active) { setRecords(items); setPatientProfile(profile) } })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load patient records')
      })
      .finally(() => { if (active) setRecordsLoading(false) })
    return () => { active = false }
  }, [user.token, selectedPatientId])

  function selectPatient(patientId: string) {
    if (patientId === selectedPatientId) return
    setRecordsLoading(true)
    setPatientProfile(null)
    setError('')
    setSelectedPatientId(patientId)
  }

  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId)
  return (
    <>
      <PageHeading eyebrow="CONTINUITY OF CARE" title="Patient records" description="Review health history for patients who have an active or completed appointment with you." />
      {loading ? <LoadingState /> : patients.length ? (
        <div className="records-layout">
          <aside className="panel patient-picker">
            <span className="eyebrow">YOUR PATIENTS</span>
            {patients.map((patient) => (
              <button key={patient.id} className={`patient-option ${selectedPatientId === patient.id ? 'active' : ''}`} onClick={() => selectPatient(patient.id)}>
                <span className="patient-avatar">{initials(patient.name)}</span><span><strong>{patient.name}</strong><small>Last visit {shortDateTime(patient.lastVisit)}</small></span><span>›</span>
              </button>
            ))}
          </aside>
          <section className="patient-records">
            {selectedPatient ? <div className="records-heading"><span className="patient-avatar large-avatar">{initials(selectedPatient.name)}</span><div><span className="eyebrow">CARE HISTORY</span><h2>{selectedPatient.name}</h2></div></div> : <div className="panel selection-prompt"><span className="prompt-icon">▤</span><h2>Select a patient</h2><p>Choose a patient to review their available records.</p></div>}
            {selectedPatient && patientProfile && (
              <article className="panel clinical-profile">
                <div className="clinical-profile-heading">
                  <div><span className="eyebrow">PATIENT INTAKE</span><h3>Health profile</h3></div>
                  <span className="profile-status">{patientProfile.bloodGroup ? 'Profile available' : 'Incomplete profile'}</span>
                </div>
                <div className="profile-summary-grid">
                  <div><span>Age / Gender</span><strong>{patientProfile.age ?? '—'} years · {patientProfile.gender || 'Not provided'}</strong></div>
                  <div><span>Blood group</span><strong>{patientProfile.bloodGroup || 'Not provided'}</strong></div>
                  <div><span>Height / Weight</span><strong>{patientProfile.heightCm ?? '—'} cm · {patientProfile.weightKg ?? '—'} kg</strong></div>
                  <div><span>Contact number</span><strong>{patientProfile.phoneNumber || 'Not provided'}</strong></div>
                  <div><span>Existing conditions</span><strong>{patientProfile.existingConditions || 'None reported'}</strong></div>
                  <div><span>Chronic diseases</span><strong>{patientProfile.chronicDiseases || 'None reported'}</strong></div>
                  <div><span>Allergies</span><strong>{patientProfile.allergies || 'None reported'}</strong></div>
                  <div><span>Smoking status</span><strong>{patientProfile.smokes == null ? 'Not specified' : patientProfile.smokes ? 'Yes' : 'No'}</strong></div>
                  <div><span>Previous surgeries</span><strong>{patientProfile.surgeries || 'None reported'}</strong></div>
                  <div><span>Current medicines</span><strong>{patientProfile.currentlyTakingMedications ? patientProfile.currentMedications || 'Yes' : 'None reported'}</strong></div>
                  <div className="profile-summary-wide"><span>Dosage / Frequency</span><strong>{patientProfile.medicationDosageFrequency || 'Not provided'}</strong></div>
                  {(patientProfile.emergencyContactName || patientProfile.emergencyContactPhone) && (
                    <div className="profile-summary-wide"><span>Emergency contact</span><strong>{patientProfile.emergencyContactName || 'Not provided'} · {patientProfile.emergencyContactPhone || 'No phone provided'}</strong></div>
                  )}
                </div>
              </article>
            )}
            {error && <div className="alert error-alert">{error}</div>}
            {recordsLoading ? <LoadingState /> : selectedPatient && (records.length ? <div className="record-list">{records.map((record) => <RecordCard key={record.id} record={record} />)}</div> : <div className="panel empty-inline"><h3>No previous records</h3><p>This patient has no completed consultations yet.</p></div>)}
          </section>
        </div>
      ) : <EmptyState title="No patients to review yet" text="Patients with scheduled or completed appointments will appear here." />}
    </>
  )
}

function AdminPortal({ user, onSignOut }: PortalProps) {
  const [section, setSection] = useState('doctors')
  const [users, setUsers] = useState<AdminUser[]>([])
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const nav = [
    { id: 'doctors', label: 'Doctor accounts', icon: '♧' },
    { id: 'users', label: 'All users', icon: '♙' },
  ]

  useEffect(() => {
    api.adminUsers(user.token)
      .then(setUsers)
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load users'))
      .finally(() => setLoading(false))
  }, [user.token, refresh])

  async function createDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    setBusy(true)
    setError('')
    const form = new FormData(formElement)
    try {
      await api.createDoctor(user.token, {
        fullName: String(form.get('fullName')),
        email: String(form.get('email')),
        password: String(form.get('password')),
        specialization: String(form.get('specialization')),
        qualifications: String(form.get('qualifications')),
        licenseNumber: String(form.get('licenseNumber')),
        phoneNumber: String(form.get('phoneNumber')),
        biography: String(form.get('biography')),
        consultationFee: String(form.get('consultationFee'))
          ? Number(form.get('consultationFee'))
          : null,
        yearsOfExperience: String(form.get('yearsOfExperience'))
          ? Number(form.get('yearsOfExperience'))
          : null,
      })
      formElement.reset()
      setNotice('Doctor account created. They can now sign in with the email and password provided.')
      setRefresh((value) => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create doctor account')
    } finally {
      setBusy(false)
    }
  }

  async function toggleUserEnabled(target: AdminUser) {
    try {
      await api.setUserEnabled(user.token, target.id, !target.enabled)
      setNotice(`${target.fullName}'s account is now ${target.enabled ? 'disabled' : 'enabled'}.`)
      setRefresh((value) => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update account')
    }
  }

  return (
    <PortalFrame user={user} onSignOut={onSignOut}>
      <SectionNav items={nav} active={section} onChange={(next) => { setSection(next); setError(''); setNotice('') }} />
      <main className="content">
        {notice && <div className="alert success-alert">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
        {error && <div className="alert error-alert" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
        {section === 'doctors' && (
          <>
            <PageHeading eyebrow="ADMINISTRATION" title="Doctor accounts" description="Create verified doctor accounts and invite them to set their availability." />
            <section className="panel admin-form-panel">
              <form className="stack-form admin-form" onSubmit={createDoctor}>
                <div className="form-grid two">
                  <label>Full name<input name="fullName" required maxLength={150} /></label>
                  <label>Email address<input name="email" type="email" required maxLength={254} /></label>
                  <label>Temporary password<input name="password" type="password" required minLength={8} maxLength={100} /></label>
                  <label>Phone number<input name="phoneNumber" maxLength={40} /></label>
                  <label>Specialization<select name="specialization" required defaultValue=""><option value="" disabled>Select a specialization</option>{doctorSpecializations.map((specialization) => <option key={specialization} value={specialization}>{specialization}</option>)}</select></label>
                  <label>Qualifications<input name="qualifications" required maxLength={300} /></label>
                  <label>Medical license number<input name="licenseNumber" required maxLength={100} /></label>
                  <label>Consultation fee<input name="consultationFee" type="number" min="0" step="0.01" /></label>
                  <label>Years of experience<input name="yearsOfExperience" type="number" min="0" step="1" /></label>
                </div>
                <label>Biography<textarea name="biography" rows={3} maxLength={2000} /></label>
                <button className="button primary" disabled={busy}>{busy ? 'Creating…' : 'Create doctor account'}</button>
              </form>
            </section>
            <section className="admin-user-list"><div className="panel-heading"><div><span className="eyebrow">TEAM</span><h2>Doctor accounts</h2></div></div>
              {users.filter((item) => item.role === 'DOCTOR').map((item) => <UserRow key={item.id} item={item} onToggle={toggleUserEnabled} />)}
            </section>
          </>
        )}
        {section === 'users' && (
          <>
            <PageHeading eyebrow="ADMINISTRATION" title="All user accounts" description="Review patient and doctor accounts." />
            {loading ? <LoadingState /> : <div className="admin-user-list">{users.map((item) => <UserRow key={item.id} item={item} onToggle={toggleUserEnabled} />)}</div>}
          </>
        )}
      </main>
    </PortalFrame>
  )
}

function UserRow({ item, onToggle }: { item: AdminUser; onToggle: (user: AdminUser) => void }) {
  return (
    <article className="panel user-row">
      <span className="patient-avatar">{initials(item.fullName)}</span>
      <div><strong>{item.fullName}</strong><span>{item.email} · {item.role.toLowerCase()}</span></div>
      <span className={`status-pill ${item.enabled ? 'scheduled' : 'cancelled'}`}>{item.enabled ? 'enabled' : 'disabled'}</span>
      {item.role !== 'ADMIN' && <button className="text-button" onClick={() => onToggle(item)}>{item.enabled ? 'Disable account' : 'Enable account'}</button>}
    </article>
  )
}

function EmptyState({ title, text, action, onClick }: {
  title: string
  text: string
  action?: string
  onClick?: () => void
}) {
  return (
    <div className="empty-state"><span className="empty-symbol">✳</span><h3>{title}</h3><p>{text}</p>{action && onClick && <button className="text-button" onClick={onClick}>{action} →</button>}</div>
  )
}

function LoadingState() {
  return <div className="loading-state"><span className="spinner" />Loading your information…</div>
}

export default App
