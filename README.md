# HireConnect – MERN Job & Internship Portal

**HireConnect** is a full-stack Job and Internship Portal built with the MERN stack (**MongoDB, Express.js, React, Node.js**) using role-based authentication, job management, an end-to-end application workflow, student/recruiter/admin dashboards, PDF resume upload support, database-backed notifications, and production security controls.

---

## Why I Built HireConnect

As a computer science student, I wanted to build something more practical than basic frontend projects. I decided to create HireConnect because finding internships and entry-level opportunities is an important part of a student's journey, and I wanted to understand how a job portal actually works behind the scenes.

The idea was to build one platform where students can explore opportunities and recruiters can post jobs and manage applications. I also wanted to challenge myself by working on both frontend and backend development instead of focusing on only one side.

## My Development Journey

I started by building the frontend using React, Vite, and Tailwind CSS. After that, I worked on the backend with Node.js and Express.js and used MongoDB to store user accounts, job listings, and applications.

During development, I worked on features such as:

- Student and recruiter registration and login.
- Role-based access for students, recruiters, and administrators.
- Job posting, searching, and filtering.
- Applying for jobs and tracking application status.
- Recruiter dashboards for managing job listings and applicants.
- Admin features for managing the platform.

I also spent time testing the APIs, connecting the frontend with the backend, fixing errors, and improving the project structure.

This project helped me understand how different parts of a full-stack application work together. I am still learning, and I see HireConnect as an opportunity to improve my development skills through building, testing, debugging, and maintaining a complete application.

> **Note:** Earlier day-by-day setup notes are preserved in [LEARNING_NOTES.md](LEARNING_NOTES.md), and the current architecture/interview notes live in [docs/LEARNING_NOTES.md](docs/LEARNING_NOTES.md).

---

## Demo Data Notice

To make the portal easy to explore without starting from an empty database, HireConnect includes an idempotent seed script ([server/src/utils/seedJobs.js](server/src/utils/seedJobs.js)) that inserts **20 fictional sample job and internship listings**:

- Every seeded listing has `isDemo: true`, a `(Demo)` company suffix, a `[Demo Listing — Not a real vacancy]` description prefix, and an amber **Demo Listing** badge in the UI.
- These are **not real job vacancies** and are provided strictly for testing search, filters, pagination, and application flows.
- Seeded jobs are owned by a dedicated demo recruiter account (`demo.recruiter@hireconnect.example`) created with a random password; existing student and recruiter accounts are never modified.

---

## Key Features

- **Authentication & RBAC**
  - Student & Recruiter registration and login with `bcryptjs` password hashing (12 salt rounds)
  - HTTP-only JWT cookie authentication (`hireconnect_token`) with non-401 session hydration (`/api/v1/auth/session`)
  - Protected frontend & backend routes with `Student`, `Recruiter`, and `Admin` role checks
- **Job Discovery & Management**
  - Public job board with MongoDB search (job title & company), location filter, job type (`Full-time`, `Part-time`, `Internship`), work mode (`On-site`, `Remote`, `Hybrid`), experience level, and pagination
  - Recruiter CRUD for owned job postings + job reporting for inappropriate listings
- **Job Application Workflow**
  - Students apply with a cover letter and optional/saved resume link
  - Duplicate applications prevented at both controller level and MongoDB unique compound index (`{ student: 1, job: 1 }`)
  - Application status tracking across `Applied`, `Reviewed`, `Shortlisted`, `Rejected`, and `Selected`
- **Role-Specific Dashboards**
  - **Student Dashboard (`/student/dashboard`)**: Application history & status filters, profile editor, and PDF resume upload/link management
  - **Recruiter Dashboard (`/recruiter/dashboard`)**: Create/edit/delete jobs, track applicant counts per job, review applicants safely, update statuses, and edit recruiter profile
  - **Admin Dashboard (`/admin/dashboard`)**: Platform statistics, recent activity feed, user suspension/activation, and reported job moderation
- **In-App Notifications**
  - Database-backed notifications for application submissions, new applicants (for recruiters), and status updates (for students)
- **Security & Validation**
  - Security headers (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `HSTS` in production), NoSQL `$`-operator sanitization, sliding-window rate limiting on auth & upload routes, strict ownership checks, and PDF magic-byte (`%PDF-`) validation

---

## Technology Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router v7, Lucide Icons (`lucide-react`)
- **Backend:** Node.js, Express 5, Mongoose 9, `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `cors`, `dotenv`
- **Database:** MongoDB Atlas (Mongoose ODM)
- **Storage (Optional):** Cloudinary Signed Raw Upload API (native `fetch` + `crypto`)
- **Deployment Config:** Vercel (Frontend SPA) + Render (Backend API)

---

## Screenshots

To add real screenshots from your running application:

1. Start both `server/` (`npm run dev`) and `client/` (`npm run dev`).
2. Create a `docs/screenshots/` folder and save PNG screenshots of:
   - `docs/screenshots/home.png` – Home page
   - `docs/screenshots/jobs-board.png` – Jobs board showing search, filters, and `Demo Listing` badges
   - `docs/screenshots/job-details.png` – Job details & apply form
   - `docs/screenshots/student-dashboard.png` – Student dashboard & application tracking
   - `docs/screenshots/recruiter-dashboard.png` – Recruiter dashboard & applicant management
   - `docs/screenshots/admin-dashboard.png` – Admin dashboard & moderation
3. Embed each saved image below using standard Markdown:

```md
![Home Page](docs/screenshots/home.png)
![Jobs Board](docs/screenshots/jobs-board.png)
![Job Details](docs/screenshots/job-details.png)
![Student Dashboard](docs/screenshots/student-dashboard.png)
![Recruiter Dashboard](docs/screenshots/recruiter-dashboard.png)
![Admin Dashboard](docs/screenshots/admin-dashboard.png)
```

---

## Project Architecture

```text
React + Vite SPA (Vercel)
   │  credentials: 'include' (HTTP-only JWT cookie)
   ▼
Express 5 REST API (Render)
   ├── Security Middleware (Headers, CORS, Rate Limiter, NoSQL Sanitizer)
   ├── Auth Middleware (JWT verify + Role-Based Access Control)
   ├── Controllers (Auth, Jobs, Applications, Resumes, Notifications, Admin)
   └── Mongoose Models (User, Job, Application, Notification)
          │
          ▼
   MongoDB Atlas  (+ Cloudinary for PDF Resume storage)
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed diagrams and request flows.

---

## Folder Structure

```text
HireConnect/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/       # Navbar, JobCard, JobSearch, auth & UI primitives
│   │   ├── context/          # AuthContext & useAuth hook
│   │   ├── layouts/          # MainLayout (Navbar + Outlet + Footer)
│   │   ├── pages/            # Home, Jobs, JobDetails, Login, Register, Student/Recruiter/Admin Dashboards
│   │   ├── services/         # api.js, authService, jobService, applicationService, resumeService, notificationService, adminService
│   │   └── utils/            # Validation and formatting helpers
│   ├── .env.example
│   ├── vercel.json           # SPA rewrite config for Vercel
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/           # MongoDB connection (db.js)
│   │   ├── controllers/      # auth, health, job, application, resume, notification, admin
│   │   ├── middlewares/      # authMiddleware, errorMiddleware, securityMiddleware
│   │   ├── models/           # User, Job, Application, Notification
│   │   ├── routes/           # Express v5 routers mounted under /api/v1
│   │   ├── utils/            # jwt.js, cloudinary.js, seedAdmin.js, seedJobs.js
│   │   ├── app.js            # Express app setup
│   │   └── index.js          # Server bootstrap
│   ├── tests/                # Node native integration test suite (api.test.js)
│   ├── .env.example
│   └── package.json
├── docs/                     # Architecture, API, Schema, Security, Deployment, Learning Notes
├── render.yaml               # Render deployment blueprint
└── README.md
```

---

## Installation & Local Startup

### Prerequisites

- Node.js v20.19+ (`mongoose 9.13.2` engine requirement; tested with Node `v26.14.0`)
- MongoDB Atlas cluster or local MongoDB URI

### 1. Backend Setup (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` with your real `MONGODB_URI` and a strong `JWT_SECRET` (recommended: 32+ random characters). Start the API server:

```bash
npm run dev
```

The API listens on `http://localhost:5000` (check health at `GET /api/v1/health`).

Optional: Seed 20 fictional demo job listings (safe to re-run; skips existing demo jobs):

```bash
npm run seed:jobs
```

Optional: Seed an Admin account using environment variables:

```bash
ADMIN_EMAIL=admin@yourdomain.com ADMIN_PASSWORD=StrongAdminPassword123 npm run seed:admin
```

### 2. Frontend Setup (`client/`)

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### 3. Running Tests & Checks

```bash
# Backend integration tests
cd server
npm test

# Frontend lint & production build
cd client
npm run lint
npm run build
```

---

## Documentation Index

- [Architecture Guide](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Security Guide](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Beginner Learning Notes & Interview Prep](docs/LEARNING_NOTES.md)

---

## Future Improvements

- Email notifications (SMTP / Resend) for shortlisted and selected candidates
- Full-text MongoDB Atlas Search index for faster skill and description matching
- End-to-end Playwright browser tests against a live ephemeral MongoDB instance
