# HireConnect – Job & Internship Portal

**HireConnect** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) Job and Internship Portal built step by step.

> **Current Milestone: Day 1 – Project Setup & Frontend Foundation**

## Tech Stack

- **Frontend:** React 19 (Vite), Tailwind CSS v4 (`@tailwindcss/vite`), React Router (`react-router-dom`), Lucide Icons (`lucide-react`)
- **Backend (Planned for upcoming days):** Node.js, Express.js, MongoDB

## Project Structure

```text
HireConnect/
├── client/                  # React + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── components/      # Reusable UI components (Navbar, Hero, JobSearch, etc.)
│   │   ├── data/            # Realistic sample job and category data
│   │   ├── layouts/         # Shared page layout (Navbar + Outlet + Footer)
│   │   ├── pages/           # Route pages (Home, Jobs, Login, Register)
│   │   ├── App.jsx          # Client-side router configuration
│   │   ├── index.css        # Tailwind CSS v4 entry point
│   │   └── main.jsx         # React DOM entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js       # Vite + React + Tailwind v4 plugin config
├── .gitignore
└── README.md
```

## Day 1 Features Implemented

- Responsive navigation bar with mobile drawer toggle
- Hero section and interactive job search bar
- Popular job & internship categories grid (links directly to filtered listings)
- Featured jobs & internships section with realistic sample data
- Jobs listing page with keyword, location, job type, and category filtering
- Clean Login and Register UI pages (backend authentication scheduled for later milestones)

## Getting Started

### Prerequisites

- Node.js (v18+ recommended; verified with Node v24)
- npm

### Installation & Local Development

1. Navigate to the frontend directory:

   ```bash
   cd client
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the Vite development server:

   ```bash
   npm run dev
   ```

4. Open the local URL printed in the terminal (typically `http://localhost:5173`).

### Available Scripts (inside `client/`)

- `npm run dev` – Start the Vite development server
- `npm run build` – Build the production bundle into `client/dist`
- `npm run preview` – Preview the production build locally
- `npm run lint` – Run `oxlint` across the frontend source files
