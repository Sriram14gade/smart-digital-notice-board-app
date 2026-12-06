# Smart Digital Notice Board System

A campus announcement board with a public display screen and a staff-only management console. The original dark navy/blue visual direction is retained while the application is organized into separate frontend and backend projects.

## What is included

- React 18 + Vite frontend
- Express API with MongoDB/Mongoose persistence
- Admin and faculty sign-in using JWT and bcrypt password hashes
- Public read-only notice display
- Create, edit and delete notice workflows (deletion is admin-only)
- Department/category filtering fields and optional expiry dates
- Socket.IO updates for new, edited and deleted notices
- Persistent emergency alert records, with admin-only clearing
- Helmet, request rate limiting, input size limits and explicit CORS allow-list

## Project layout

```text
smart-notice-board-pro/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminView.jsx
│   │   │   └── DisplayView.jsx
│   │   ├── lib/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seedAdmin.js
│   │   └── server.js
│   └── .env.example
├── render.yaml
├── vercel.json
└── .gitignore
```

## Requirements

- Node.js 20 LTS or newer
- A MongoDB database (MongoDB Atlas is suitable for a hosted demo)

## Run locally

### 1. Configure MongoDB and backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env`. Set a real MongoDB connection string and a unique random `JWT_SECRET` of at least 32 characters. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters) and `ADMIN_NAME`. Do not commit `.env`.

```bash
npm run seed:admin
npm run dev
```

The API health endpoint is `http://localhost:5000/health`.

### 2. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:5000`.

```bash
npm run dev
```

Open `http://localhost:5173`. The display screen is public. Use **Staff Login** with the admin credentials configured in the backend environment.

## Create a faculty account

There is deliberately no public sign-up route. Create faculty accounts through a trusted administrator workflow. Example one-time command from the `backend` folder after configuring `.env`:

```bash
node --input-type=module -e "import 'dotenv/config'; import mongoose from 'mongoose'; import bcrypt from 'bcryptjs'; import User from './src/models/User.js'; await mongoose.connect(process.env.MONGODB_URI); const email='faculty@example.edu'; const password='ReplaceThisWithAUniquePassword12!'; await User.create({name:'Faculty Member',email,passwordHash:await bcrypt.hash(password,12),role:'faculty'}); await mongoose.disconnect();"
```

Replace the example identity and password before running it. Do not share credentials in GitHub or chat.

## Deploy backend to Render

1. Push this repository to GitHub.
2. Create a Render **Web Service** from the repository.
3. Set Root Directory to `backend`, Build Command to `npm install`, Start Command to `npm start`, and Health Check Path to `/health`.
4. Add environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (at least 32 random characters), `JWT_EXPIRES_IN=8h`, and `CLIENT_ORIGINS=https://YOUR-VERCEL-DOMAIN`.
5. Deploy and verify `/health` returns `status: ok` and `database: connected`.

## Deploy frontend to Vercel

1. Import the same GitHub repository into Vercel.
2. Set Root Directory to `frontend` and framework to Vite.
3. Set `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com` as a build environment variable.
4. Build Command: `npm run build`; Output Directory: `dist`.
5. Deploy. Add the final Vercel domain to Render's `CLIENT_ORIGINS` and redeploy the backend.

## Before real campus-wide use

This is a deployable project foundation, not a certified institutional platform. Complete these steps before using it for official notices:

- Run dependency installation and production builds on your own machine/CI; this workspace could not complete dependency installation because the package registry request timed out.
- Test admin/faculty/public flows, expiry, reconnects and emergency alert persistence using a real MongoDB database.
- Add institutional approval, audit logs, backup/restore tests, monitoring and a privacy policy.
- Configure a managed file-storage provider before accepting file uploads. The current UI supports an external attachment URL only; it does not upload files.
- Emergency alerts persist in MongoDB, but this version does not yet provide an alert history screen or automatic expiry policy.
- JWTs are held in sessionStorage in the browser. For a higher-security institutional deployment, consider an HttpOnly Secure SameSite cookie session and a formal security review.
- Configure MongoDB network access and database credentials using least privilege. Do not use a publicly open database rule as a permanent setting.

## API overview

- `GET /health`
- `GET /api/emergency/active`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)
- `GET /api/notices/active` (public)
- `GET /api/notices` (staff)
- `POST /api/notices` (admin/faculty)
- `PATCH /api/notices/:id` (admin/faculty; faculty can edit their own notices)
- `DELETE /api/notices/:id` (admin only)

Socket.IO clients can receive public notice updates. Publishing and clearing emergency alerts require authenticated staff; clearing is admin-only.
