# HireConnect Architecture

## Overview

HireConnect uses a decoupled client–server MERN architecture:

1. **Client (`client/`)**: A React 19 Single-Page Application (SPA) bundled with Vite and styled with Tailwind CSS v4.
2. **Server (`server/`)**: A stateless Express 5 REST API organized in MVC-style layers (`routes -> middlewares -> controllers -> models`).
3. **Database**: MongoDB Atlas accessed through Mongoose schemas with explicit indexes and schema-level validation.
4. **Object Storage (Optional)**: Cloudinary raw storage for student PDF resumes via signed REST uploads.

## Request Lifecycle

```text
Browser (React SPA)
  │  fetch(..., { credentials: 'include' })
  ▼
Express Pipeline (server/src/app.js)
  1. securityHeaders     -> Adds X-Content-Type-Options, X-Frame-Options, Referrer-Policy, HSTS
  2. cors                -> Verifies Origin against CLIENT_URL allowlist
  3. express.json()      -> Parses JSON bodies (1 MB limit)
  4. cookieParser()      -> Reads HTTP-only hireconnect_token cookie
  5. sanitizeInputs      -> Strips $-prefixed keys and dotted paths to prevent NoSQL operator injection
  6. Route Middleware    -> Rate limiters + protect (JWT) + authorizeRoles(...)
  7. Controller          -> Business logic, ownership verification, pagination, safe formatting
  8. errorMiddleware     -> Consistent JSON error responses without leaking production stack traces
```

## Authentication Flow

1. User registers or logs in via `/api/v1/auth/register` or `/api/v1/auth/login`.
2. Server hashes/verifies password with `bcryptjs` and signs a JWT (`{ userId, role }`).
3. Server attaches the JWT in an `HttpOnly` cookie (`hireconnect_token`).
   - Development: `SameSite=Lax`, `Secure=false`.
   - Production: `SameSite=None`, `Secure=true` (required for cross-origin Vercel + Render cookies).
4. On SPA mount, `AuthContext` calls `GET /api/v1/auth/session` (a non-401 probe returning `authenticated: false` when logged out) so visitors never see spurious 401 network errors.
5. Protected API endpoints use `protect` (`401` if unauthenticated) followed by `authorizeRoles(...)` (`403` if wrong role).
