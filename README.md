# Ticketing Management System - Frontend

This is the React.js frontend for the Ticketing Management System, built with Vite and Tailwind CSS.

## Tech Stack

- **React 19** - UI library
- **Vite** - Build tool and dev server
- **Tailwind CSS 3** - Utility-first CSS framework
- **React Router DOM** - Client-side routing
- **Axios** - HTTP client
- **Lucide React** - Icon library
- **Framer Motion** - Animation library

## Prerequisites

- Node.js 18+ and npm
- Backend server running on `http://localhost:1000`

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and set the backend API URL if different from default:
```
VITE_API_URL=http://localhost:1000/api
```

## Development

Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Build

Create a production build:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

## Project Structure

```
frontend/
├── src/
│   ├── components/       # Reusable components
│   │   ├── Layout.jsx
│   │   ├── Sidebar.jsx
│   │   └── ProtectedRoute.jsx
│   ├── contexts/         # React contexts
│   │   └── AuthContext.jsx
│   ├── pages/           # Page components
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── CreateIssue.jsx
│   │   └── ...
│   ├── services/        # API services
│   │   └── api.js
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── public/              # Static assets
├── .env                 # Environment variables
├── tailwind.config.js   # Tailwind configuration
├── vite.config.js       # Vite configuration
└── package.json
```

## Features

- ✅ Authentication with session management
- ✅ Protected routes
- ✅ Responsive sidebar navigation
- ✅ Modern UI with Tailwind CSS
- ✅ Role-based access control
- ✅ API integration with Axios
- 🚧 All page implementations (placeholders created)

## API Integration

The frontend communicates with the backend API using Axios. All API calls are configured in `src/services/api.js` with:

- Automatic credential inclusion
- Response/request interceptors
- Automatic redirect to login on 401 errors

## Authentication Flow

1. User logs in via `/login`
2. Credentials sent to `/api/auth/login`
3. Session created on backend
4. User redirected to `/dashboard`
5. Protected routes check authentication via `/api/auth/me`
6. Logout destroys session via `/api/auth/logout`

## Next Steps

The following pages need full implementation:
- Create Issue
- Admin/Customer/System Issues
- Assign Issues
- System Catalog & Templates
- Employees Management
- Upload Excel
- Admins Management
- Pages Management
- Roles & Permissions
- Reports
- Settings

Each page currently has a placeholder component in `src/pages/`.
