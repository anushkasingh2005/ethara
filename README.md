# ⬡ Ethara — Project Management Platform

A full-stack project management web app with role-based access control, task tracking, and a Kanban board interface.

![Ethara](https://img.shields.io/badge/Stack-Node.js%20%7C%20MySQL%20%7C%20Vanilla%20JS-blueviolet?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

---

## 📌 Features

- 🔐 **Authentication** — Signup, Login with JWT-based session management
- 👥 **Role-Based Access Control** — Admin and Member roles with different permissions
- 📁 **Project Management** — Create, edit, delete projects with team member assignment
- ✅ **Task Management** — Create tasks, assign to members, set priority & due dates
- 📊 **Kanban Board** — Visual task board with To Do / In Progress / Done columns
- 📈 **Dashboard** — Stats overview with animated counters (total, overdue, completed tasks)
- 💬 **Task Comments** — Comment on tasks for team communication
- 🕓 **Activity Log** — Auto-tracked task activity history
- ⚠️ **Overdue Detection** — Highlights tasks past their due date
- 🎨 **Animated UI** — Dark theme with smooth CSS animations and transitions

---

## 🗂️ Project Structure

```
Ethara/
├── backend/
│   ├── middleware/
│   │   └── auth.js           # JWT auth + adminOnly guard
│   ├── routes/
│   │   ├── auth.js           # Signup & Login
│   │   ├── projects.js       # Project CRUD
│   │   ├── tasks.js          # Task CRUD + comments + activity
│   │   └── users.js          # User listing
│   ├── db.js                 # MySQL connection pool
│   ├── server.js             # Express app entry point
│   ├── package.json
│   └── .env                  # Environment variables
│
└── frontend/
    ├── assets/
    │   ├── style.css         # Full UI styles + animations
    │   ├── app.js            # Shared utilities (auth, helpers)
    │   ├── api.js            # Real API client (use with backend)
    │   └── mock-api.js       # Mock API (use without backend)
    ├── index.html            # Login / Signup page
    ├── dashboard.html        # Stats dashboard
    ├── projects.html         # Projects grid
    └── project.html          # Kanban board (per project)
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| DB Driver | mysql2 |

---

## 🗄️ Database Schema

```sql
CREATE DATABASE ethara;
USE ethara;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'MEMBER') DEFAULT 'MEMBER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    created_by INT,
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE project_members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT,
    user_id INT,
    role ENUM('ADMIN', 'MEMBER') DEFAULT 'MEMBER',
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    assigned_to INT,
    created_by INT,
    status ENUM('TODO', 'IN_PROGRESS', 'DONE') DEFAULT 'TODO',
    priority ENUM('LOW', 'MEDIUM', 'HIGH') DEFAULT 'MEDIUM',
    due_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE task_comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT,
    user_id INT,
    comment TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE task_activity (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT,
    action VARCHAR(255),
    performed_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE auth_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    token TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## ⚙️ Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) v16+
- [MySQL](https://www.mysql.com/) v8+

### 1. Clone the repository

```bash
git clone https://github.com/your-username/ethara.git
cd ethara
```

### 2. Setup the database

Open MySQL and run the schema SQL above, or import it:

```bash
mysql -u root -p < schema.sql
```

### 3. Configure environment variables

Edit `backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ethara
DB_USER=root
DB_PASS=your_mysql_password
JWT_SECRET=ethara_super_secret_jwt_key_2024
```

### 4. Install backend dependencies

```bash
cd backend
npm install
```

### 5. Start the backend

```bash
npm run dev
```

Backend runs at `http://localhost:5000`

### 6. Run the frontend

**Option A — Open directly:**
```bash
start "" "frontend/index.html"
```

**Option B — Live Server (VS Code):**
Right-click `frontend/index.html` → **Open with Live Server**

**Option C — Serve via npx:**
```bash
cd frontend
npx serve .
```
Then open `http://localhost:3000`

---

## 🔌 Running Without Backend (Mock Mode)

The frontend includes a built-in mock API (`mock-api.js`) that works entirely offline using `localStorage`.

All pages already use `mock-api.js` by default. Just open `frontend/index.html` in a browser — no backend needed.

**Demo Accounts:**

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@ethara.com` | `admin123` |
| Member | `john@ethara.com` | `member123` |
| Member | `jane@ethara.com` | `member123` |

### Switching to Real Backend

Replace `mock-api.js` with `api.js` in all 4 HTML files:

```html
<!-- Change this -->
<script src="assets/mock-api.js"></script>

<!-- To this -->
<script src="assets/api.js"></script>
```

---

## 🔐 Role-Based Access

| Feature | Admin | Member |
|---------|-------|--------|
| Create / Edit / Delete Projects | ✅ | ❌ |
| Add / Remove Team Members | ✅ | ❌ |
| Create / Edit / Delete Tasks | ✅ | ❌ |
| Assign Tasks to Members | ✅ | ❌ |
| Update Task Status | ✅ | ✅ (own tasks only) |
| View Projects | ✅ (all) | ✅ (assigned only) |
| View Dashboard Stats | ✅ (all tasks) | ✅ (own tasks) |
| Add Comments | ✅ | ✅ |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login and get JWT |

### Projects
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/projects` | All users |
| POST | `/api/projects` | Admin only |
| GET | `/api/projects/:id` | Members of project |
| PUT | `/api/projects/:id` | Admin only |
| DELETE | `/api/projects/:id` | Admin only |

### Tasks
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/tasks/my` | All users |
| GET | `/api/tasks/stats/dashboard` | All users |
| GET | `/api/tasks/project/:id` | Project members |
| POST | `/api/tasks` | Admin only |
| PUT | `/api/tasks/:id` | Admin / Assigned member |
| DELETE | `/api/tasks/:id` | Admin only |
| GET | `/api/tasks/:id/comments` | All users |
| POST | `/api/tasks/:id/comments` | All users |
| GET | `/api/tasks/:id/activity` | All users |

### Users
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/users` | Admin only |
| GET | `/api/users/me` | All users |

---

## 📸 Pages Overview

| Page | File | Description |
|------|------|-------------|
| Login / Signup | `index.html` | Animated auth page with tab switching |
| Dashboard | `dashboard.html` | Stats cards + recent tasks list |
| Projects | `projects.html` | Project grid with member avatars |
| Kanban Board | `project.html` | Per-project task board (Todo/In Progress/Done) |

---

## 📄 License

MIT © 2026 Ethara
