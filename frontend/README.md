# Coffee Shop Frontend

A modern, responsive React application for managing coffee shop orders, built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**.

---

## Features

### For Customers
- **Browse Menu** — View all products with variations and pricing
- **Add to Cart** — Select variations and build your order
- **Place Orders** — Secure checkout with payment processing
- **Track Orders** — View order status and details

### For Managers
- **Manager Dashboard** — Look up and manage any order
- **Status Updates** — Advance orders through the workflow: Waiting → Preparation → Ready → Delivered
- **Order Details** — View complete order information and customer details

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | React 18 | Modern, component-based UI |
| Language | TypeScript | Type safety, better IDE support |
| Build Tool | Vite | Lightning-fast HMR, optimized builds |
| Styling | Tailwind CSS | Utility-first, responsive design |
| Routing | React Router v6 | Client-side routing with protected routes |
| HTTP Client | Axios | API communication with interceptors |
| Forms | React Hook Form | Performant form handling |

---

## Setup

### Prerequisites

- Node.js 18+ and npm (or yarn/pnpm)
- Backend API running at `http://localhost:8000`

### Installation

```bash
# 1. Navigate to frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Copy environment variables
cp .env.example .env

# 4. Start development server
npm run dev
```

The app will be available at **http://localhost:3000**

---

## Environment Variables

Create a `.env` file (copy from `.env.example`):

```bash
VITE_API_BASE_URL=http://localhost:8000
```

**Note:** In development, Vite's proxy rewrites `/api/*` requests to the backend, so CORS is not an issue. In production, set `VITE_API_BASE_URL` to your deployed backend URL.

---

## Default Credentials

| Username | Password | Role |
|----------|----------|------|
| `manager` | `manager123` | Manager |
| `customer` | `customer123` | Customer |

---

## Project Structure

```
frontend/
├── src/
│   ├── main.tsx                # Entry point
│   ├── App.tsx                 # Root component with routing
│   ├── index.css               # Global styles + Tailwind imports
│   ├── types.ts                # TypeScript interfaces for API
│   ├── api.ts                  # Axios instance + API service layer
│   ├── context/
│   │   └── AuthContext.tsx     # Authentication state management
│   ├── components/
│   │   ├── Layout.tsx          # Main layout with nav + footer
│   │   └── ProtectedRoute.tsx  # Route guard for auth + roles
│   └── pages/
│       ├── LoginPage.tsx       # Authentication
│       ├── MenuPage.tsx        # Browse menu + add to cart
│       ├── CheckoutPage.tsx    # Review cart + place order
│       ├── OrdersPage.tsx      # Order lookup
│       ├── OrderDetailPage.tsx # View order details
│       └── ManagerDashboard.tsx # Manager: update order status
├── index.html                  # HTML entry point
├── vite.config.ts              # Vite configuration
├── tailwind.config.js          # Tailwind theme customization
├── tsconfig.json               # TypeScript configuration
└── package.json                # Dependencies
```

---

## Available Scripts

```bash
npm run dev       # Start development server (http://localhost:3000)
npm run build     # TypeScript compile + production build → /dist
npm run preview   # Preview production build locally
npm run lint      # Run ESLint
```

---

## API Integration

The frontend communicates with the backend via REST API:

| Endpoint | Method | Purpose | Access |
|----------|--------|---------|--------|
| `/auth/token` | POST | Login, get JWT | Public |
| `/menu` | GET | Fetch menu items | Authenticated |
| `/orders` | POST | Place new order | Authenticated |
| `/orders/{id}` | GET | View order details | Authenticated |
| `/orders/{id}/status` | PATCH | Advance order status | Manager only |

### Authentication Flow

1. User logs in via `/login`
2. Backend returns JWT token
3. Token stored in `localStorage`
4. Axios interceptor adds `Authorization: Bearer <token>` to all requests
5. Token decoded to extract username and role for UI logic
6. On 401 error → auto-logout and redirect to `/login`

---

## Deployment

### Build for Production

```bash
npm run build
```

This generates optimized static files in the `/dist` folder.

### Deployment Options

**Vercel (Recommended)**
```bash
npm i -g vercel
vercel deploy
```

**Netlify**
1. Build the project: `npm run build`
2. Upload `/dist` folder to Netlify
3. Add `_redirects` file: `/* /index.html 200`

**AWS S3 + CloudFront**
1. Build: `npm run build`
2. Upload `/dist` to S3 bucket
3. Configure CloudFront for CDN + HTTPS
4. Set error page 404 → `/index.html` (for client-side routing)

**Environment Variables in Production:**
- Set `VITE_API_BASE_URL` to your deployed backend URL (e.g., `https://api.coffeeshop.com`)

---

## Key Features

### Role-Based Access Control

- **Protected Routes:** All routes except `/login` require authentication
- **Manager Routes:** `/manager` is only accessible to users with `role: manager` in JWT
- **Automatic Redirect:** Unauthenticated users → `/login`, Customers trying to access manager routes → `/menu`

### Cart Management

- Add items to cart with selected variations
- Real-time price calculation
- Remove items from cart
- Cart persists in component state (not localStorage — by design, cart clears on page refresh)

### Order Status Visualization

- Color-coded badges (Waiting → yellow, Preparation → blue, Ready → green, Delivered → gray)
- Progress bar showing 4-step workflow
- Manager can advance status with single click

### Responsive Design

- Mobile-first approach with Tailwind breakpoints
- Grid layouts collapse to single column on small screens
- Touch-friendly buttons (44x44px minimum)

---

## Production Considerations

**What's implemented:**
- TypeScript for type safety
- Protected routes with JWT authentication
- Axios interceptors for token management
- Responsive design
- Error handling and loading states

**What would be added in production:**
- Automated testing (Vitest + Playwright)
- React Query for server state caching
- Real-time order updates via WebSocket
- Toast notifications (react-hot-toast)
- Error tracking (Sentry)
- Analytics (Google Analytics)
- Pagination for large order lists
- PWA support (service workers)
- Dark mode toggle

---

## Troubleshooting

**Backend connection errors?**
- Ensure backend is running at `http://localhost:8000`
- Check Vite proxy configuration in `vite.config.ts`
- Verify CORS is enabled on backend

**CORS errors in production?**
- Set correct `VITE_API_BASE_URL` in `.env`
- Ensure backend allows your frontend origin in CORS middleware

**TypeScript errors?**
- Run `npm install` to ensure all types are installed
- Check `tsconfig.json` compiler options
- Restart VSCode/IDE to reload TypeScript server

---

## License

This project is for demonstration purposes as part of a technical assessment.
