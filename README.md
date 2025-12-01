This is the frontend of the Project Management App.
Built using:

React

TypeScript

Vite

TailwindCSS

ShadCN UI components

TanStack Query / Query Client

Context/Auth handling

✨ Features

User Registration & Login

JWT-based protected pages

Project Dashboard

Create, Update, Delete Projects

Task Management inside project

Modern UI (ShadCN, Tailwind)

API integration with backend

Form validation

Toast notifications

📂 Folder Structure
client/
│── index.html
│── src/
│   │── App.tsx
│   │── main.tsx
│   │── index.css
│   ├── components/   (UI Components)
│   ├── hooks/        (Custom Hooks)
│   ├── lib/
│   │   ├── api.ts (API instance)
│   │   ├── auth.tsx (Auth logic)
│   │   ├── queryClient.ts
│   ├── pages/
│       ├── login.tsx
│       ├── register.tsx
│       ├── dashboard.tsx
│       ├── projects.tsx
│       ├── project-detail.tsx
│       ├── not-found.tsx

🛠 Installation
1️⃣ Install dependencies
npm install

2️⃣ Start development server
npm run dev


Frontend starts at:
👉 http://localhost:5173
 (Vite default)

🔌 API Setup

Open src/lib/api.ts
Update the backend URL:

export const API_BASE_URL = "http://localhost:5000";

🔐 Authentication Flow

User logs in

Frontend stores JWT in local storage (or memory)

All API calls send token

Protected routes redirect unauthenticated users

📦 Build for Production
npm run build

🧪 Testing Manually

Login

Create a project

Add tasks

Update/delete

Dashboard updates automatically

📜 License

MIT
