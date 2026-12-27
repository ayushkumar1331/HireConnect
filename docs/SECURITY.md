# HireConnect Security Design

## 1. Authentication & Session Security
- Passwords are never stored in plain text and are excluded from queries by default (`select: false` in `User.js`).
- `bcrypt` hashes passwords with 12 salt rounds in a Mongoose `pre('save')` hook.
- JWTs are stored in an `HttpOnly` cookie (`hireconnect_token`), inaccessible to `document.cookie` / XSS scripts.
- In production (`NODE_ENV=production`), cookies use `SameSite=None; Secure=true` with `app.set('trust proxy', 1)` for safe cross-origin HTTPS delivery.

## 2. Authorization & Ownership Enforcement
- All user IDs (`req.user.id`) and roles (`req.user.role`) come strictly from the verified JWT payload, never from `req.body` or `req.query`.
- Public registration explicitly restricts roles to `Student` or `Recruiter`; `Admin` accounts cannot be self-registered.
- Every sensitive action verifies resource ownership:
  - Recruiter can only edit/delete jobs where `job.recruiter === req.user.id`.
  - Recruiter can only view applicants or update application status for jobs they own.
  - Student can only view their own applications (`{ student: req.user.id }`) and mark their own notifications read.
  - Admin endpoints are locked behind `protect, authorizeRoles('Admin')`, and admins cannot suspend themselves.

## 3. Input Validation, Sanitization & File Upload Safety
- All controllers validate ObjectIds (`mongoose.isValidObjectId`), lengths, enums, and URLs (`^https?://`).
- `sanitizeInputs` middleware strips keys starting with `$` or containing `.` to neutralize MongoDB operator injection (`$ne`, `$gt`).
- PDF uploads enforce a 5 MB limit and verify the `%PDF-` magic bytes header rather than trusting the filename alone.

## 4. Network & HTTP Controls
- `app.disable('x-powered-by')` removes framework fingerprinting.
- `securityHeaders` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and production `Strict-Transport-Security`.
- CORS enforces an explicit `CLIENT_URL` origin allowlist with `credentials: true`.
- Sliding-window rate limiters protect `/auth/login`, `/auth/register`, and `/resumes/upload`.
