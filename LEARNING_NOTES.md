# HireConnect – My Learning Notes

Early day-by-day notes while building **HireConnect** (Days 1–3). For current architecture, security, authentication, application flow, and interview preparation notes, see [docs/LEARNING_NOTES.md](docs/LEARNING_NOTES.md).

---

## Day 1: Project Setup, React + Vite & Tailwind CSS

### Why the project is split into `client/` (and later `server/`)
Instead of putting React directly in the main `HireConnect/` folder, the frontend lives inside `client/`. That way, when the Node/Express backend is added in `server/`, frontend packages (`react`, `vite`, `tailwindcss`) and backend packages (`express`, `mongoose`) each have their own `package.json` and don't mix.

### Tailwind CSS v4 with Vite
Older tutorials use `tailwind.config.js` and `postcss.config.js`, which aren't needed here because Tailwind v4 uses a Vite plugin:
- Added `tailwindcss()` in `client/vite.config.js`.
- Added `@import "tailwindcss";` in `client/src/index.css`.

### React Router & Shared Layout
- `client/src/App.jsx` wraps all routes (`/`, `/jobs`, `/login`, `/register`) inside `<MainLayout />`.
- `client/src/layouts/MainLayout.jsx` renders `<Navbar />`, `<Outlet />`, and `<Footer />`. `<Outlet />` acts as a placeholder where React Router swaps in whichever page matches the URL, so I don't have to copy-paste the navbar and footer onto every page.
- `NavLink` in `Navbar.jsx` automatically gives `isActive` so the current page link can be highlighted without writing manual URL checks.

### Making Components Reusable (`JobSearch.jsx` and `JobCard.jsx`)
- `JobCard.jsx` just takes a `job` prop and displays it (with a green pill for `Internship` and indigo for `Full-Time`), so both `FeaturedJobs.jsx` and `JobsPage.jsx` reuse the same card component.
- `JobSearch.jsx` is used on both `HomePage.jsx` and `JobsPage.jsx` by passing an `onSearch` function as a prop:
  - On `HomePage.jsx`, submitting navigates to `/jobs?q=...&location=...&type=...` using `useNavigate()`.
  - On `JobsPage.jsx`, submitting updates the URL query string using `useSearchParams()`, and the job list filters right away from those URL params. Keeping filters in the URL also means refreshing or sharing the link keeps the search.

### Real Errors & Fixes from Day 1
- **`oxlint` warning in `Footer.jsx` (`react(purity)`):** Calling `new Date().getFullYear()` inside the component function triggered a React purity warning. Moving `const currentYear = new Date().getFullYear()` above the `Footer` function fixed it.
- **`oxlint` warning in `JobSearch.jsx` (`react(set-state-in-effect)`):** I originally used `useEffect` to sync `initialQuery`, `initialLocation`, and `initialType` back into `useState`. The linter warned against calling `setState` synchronously inside `useEffect` because it causes an extra render. Removing that `useEffect` and passing `key={`${query}|${location}|${type}`}` to `<JobSearch />` in `JobsPage.jsx` resets the inputs cleanly whenever URL filters clear or change.
- **VS Code Source Control showing lots of files:** Right after `git init`, VS Code showed every file in `client/` as untracked (`U`). That just meant they hadn't been committed yet—the important part is checking `.gitignore` so `node_modules/` and `dist/` stay ignored.
- **GitHub HTTPS push rejection:** `git push` failed with `Password authentication is not supported for Git operations`. GitHub doesn't accept account passwords over HTTPS anymore; it needs browser sign-in via Git Credential Manager or a Personal Access Token.

---

## Day 2: Authentication UI, Controlled Forms & Validation

### Controlled Components (`useState`, `value`, `onChange`)
In React, a controlled input gets its displayed value from React state instead of managing its own value in the DOM:
- `LoginPage.jsx` and `RegisterPage.jsx` each keep one `formData` object in `useState` instead of separate state variables for every single field.
- One `handleChange` function handles both text inputs and checkboxes by checking `type === 'checkbox' ? checked : value` and updating `[name]: nextValue`.
- Typing in a field also clears that specific field's error (`errors[name]`) so the error disappears as soon as the user starts fixing it.

### Handling Form Submit (`onSubmit` and `event.preventDefault()`)
- Normal HTML forms reload the entire browser page when submitted, which would wipe out React state. Calling `event.preventDefault()` inside `handleSubmit` stops the reload so JavaScript can validate the form first.
- Adding `noValidate` on `<form>` stops the browser's built-in validation popups so our own custom error messages appear consistently below each input.

### Keeping Validation & Reusable UI Clean
In Day 1, both `LoginPage.jsx` and `RegisterPage.jsx` had duplicated input markup and password show/hide logic. On Day 2 I split the repeated pieces out:
- `client/src/components/ui/FormInput.jsx`: Handles the label, optional icon, password eye toggle (`showPassword`), red error border, and accessible attributes (`aria-invalid`, `aria-describedby`, `role="alert"`).
- `client/src/components/ui/Button.jsx`: Handles `primary`/`secondary` styles and an `isLoading` spinner state (`aria-busy`).
- `client/src/components/auth/AuthCard.jsx`: Shared card wrapper, Day 2 frontend-only notice banner, and bottom link between `/login` and `/register`.
- `client/src/utils/authValidation.js`: Plain JavaScript functions (`isValidEmail`, `validateLoginForm`, `validateRegisterForm`) that return an `errors` object keyed by field name (`email`, `password`, `confirmPassword`, `fullName`, `acceptedTerms`). Keeping them in a separate `.js` file also made it easy to test validation directly with `node` without launching a browser.

### What Day 2 Intentionally Does *Not* Do
- No fake login, no redirecting to a fake dashboard, and no saving passwords in `localStorage`. When all fields are valid, the form briefly shows a loading state (cleaned up with `useRef` + `useEffect` unmount cleanup) and displays a message stating the backend isn't connected yet.

### Real Debugging Note from Day 2
- When testing `/login` and `/register` on the Vite dev server, Vite 8 threw `Error: Found another Vite dev process for this project at http://127.0.0.1:5173/`. Running the check on `--port 5174 --bypass-lock` avoided colliding with the existing Vite process/lock on `5173`.

---

## Day 3: Express Backend Setup & MongoDB Connection

### How the Backend Is Organized (`server/`)
Using `"type": "module"` in `server/package.json` lets the backend use ES `import`/`export` syntax just like the React frontend, and `"dev": "node --watch src/index.js"` restarts the server automatically on edits without installing `nodemon`.

Files in `server/src/`:
- `index.js`: Loads environment variables (`import 'dotenv/config'`), connects to MongoDB first, and starts listening on `PORT`.
- `app.js`: Sets up Express middlewares (`cors` for `http://localhost:5173` and `express.json()` to parse JSON bodies), mounts `healthRoutes` under `/api/v1`, and attaches error middlewares at the bottom.
- `routes/healthRoutes.js`: Maps `GET /health` to `getHealthStatus` (so the full URL is `GET /api/v1/health`).
- `controllers/healthController.js`: Sends `200` with `{ success: true, message: "HireConnect API is running" }`.
- `middlewares/errorMiddleware.js`: `notFoundHandler` catches unknown routes (`404`), and `errorHandler` formats errors as JSON (`{ success: false, message }`) in one place.
- `config/db.js`: Holds `connectDB()` using Mongoose so database connection logic isn't mixed into `index.js` or `app.js`.
- `models/.gitkeep` and `utils/.gitkeep`: Empty-folder placeholders so Git keeps those directories ready for upcoming days.

### Current Startup Flow (`server/src/index.js`)
Originally on Day 3, `server/src/index.js` waited for `await connectDB()` before calling `app.listen(PORT)` so the server exited if MongoDB failed. **Current behavior:** `index.js` validates `JWT_SECRET`, calls `app.listen(PORT)` immediately so `GET /api/v1/health` always responds, and connects/retries MongoDB in the background every 10 seconds. Database-backed routes return `503 DATABASE_UNAVAILABLE` until Atlas connects.

### Environment Variables & `.gitignore`
- `server/.env` stores local config (`PORT=5000`, `MONGODB_URI`, `CLIENT_URL=http://localhost:5173`, `JWT_SECRET`, `JWT_EXPIRES_IN`) and is excluded from Git by the root `.gitignore` (`git check-ignore -v server/.env`).
- `server/.env.example` is committed to Git with placeholder values only (`MONGODB_URI=your_mongodb_connection_string`) so anyone cloning the repo knows which variables are required without exposing real credentials.

### Real Errors & Debugging Experiences from Day 3
- **`npm --prefix server init -y` wrote to the wrong folder:** Unlike `npm install`, `npm init` ignored `--prefix server` and created a `package.json` in the root `HireConnect/` folder instead of `server/`. Caught it in the terminal output, deleted the accidental root `package.json`, and ran `npm init -y` after `cd server`.
- **`srv.address()` returned `null` in test script:** When testing `server/src/app.js` on port `0`, reading `srv.address().port` immediately after `app.listen(0)` threw `TypeError: Cannot destructure property 'port' of 'srv.address(...)' as it is null`. `app.listen()` binds asynchronously, so waiting for the `'listening'` event fixed it.
- **Testing missing `MONGODB_URI`:** Running `node src/index.js` while `MONGODB_URI=` is blank in `server/.env` exits with code `1` and prints `Failed to start server: MONGODB_URI is not set...`, confirming the startup guard works before adding an Atlas cluster string.
