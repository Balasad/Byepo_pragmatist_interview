# Multi-Tenant Feature Flag Management System

A secure, high-performance SaaS-like feature-flag management platform. This system implements static Super Admin hosts, dynamically registered Organization Admins with full CRUD capabilities over scoped feature flags, and End Users that can securely verify flag states.

---

## 1. Project Directory Layout

The workspace is organized into a shared Node.js/Express backend API and three independent React/TypeScript frontend applications running on isolated ports:

```
├── backend/                   # Node.js + Express REST API (Port 4000)
├── super-admin-frontend/      # Super Admin Portal (Port 5174)
├── admin-frontend/            # Organization Admin Portal (Port 5175)
└── user-frontend/             # End User Portal (Port 5176)
```

---

## 2. Ports and URLs

| Component | Port | Address | Description |
| :--- | :---: | :--- | :--- |
| **Express Backend** | `4000` | [http://localhost:4000](http://localhost:4000) | REST API & health checks. |
| **Super Admin Frontend** | `5174` | [http://localhost:5174](http://localhost:5174) | Host dashboard to register/list organizations. |
| **Admin Frontend** | `5175` | [http://localhost:5175](http://localhost:5175) | Org Admin portal to signup, login, and CRUD flags. |
| **User Frontend** | `5176` | [http://localhost:5176](http://localhost:5176) | End User portal to verify active flags. |
| **Prisma Studio** | `5555` | [http://localhost:5555](http://localhost:5555) | Local visual database viewer. |
| **MySQL Database** | `3306` | `localhost:3306` | Docker MySQL instance (`ff-mysql`). |

---

## 3. Local Startup Guide

To get the entire stack running, start the following sessions:

### Step 1: Verify the Database
Ensure your MySQL docker container is active.
```powershell
docker ps
```
If it is not running, start it using your Docker Desktop or shell commands.

### Step 2: Launch the Backend
Open a terminal, navigate to `backend`, and start the dev server:
```powershell
cd backend
npm run dev
```
*Note: Make sure your `.env` contains the correct `DATABASE_URL`.*

### Step 3: Launch the Frontends
Open three separate terminal sessions to start the respective frontends:

* **Super Admin Portal** (Port 5174):
  ```powershell
  cd super-admin-frontend
  npm run dev
  ```

* **Organization Admin Portal** (Port 5175):
  ```powershell
  cd admin-frontend
  npm run dev
  ```

* **End User Portal** (Port 5176):
  ```powershell
  cd user-frontend
  npm run dev
  ```

---

## 4. Default Static Credentials

### Super Admin (Static Environment Settings)
* **Email:** `superadmin@byepo.com`
* **Password:** `password123`

---

## 5. Database Inspection

### View and Edit Data (Prisma Studio GUI)
To visually inspect organizations, users, and feature flags in your browser:
1. Open a terminal in the `backend/` directory.
2. Run:
   ```powershell
   npx prisma studio
   ```
3. Open **[http://localhost:5555](http://localhost:5555)** in your web browser.

### Inspect via Command Line (MySQL Shell)
To run raw SQL statements:
```powershell
# Open MySQL shell
docker exec -it ff-mysql mysql -u root -ppassword feature_flags

# Example Query
SELECT * FROM FeatureFlag;
```

---

## 6. Running Integration Tests

We have written a comprehensive integration test suite with 17 assertions covering authentication pipelines, role-based controls, transaction integrity, and feature flag scoping using **Vitest** and **Supertest**.

To run tests:
1. Open a terminal in the `backend/` directory.
2. Run:
   ```powershell
   npm test
   ```
