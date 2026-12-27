# HireConnect Deployment Guide

## 1. MongoDB Atlas Setup
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user with read/write permissions.
3. In **Network Access**, allow connections from your Render outbound IPs (or `0.0.0.0/0` for Render dynamic IPs with strong DB user credentials).
4. Copy the connection string (`mongodb+srv://...`) for `MONGODB_URI`.

## 2. Backend Deployment on Render
The repository includes `render.yaml` at the root.

1. Push your repository to GitHub (after reviewing `git status` and ensuring no `.env` files are staged).
2. In Render, click **New + -> Blueprint** (or **Web Service** pointing to `server/`):
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/v1/health`
3. Set Environment Variables in Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your_mongodb_atlas_uri>`
   - `CLIENT_URL=https://your-vercel-app.vercel.app`
   - `JWT_SECRET=<random_32+_char_secret>`
   - `JWT_EXPIRES_IN=7d`
   - Optional Cloudinary vars (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)
4. Optional: Run `npm run seed:admin` in Render Shell with `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars to create your Admin user.

## 3. Frontend Deployment on Vercel
The repository includes `client/vercel.json` with SPA fallback rewrites so refreshing routes like `/jobs` or `/student/dashboard` does not return a 404.

1. In Vercel, import the GitHub repository and set **Root Directory** to `client`.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Add Environment Variable:
   - `VITE_API_URL=https://your-render-api.onrender.com/api/v1`
4. Deploy, then copy your Vercel domain and add it to `CLIENT_URL` on Render so CORS and `SameSite=None` cookies work properly.
