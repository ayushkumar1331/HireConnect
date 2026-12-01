# HireConnect – Day 1 Learning Notes

## 1. Project Architecture (MERN Monorepo Layout)
- Kept the React + Vite frontend inside `client/` so the Node.js + Express + MongoDB backend can live in `server/` later without mixing dependencies or build configs.
- Added a root `.gitignore` to keep `node_modules/`, `dist/`, `.env` files, keys, and local secrets out of Git history across both `client/` and future `server/`.

## 2. Frontend Tooling
- **Vite (`vite` + `@vitejs/plugin-react`)**: Provides fast local development (`npm run dev`) and optimized production bundling (`npm run build`).
- **Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`)**: Integrated directly as a Vite plugin in `client/vite.config.js` and imported via `@import "tailwindcss";` in `client/src/index.css` (no `tailwind.config.js` needed).
- **React Router (`react-router-dom`)**: Enables multi-page navigation (`/`, `/jobs`, `/login`, `/register`) without reloading the browser.
- **Lucide Icons (`lucide-react`)**: Provides lightweight SVG icons as React components.

## 3. Core React Concepts Practiced
- **Layouts & Nested Routes (`MainLayout.jsx`)**: Renders a shared `Navbar` and `Footer` around `<Outlet />`, avoiding duplicate layout code across pages.
- **Reusable Components & Props (`JobCard.jsx`, `JobSearch.jsx`)**:
  - `JobCard` receives a `job` object via props and renders consistent styling for both Full-Time and Internship badges.
  - `JobSearch` accepts an `onSearch` callback prop so `HomePage` can redirect to `/jobs?...` while `JobsPage` updates filters in place.
- **Controlled Form Inputs (`useState`)**: Input fields in `JobSearch`, `LoginPage`, and `RegisterPage` stay synchronized with React state.
- **URL Search Parameters (`useSearchParams`)**: `JobsPage` stores `q`, `location`, `type`, and `category` in the URL query string so filters stay shareable and preserve state cleanly.
- **Render Purity & Key Reset (`oxlint` fixes)**:
  - Computed `currentYear` at module scope in `Footer.jsx` instead of calling `new Date()` inside render.
  - Used a React `key` on `<JobSearch />` in `JobsPage.jsx` to reset input defaults from URL params instead of calling `setState` inside `useEffect`.

## 4. Day 1 Scope Boundaries
- No backend APIs, database connections, or fake login flows were implemented yet; `LoginPage` and `RegisterPage` are frontend UI previews ready for Express + MongoDB integration in upcoming sessions.
