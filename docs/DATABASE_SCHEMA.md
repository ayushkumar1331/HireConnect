# HireConnect Database Schema

## 1. User (`users`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `fullName` | String | Required, trimmed, 2–100 chars |
| `email` | String | Required, unique, lowercase, regex-validated |
| `password` | String | Required, min 8 chars, `select: false`, hashed via `bcryptjs` (12 rounds) |
| `role` | String | Enum: `Student`, `Recruiter`, `Admin` (public register restricts to `Student` / `Recruiter`) |
| `headline`, `bio`, `location` | String | Optional profile metadata |
| `skills` | `[String]` | Optional list of skills (max 20) |
| `companyName`, `companyWebsite` | String | Optional recruiter company details |
| `resumeUrl`, `resumeName` | String | Optional student resume URL & filename |
| `isActive` | Boolean | Default `true`; Admins can suspend abusive accounts |
| `timestamps` | Date | `createdAt`, `updatedAt` |

## 2. Job (`jobs`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `title`, `company`, `description`, `location`, `salaryRange` | String | Required, length-validated |
| `jobType` | String | Enum: `Full-time`, `Part-time`, `Internship` |
| `workMode` | String | Enum: `On-site`, `Remote`, `Hybrid` (default `On-site`) |
| `requiredSkills` | `[String]` | 1–20 non-empty strings |
| `experienceLevel` | String | Enum: `Fresher`, `Entry-level`, `Mid-level`, `Senior-level` |
| `applicationDeadline` | Date | Required |
| `recruiter` | ObjectId -> `User` | Required, indexed |
| `isReported` | Boolean | Default `false`, indexed |
| `isDemo` | Boolean | Default `false`, indexed; `true` for fictional sample jobs created by `npm run seed:jobs` |
| `reports` | Array | `[{ reportedBy: ObjectId -> User, reason: String, createdAt: Date }]` |
| `timestamps` | Date | `createdAt`, `updatedAt` |

**Indexes:** `{ recruiter: 1 }`, `{ createdAt: -1 }`, `{ jobType: 1, experienceLevel: 1 }`, `{ isReported: 1 }`, `{ isDemo: 1 }`.

## 3. Application (`applications`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `student` | ObjectId -> `User` | Required, indexed |
| `job` | ObjectId -> `Job` | Required, indexed |
| `coverLetter` | String | Required, trimmed, 20–3000 chars |
| `resumeUrl` | String | Optional, max 500 chars |
| `status` | String | Enum: `Applied`, `Reviewed`, `Shortlisted`, `Rejected`, `Selected` (default `Applied`) |
| `timestamps` | Date | `createdAt`, `updatedAt` |

**Indexes:**
- Unique compound index: `{ student: 1, job: 1 }` (`unique: true`) — guarantees no duplicate applications at database level.
- Query indexes: `{ student: 1, createdAt: -1 }`, `{ job: 1, createdAt: -1 }`.

## 4. Notification (`notifications`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `recipient` | ObjectId -> `User` | Required, indexed |
| `type` | String | Enum: `APPLICATION_SUBMITTED`, `NEW_APPLICATION`, `STATUS_UPDATED` |
| `title`, `message` | String | Required |
| `link` | String | Optional client route (e.g., `/student/dashboard`) |
| `isRead` | Boolean | Default `false` |
| `timestamps` | Date | `createdAt`, `updatedAt` |
