# Medical Appointment System

A full-stack appointment application. The backend is a Spring Boot REST API; the frontend is a React/TypeScript application built with Vite. The Spring service stores data in PostgreSQL, including Supabase-hosted PostgreSQL, and uses JWT bearer tokens to protect role-specific endpoints.

## Backend contents

### Application layers

- `src/main/java/com/hospital/app/DoctorAppointmentBackendApplication.java` starts the Spring Boot application.
- `config/` contains the stateless Spring Security and CORS configuration, BCrypt password encoder, and optional startup provisioning of the first administrator.
- `controller/` exposes the REST API for authentication, administration, doctor and patient operations, and appointments.
- `service/` contains business rules for registration and login, user administration, profiles and availability, appointment booking, and clinical records.
- `repository/` contains Spring Data JPA persistence interfaces and the queries used by services.
- `entity/` maps application data to relational tables; `enums/` defines account roles and appointment states.
- `dto/` defines API request/response shapes and validation constraints. Controllers use DTOs rather than exposing persistence entities.
- `security/` loads users and parses and validates JWTs on incoming bearer-authenticated requests.
- `exception/ApiExceptionHandler.java` converts common validation, malformed-request, business-rule, and database-conflict errors into API responses.
- `frontend/` contains the React/Vite sign-in and role-based dashboards. Its `.env` only configures the public Spring API base URL.

### Included functionality

- **Accounts and authentication:** patient self-registration, email/password login, BCrypt-hashed passwords, and signed JWT access tokens. Registration always creates a `PATIENT`; doctors are provisioned by an administrator.
- **Roles and access control:** `PATIENT`, `DOCTOR`, and `ADMIN` roles. The API is stateless (no server-side login session). Disabled accounts cannot authenticate or use an existing token.
- **Doctor directory and profiles:** public listing and detail views for enabled doctors accepting appointments; doctors can update their profile and whether they are accepting appointments.
- **Availability:** doctors can define weekly availability ranges with a slot length, review their active ranges, and disable a range. The public slot endpoint expands those weekly ranges into dated, future slots and excludes scheduled bookings. A slot is confirmed when the booking request succeeds; if two patients race for the same slot, the first successful booking gets it and the other must choose another time.
- **Appointments:** patients can book and reschedule appointments; the patient or doctor who participates in an appointment can cancel it. Booking checks that the doctor is enabled and accepting appointments, the time is in the future, and the slot is not already booked. Status values are `SCHEDULED`, `CANCELLED`, and `COMPLETED`.
- **Patient information:** patients can save and retrieve their profile details, including date of birth, allergies, blood group, address, and emergency contact.
- **Consultations and records:** doctors can complete a scheduled appointment once its appointment time has arrived, recording a diagnosis, notes, and optional report reference. Patients can list and view their own records. A doctor can review all records for a patient who has a scheduled or completed appointment with that doctor; doctors can also list records they created.
- **Prescriptions:** a consultation may include prescription instructions and medication entries (name, dosage, frequency, duration, and optional instructions).
- **Administration:** administrators can create doctor accounts and profiles, list user accounts, and enable or disable accounts. An administrator cannot disable their own account.
- **Frontend workflows:** patients can sign up, discover doctors, view available dates and times, book and cancel appointments, and view their records and prescriptions. Doctors can manage weekly hours, review appointments and connected patient histories, and complete consultations with prescriptions. Administrators can create doctor accounts and manage user accounts.

### HTTP API

All routes are rooted at `/api`. Except for registration, login, and the explicitly public doctor directory routes, send the token returned by login as `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a patient |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `GET` | `/api/doctors` | Public | List doctors accepting appointments |
| `GET` | `/api/doctors/{doctorProfileId}` | Public | View a doctor |
| `GET` | `/api/doctors/{doctorProfileId}/availability` | Public | View a doctor's active availability |
| `GET` | `/api/doctors/{doctorProfileId}/slots?from=YYYY-MM-DD&to=YYYY-MM-DD` | Public | List unbooked future slots in a date range of up to 31 days |
| `GET`, `PUT` | `/api/doctors/me/profile` | Doctor | Read or update own profile |
| `GET`, `POST` | `/api/doctors/me/availability` | Doctor | List or add availability |
| `DELETE` | `/api/doctors/me/availability/{availabilityId}` | Doctor | Disable own availability |
| `GET` | `/api/doctors/me/appointments` | Doctor | List the doctor's appointments |
| `POST` | `/api/doctors/me/appointments/{appointmentId}/complete` | Doctor | Complete a consultation and create its record and optional prescription |
| `GET` | `/api/doctors/me/records` | Doctor | List records created by the doctor |
| `GET` | `/api/doctors/me/patients/{patientId}/records` | Doctor | Review records for a patient with a scheduled or completed appointment with the doctor |
| `GET`, `PUT` | `/api/patients/me/profile` | Patient | Read or save own profile |
| `GET` | `/api/patients/me/appointments` | Patient | List own appointments |
| `GET` | `/api/patients/me/records` | Patient | List own medical records |
| `GET` | `/api/patients/me/records/{recordId}` | Patient | View one of own medical records |
| `POST` | `/api/appointments` | Patient | Book an appointment |
| `PATCH` | `/api/appointments/{appointmentId}` | Patient | Reschedule own scheduled appointment |
| `POST` | `/api/appointments/{appointmentId}/cancel` | Patient or appointment doctor | Cancel a scheduled appointment |
| `POST` | `/api/admin/doctors` | Admin | Create a doctor account and profile |
| `GET` | `/api/admin/users` | Admin | List users |
| `PATCH` | `/api/admin/users/{userId}/enabled` | Admin | Enable or disable a user |

JSON request bodies are validated. Common client errors return a JSON object with a `message` field. Authentication tokens expire after 24 hours by default.

## Deploy to Render

The root `Dockerfile` builds the React frontend and Spring Boot backend into one image. Render serves the frontend and `/api` from the same web service, so no separate frontend service or browser API URL is needed.

1. Push this repository to GitHub and create a Render **Blueprint** from it (or create a Docker Web Service with the repository root as its Docker context).
2. Create a PostgreSQL database, for example in Supabase. In Render, set `DB_URL` to its JDBC URL (`jdbc:postgresql://<host>:<port>/<database>?sslmode=require` for Supabase), and set `DB_USERNAME` and `DB_PASSWORD` to the matching credentials.
3. Set `JWT_SECRET` to a Base64 key containing at least 32 random bytes. For example, generate one locally with `openssl rand -base64 32`.
4. Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` if you want the first administrator created automatically. Use a unique password of at least 12 characters.
5. Deploy. The container listens on Render's `PORT` (with `10000` as a local fallback), and `/` is the health-check path. The first startup creates/updates the database tables with `DDL_AUTO=update`.

The included `render.yaml` declares the Docker service and prompts for credentials and secrets without storing their values in Git. The Docker build excludes `.env` files; configure all production values in Render's environment settings. Keep `DB_URL` in JDBC form (`jdbc:postgresql://...`), not the `postgres://...` form shown by some database dashboards. For a Render-managed PostgreSQL database, use its internal host and append `?sslmode=require` only when required by that database.

The free Render plan may stop the service when idle, so the first request after inactivity can take longer. A persistent database is required; the web service's local filesystem is not used for application data.

## Run locally (Windows PowerShell)

### Prerequisites

- **JDK 25** (the Maven project sets `java.version` to `25`).
- PostgreSQL (local) or a Supabase project with its PostgreSQL database enabled.
- **Node.js 20.19+** (or 22.12+) and npm to run the frontend.
- Internet access on the first Maven Wrapper run so it can download Maven 3.10.2 and project dependencies.

### 1. Configure PostgreSQL / Supabase

For local development, create a PostgreSQL database named `doctor_appointment` using pgAdmin or `psql`, for example:

```sql
CREATE DATABASE doctor_appointment;
```

For Supabase:

1. Create a Supabase project and set/save its database password.
2. In the Supabase dashboard, open **Connect** and choose the PostgreSQL connection details. Use the **Session pooler** if a direct connection is unavailable on your network (for example, on an IPv4-only network); copy the host, port, database name, and username exactly as shown.
3. Put those values in the root `.env` file as shown below. The JDBC URL format is `jdbc:postgresql://<host>:<port>/<database>?sslmode=require`. For example, a direct connection often uses database `postgres`, port `5432`, and a host like `db.<project-ref>.supabase.co`. Pooler usernames and hosts are different, so use the values Supabase provides rather than copying this example literally.

The backend connects to Supabase PostgreSQL using JDBC. You do **not** need to create tables or run a SQL schema script manually: on its first successful start, Hibernate creates the application's tables in the connected database because `DDL_AUTO=update` is configured. The tables start empty; use the optional bootstrap admin and the app's sign-up/admin workflows to add users. Do not insert user passwords manually because the application expects BCrypt-hashed passwords.

This project does not use Supabase Auth or the Supabase JavaScript client. The browser calls the Spring API, so it does not need a Supabase URL, anon key, or service-role key. Keep database credentials only in the backend `.env`. If you separately expose these tables through Supabase's Data API, configure and verify the required grants and row-level security policies; this application does not configure those policies.

Local defaults are `jdbc:postgresql://localhost:5432/doctor_appointment`, username `postgres`, and password `postgres`.

### 2. Configure runtime settings

The root `.env` file is loaded by Spring Boot and is ignored by Git. Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` using the connection details from Supabase **Connect**. For example:

```dotenv
DB_URL=jdbc:postgresql://<host>:<port>/<database>?sslmode=require
DB_USERNAME=<username-from-supabase>
DB_PASSWORD=<your-supabase-database-password>
DDL_AUTO=update
```

Replace every angle-bracket placeholder with your actual project values (remove the angle brackets). A session-pooler username may include the project reference; copy it exactly from Supabase. Never commit the real `.env` file. You can also set these as process environment variables in PowerShell; environment variables override `.env`.

Generate a Base64-encoded random key for JWT signing in PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$jwtSecret = [Convert]::ToBase64String($bytes)
$jwtSecret
$rng.Dispose()
```

Copy the printed value into `JWT_SECRET` in the root `.env`. To bootstrap the first admin, set `BOOTSTRAP_ADMIN_EMAIL` and a unique password of at least 12 characters in that file. Keep real credentials and signing keys out of Git. The same settings can be supplied directly in PowerShell instead:

```powershell
$env:DB_URL = "jdbc:postgresql://db.<project-ref>.supabase.co:5432/postgres?sslmode=require"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "your-supabase-database-password"
$env:JWT_SECRET = $jwtSecret
$env:BOOTSTRAP_ADMIN_EMAIL = "admin@example.com"
$env:BOOTSTRAP_ADMIN_PASSWORD = "use-your-own-strong-password"
```

`JWT_SECRET` is required. It must be Base64 that decodes to at least 32 random bytes. The bootstrap admin settings are optional, but set both the email and password to create the initial admin. On startup, the app creates the admin only when that email is not already registered; if the email belongs to a non-admin account, startup fails. `DDL_AUTO=update` lets Hibernate create missing tables and update compatible schema changes; it is intended for development, not as a production migration strategy.

The root `.env.example` is a safe template for backend settings. The frontend uses the separate `frontend/.env` file for `VITE_API_BASE_URL`; it contains no Supabase credentials or JWT signing key.

### 3. Start the backend

From the repository root:

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

The API starts at `http://localhost:8080`. Leave it running in this terminal. The configured CORS origin is `http://localhost:5173` for the frontend.

To package a runnable JAR instead:

```powershell
.\mvnw.cmd clean package
java -jar .\target\doctor-appointment-backend-0.0.1-SNAPSHOT.jar
```

On macOS/Linux, use `./mvnw` in place of `.\mvnw.cmd`. Stop the running server with `Ctrl+C`.

### 4. Start the frontend

Open a second terminal at the repository root:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). `frontend/.env` sets `VITE_API_BASE_URL=http://localhost:8080/api`; adjust that URL for a different backend host and restart Vite. The tracked `frontend/.env.example` is a safe template. Only public frontend settings belong in `VITE_*` variables—never put the Supabase database password, JWT signing key, or a Supabase service-role key there.

### 5. First use

1. Sign in to the frontend with the bootstrap administrator credentials.
2. Use the Admin dashboard to create a doctor account. Doctors do not self-register; the administrator provides their account credentials.
3. Sign in as the doctor and add recurring availability in the Doctor dashboard.
4. Create a patient account from the sign-in page, browse doctors, select a date and open slot, then confirm the booking.
5. After the appointment, the doctor can complete the consultation and add notes/prescription. The patient sees the record and prescription in Health records.

Example registration request:

```json
{
  "fullName": "Taylor Patient",
  "email": "taylor@example.com",
  "password": "a-strong-password",
  "phoneNumber": "555-0100"
}
```

Example login request:

```json
{
  "email": "taylor@example.com",
  "password": "a-strong-password"
}
```

Login returns a `token`, `tokenType` (`Bearer`), user ID, name, email, and role. Use the returned token for subsequent protected requests.

## Configuration reference

Settings are defined in `src/main/resources/application.properties`; values in the root `.env` or process environment override the documented defaults. Process environment variables take precedence:

| Variable | Default | Description |
| --- | --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/doctor_appointment` | PostgreSQL JDBC URL |
| `DB_USERNAME` | `postgres` | Database user |
| `DB_PASSWORD` | `postgres` | Database password |
| `DDL_AUTO` | `update` | Hibernate schema mode; `update` is intended for local development |
| `JWT_SECRET` | No default | Required Base64 signing key (at least 32 decoded bytes) |
| `JWT_EXPIRATION` | `86400000` | Token lifetime in milliseconds (24 hours) |
| `BOOTSTRAP_ADMIN_EMAIL` | Empty | Optional initial administrator email |
| `BOOTSTRAP_ADMIN_PASSWORD` | Empty | Optional initial administrator password (minimum 12 characters) |
| `BOOTSTRAP_ADMIN_FULL_NAME` | `System Administrator` | Initial administrator display name |

The test profile uses an in-memory H2 database and a test-only JWT key. Production deployments should use a managed database, strong externally supplied secrets, and a deliberate schema migration strategy rather than relying on `DDL_AUTO=update`.

## Tests and build

Run the test suite with:

```powershell
.\mvnw.cmd test
```

Backend tests include an application-context startup test and focused service tests for available-slot filtering/date limits and doctor access to connected patients' records. Maven and Java configuration and dependencies are declared in `pom.xml`; the Maven Wrapper version is configured in `.mvn/wrapper/maven-wrapper.properties`.

Build the frontend production bundle from `frontend/` with `npm run build`; run its linter with `npm run lint`.

## Supabase database tables

When the backend starts with `DDL_AUTO=update`, its JPA entities create these tables (and their primary keys, foreign keys, and unique constraints) in PostgreSQL's default schema:

| Table | What it stores |
| --- | --- |
| `users` | Account ID, unique email, BCrypt password hash, role (`PATIENT`, `DOCTOR`, or `ADMIN`), name, phone, enabled state, and creation time. |
| `doctor_profiles` | Doctor's user ID, specialization, qualifications, unique license number, biography, fee, experience, and appointment-acceptance setting. |
| `doctor_availability` | Doctor profile, weekday, start/end time, slot length, and enabled state. |
| `patient_profiles` | Patient's user ID, date of birth, gender, address, blood group, allergies, and emergency-contact details. |
| `appointments` | Patient and doctor user IDs, start/end time, reason, status, and timestamps. |
| `medical_records` | Appointment, patient, and doctor IDs; diagnosis, notes, optional report reference, and creation time. |
| `prescriptions` | Medical-record ID, prescription instructions, and issue time. |
| `prescription_medications` | Prescription ID, medication name, dosage, frequency, duration, and optional instructions. |

You normally only need to create the Supabase project/database and provide its connection settings; do not manually create these tables. After the first backend start, check Supabase **Table Editor** (the default `public` schema) for the tables. The backend uses this database as its source of truth; Supabase Auth users are not automatically created.

The `target/` directory contains generated build output and is not source code.
