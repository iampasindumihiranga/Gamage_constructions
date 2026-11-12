# Goods Rental Management System - Frontend

Modern, mobile-responsive equipment rental management interface for a single construction tools and machinery rental shop in Sri Lanka.
Built with **React**, **Vite**, **Bootstrap 5**, **React Router**, and **Lucide React**.

---

## Prerequisites

- **Node.js**: v18.0+ or v20+ (tested with Node v24 LTS)
- **Package Manager**: npm v9+ (or v11+)
- **Backend Service**: Spring Boot running on `http://localhost:8080` (configured via `VITE_API_BASE_URL`)

---

## Directory Structure

```text
frontend/
├── src/
│   ├── components/
│   │   ├── BackendStatusBadge.jsx    # Real-time backend & MySQL connectivity check
│   │   ├── PageHeader.jsx            # Consistent title, subtitle & action buttons
│   │   ├── LoadingSpinner.jsx        # Accessible loading spinner
│   │   └── EmptyState.jsx            # Empty state feedback component
│   ├── layouts/
│   │   └── MainLayout.jsx            # Desktop navy sidebar + mobile collapsible drawer
│   ├── pages/
│   │   ├── DashboardPage.jsx         # Operations overview & live DB schema check
│   │   ├── LoginPage.jsx             # Admin/staff login interface
│   │   ├── PlaceholderPage.jsx       # Standardized phase preview for future modules
│   │   └── NotFoundPage.jsx          # 404 page
│   ├── services/
│   │   ├── api.js                    # Centralized Axios instance & error interceptor
│   │   ├── healthService.js          # Direct connection to /api/health & /api/health/ping
│   │   ├── authService.js            # Auth service placeholder (Phase 6)
│   │   ├── customerService.js        # Customer API placeholder (Phase 2)
│   │   ├── goodsService.js           # Equipment/Goods API placeholder (Phase 3)
│   │   ├── rentalService.js          # Rentals API placeholder (Phase 4)
│   │   ├── paymentService.js         # Payments API placeholder (Phase 5)
│   │   └── returnService.js          # Returns API placeholder (Phase 5)
│   ├── utils/
│   │   └── formatters.js             # Sri Lankan Rupees (LKR / Rs.) & date formatters
│   ├── App.jsx                       # React Router configuration
│   ├── main.jsx                      # App root with Bootstrap 5
│   └── index.css                     # Dark Navy & Teal responsive design system
├── .env                              # Local environment variables
├── .env.example                      # Template for environment variables
├── .gitignore                        # Git ignore rules for node_modules & build
├── index.html                        # HTML template with mobile viewport configuration
├── package.json                      # Dependencies & scripts
├── vite.config.js                    # Vite configuration (port 5173, host enabled)
└── README.md
```

---

## Configuration

The frontend connects to the Spring Boot backend via `VITE_API_BASE_URL` defined in `.env`:

```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_SHOP_NAME=Gamage Construction Equipment Rentals
VITE_CURRENCY_SYMBOL=Rs.
VITE_DEFAULT_LOCALE=en-LK
```

---

## How to Run in PowerShell

Open PowerShell in the project directory:

```powershell
# 1. Navigate to the frontend directory
cd frontend

# 2. Install dependencies (if not already installed)
npm install

# 3. Start the Vite development server
npm run dev
```

The frontend will be available at:
👉 **`http://localhost:5173`**

To test a production build:

```powershell
# Build the production bundle
npm run build

# Preview the production build locally
npm run preview
```
