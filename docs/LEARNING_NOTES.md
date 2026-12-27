# HireConnect – Beginner-Friendly Learning Notes & Interview Prep

This guide explains how every part of HireConnect works in plain English, plus key MERN interview questions based on our actual code.

---

## 1. What is an Application Model & How Are User, Job, and Application Related?

- **User (`User.js`)**: Represents people using HireConnect (`Student`, `Recruiter`, or `Admin`).
- **Job (`Job.js`)**: Represents a job or internship posting. Each Job stores `recruiter: ObjectId` pointing to the `User` who created it (**One-to-Many**: one Recruiter can post many Jobs).
- **Application (`Application.js`)**: Acts as the bridge (junction collection) connecting a **Student** (`User`) and a **Job**:
  - `student`: `ObjectId` referencing `User`
  - `job`: `ObjectId` referencing `Job`
  - `coverLetter`: text explaining why the student fits the role
  - `resumeUrl`: optional link or uploaded Cloudinary PDF link
  - `status`: `'Applied' | 'Reviewed' | 'Shortlisted' | 'Rejected' | 'Selected'`
  - `timestamps`: `createdAt` and `updatedAt` managed automatically by Mongoose.

Why a unique compound index `{ student: 1, job: 1 }`?
Even if we check `Application.findOne({ student, job })` in JavaScript before saving, two rapid clicks at the exact same millisecond could pass that check simultaneously (a **race condition**). Putting `{ unique: true }` on `(student, job)` makes MongoDB itself reject the second insert with error code `11000`, which our controller converts into `409 Conflict`.

---

## 2. How a Student Applies for a Job (`POST /api/v1/applications/:jobId`)

1. `protect` middleware verifies the HTTP-only JWT cookie and sets `req.user = { id, role }`.
2. `authorizeRoles('Student')` blocks unauthenticated users (`401`) and Recruiters (`403`).
3. Controller checks `mongoose.isValidObjectId(jobId)` (`400` if malformed) and looks up `Job.findById(jobId)` (`404` if missing).
4. Checks whether `applicationDeadline` has passed (`400` if closed).
5. Validates `coverLetter` (20–3000 chars) and optional `resumeUrl`.
6. Checks `Application.findOne({ student: req.user.id, job: job._id })` (`409` if already applied).
7. Creates the `Application` with `student: req.user.id` and `status: 'Applied'` (ignoring any `student` or `status` sent from the frontend!).
8. Creates two database notifications: confirmation for the student and a new-applicant alert for the recruiter.

---

## 3. How a Recruiter Sees Applicants & Updates Status

- **Viewing applicants (`GET /api/v1/applications/job/:jobId`)**:
  - Only `Recruiter` role allowed.
  - Fetches the `Job` and checks `job.recruiter.toString() === req.user.id`. If another recruiter tries to spy on applicants, the server returns `403 Forbidden`.
  - Uses `.populate('student', 'fullName email role')` and explicitly formats safe fields so passwords or internal fields are never exposed.
- **Updating status (`PATCH /api/v1/applications/:applicationId/status`)**:
  - Validates `applicationId` and checks that `req.body.status` is in `['Applied', 'Reviewed', 'Shortlisted', 'Rejected', 'Selected']`.
  - Loads the `Application` and its `Job`, verifies `job.recruiter.toString() === req.user.id`, saves the new status, and creates a `STATUS_UPDATED` notification for the student.

---

## 4. Top MERN Interview Questions (Based on HireConnect)

1. **Why store JWT in an `HttpOnly` cookie instead of `localStorage`?**
   - `localStorage` can be read by any JavaScript running on the page (vulnerable to XSS attacks). An `HttpOnly` cookie cannot be read by JavaScript at all, and the browser sends it automatically when `credentials: 'include'` is set.
2. **Why did we add `GET /api/v1/auth/session` alongside `GET /api/v1/auth/me`?**
   - Calling `/auth/me` on initial page load returns `401 Unauthorized` for every logged-out visitor, polluting browser console errors. `/auth/session` returns `200 { authenticated: false, user: null }` when no valid cookie exists, while `/auth/me` remains `protect`-guarded for strict API clients.
3. **How do you prevent horizontal privilege escalation (IDOR) in Express?**
   - Never trust `userId` or `studentId` from `req.body` or `req.query`. Always derive the acting user from `req.user.id` (from the verified JWT) and explicitly check resource ownership (`job.recruiter.toString() === req.user.id`) before returning or modifying data.
4. **How do you prevent duplicate job applications reliably?**
   - Combine an application-level `findOne` check (clean `409` message) with a MongoDB unique compound index `{ student: 1, job: 1 }` and catch `error.code === 11000` to handle concurrent requests safely.
5. **Why validate PDF uploads by reading `%PDF-` magic bytes instead of just `file.name.endsWith('.pdf')`?**
   - Any malicious file can be renamed to `malware.pdf`. Inspecting the first 5 bytes (`%PDF-`) on the server buffer guarantees the file actually has a PDF header, alongside a strict 5 MB payload limit.
6. **What happens with cookies when deploying React on Vercel and Express on Render?**
   - Because Vercel and Render are on different domains (cross-site), `SameSite=Lax` blocks cookies on cross-origin `fetch`. In production (`NODE_ENV=production`), HireConnect sets `SameSite=None; Secure=true` and `app.set('trust proxy', 1)`, paired with an explicit `CLIENT_URL` CORS allowlist.

---

## 5. Errors Encountered & How We Fixed Them

1. **`ERR_CONNECTION_REFUSED` & `Failed to load job listings` on `localhost:5000`:**
   - **Root cause #1 (External):** MongoDB Atlas returned `MongooseServerSelectionError` because the current IP address was not whitelisted in **Atlas → Security → Network Access**.
   - **Root cause #2 (Backend startup):** `server/src/index.js` previously waited for `await connectDB()` *before* calling `app.listen(PORT)`. Whenever Atlas was unreachable or slow to reconnect, Express never opened port `5000` at all.
   - **Fix:** `server/src/index.js` now binds to port `5000` immediately after validating `JWT_SECRET` and retries MongoDB connection in the background every 10 seconds. `GET /api/v1/health` reports live `{ database: "connected" | "disconnected" }`, and a `requireDatabaseConnection` middleware returns a clear `503 DATABASE_UNAVAILABLE` JSON error on DB routes until Atlas connects.
2. **Express 5 `req.query` type safety bug in `jobController.js`:**
   - **Root cause:** In Express 5, `req.query` is a read-only getter returning a fresh object on each access, so mutating it in middleware does not persist. Passing an object query like `?title[$ne]=test` could crash `.trim()` with a `500 TypeError`.
   - **Fix:** Added `getQueryString(value)` in `server/src/controllers/jobController.js` so every search/filter parameter is safely validated as a string before calling `.trim()`.
3. **Test suite missing `NODE_ENV=test`:**
   - **Root cause:** `server/tests/api.test.js` mocks Mongoose models without connecting to MongoDB, so without `NODE_ENV=test` the new `requireDatabaseConnection` guard returned `503` (and rate limiters did not skip in test mode).
   - **Fix:** Set `process.env.NODE_ENV = 'test'` at the top of `server/tests/api.test.js`.
