# HireConnect API Documentation

Base URL: `/api/v1`

All responses return JSON with `{ success: true | false, ... }`.

---

## Health

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server & MongoDB connection health check |

## Authentication & Profile

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public (Rate-limited) | Register `Student` or `Recruiter` (Admin blocked) |
| `POST` | `/auth/login` | Public (Rate-limited) | Authenticate user and set HTTP-only JWT cookie |
| `POST` | `/auth/logout` | Public | Clear auth cookie |
| `GET` | `/auth/session` | Public | Non-401 session check (`{ authenticated, user }`) |
| `GET` | `/auth/me` | Authenticated | Return current user (`401` if unauthenticated) |
| `PATCH` | `/auth/profile` | Authenticated | Update safe profile fields (`fullName`, `headline`, `bio`, `location`, `skills`, `companyName`, `companyWebsite`, `resumeUrl`) |

## Jobs

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/jobs` | Public | Search (`title`/`q` matches title or company), filter (`location`, `jobType`, `workMode`, `experienceLevel`), paginate (`page`, `limit`). Includes `isDemo` boolean on each job |
| `GET` | `/jobs/my-jobs` | Recruiter | List recruiter's own jobs with `applicantCount` |
| `GET` | `/jobs/:id` | Public | Get single job details (includes `isDemo` boolean) |
| `POST` | `/jobs` | Recruiter | Create a job posting (recruiter ID taken from JWT; `isDemo` defaults to `false`) |
| `PUT` | `/jobs/:id` | Recruiter (Owner) | Update own job posting |
| `DELETE` | `/jobs/:id` | Recruiter (Owner) | Delete own job posting |
| `POST` | `/jobs/:id/report` | Authenticated | Report an inappropriate job posting (`reason` min 10 chars) |

> **Demo data:** Running `npm run seed:jobs` in `server/` inserts 20 fictional sample jobs with `isDemo: true` owned by `demo.recruiter@hireconnect.example`. The script is idempotent and skips already-seeded demo jobs on repeat runs.

## Job Applications

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/applications/:jobId` | Student | Apply with `coverLetter` (20–3000 chars) and optional `resumeUrl`; blocks duplicates (`409`) and expired jobs (`400`) |
| `GET` | `/applications/my-applications` | Student | Paginated list of authenticated student's own applications with populated job summary |
| `GET` | `/applications/job/:jobId` | Recruiter (Job Owner) | Paginated applicants for a specific job (safe student fields only, no passwords) |
| `PATCH` | `/applications/:applicationId/status` | Recruiter (Job Owner) | Update status to `Applied`, `Reviewed`, `Shortlisted`, `Rejected`, or `Selected` |

## Resumes

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/resumes/upload` | Student (Rate-limited) | Upload raw PDF (`Content-Type: application/pdf`, <= 5 MB, `%PDF-` header check) to Cloudinary; updates `user.resumeUrl` & `user.resumeName`. Returns `503` if Cloudinary env vars are not configured. |

## Notifications

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/notifications` | Authenticated | Fetch latest 25 notifications for `req.user.id` + `unreadCount` |
| `PATCH` | `/notifications/:id/read` | Authenticated (Owner) | Mark a single notification as read |
| `PATCH` | `/notifications/read-all` | Authenticated | Mark all notifications for `req.user.id` as read |

## Admin Moderation

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/admin/overview` | Admin | Platform counts (`totalStudents`, `totalRecruiters`, `totalJobs`, `totalApplications`, `reportedJobsCount`) and recent activity |
| `GET` | `/admin/users` | Admin | List users without passwords (optional `?role=Student\|Recruiter\|Admin`) |
| `PATCH` | `/admin/users/:userId/status` | Admin | Suspend or activate user (`isActive`); cannot suspend own admin account |
| `GET` | `/admin/jobs` | Admin | List jobs (optional `?reportedOnly=true`) with report reasons |
| `DELETE` | `/admin/jobs/:jobId` | Admin | Remove inappropriate job and delete its associated applications |
