# Coffee Shop Order Management System

A production-ready fullstack application for managing coffee shop orders, featuring a **FastAPI backend** and a **React frontend** with role-based access control, payment integration, and real-time notifications.

---

## Project Structure

```
.
├── backend/              # Python FastAPI REST API
│   ├── app/              # Application code
│   ├── requirements.txt  # Python dependencies
│   ├── README.md         # Backend documentation
│   └── TECHNICAL_DESIGN.md
│
└── frontend/             # React TypeScript SPA
    ├── src/              # Source code
    ├── package.json      # npm dependencies
    ├── README.md         # Frontend documentation
    └── TECHNICAL_DESIGN.md
```

---

## Features

### User Roles

**Managers**
- Full access to all features
- View and manage any order
- Advance order status through workflow: **Waiting → Preparation → Ready → Delivered**
- Access to manager-only dashboard

**Customers**
- Browse menu with variations and pricing
- Place orders with custom selections
- Track order status
- View order details

### Core Functionality

- **JWT Authentication** — Role embedded in token payload, no separate header
- **Menu Management** — Complete catalog with base prices and variations
- **Order Placement** — Cart system with real-time price calculation
- **Payment Integration** — External payment service at `https://challenge.trio.dev/api/v1/payment`
- **Notification Integration** — External notification service for status updates
- **Status Workflow** — Strict transitions: Waiting → Preparation → Ready → Delivered
- **Order Tracking** — Real-time status visibility for customers

---

## Quick Start

### Prerequisites

- **Backend:** Python 3.9+
- **Frontend:** Node.js 18+
- **Database:** SQLite (development) / PostgreSQL (production)

### Run the Full Stack

**Terminal 1 — Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Backend runs at **http://localhost:8000**

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at **http://localhost:3000**

---

## Default Credentials

| Username | Password | Role |
|----------|----------|------|
| `manager` | `manager123` | Manager |
| `customer` | `customer123` | Customer |

---

## API Endpoints

### Authentication
```
POST /auth/token          # Login (returns JWT)
```

### Menu
```
GET /menu                 # View all products and variations
```

### Orders
```
POST   /orders            # Place new order (triggers payment)
GET    /orders/{id}       # View order details
PATCH  /orders/{id}/status # Advance order status (Manager only)
```

---

## Architecture

### Backend (Python + FastAPI)

**Tech Stack:**
- **FastAPI** — Async-first, auto-generated OpenAPI docs
- **SQLAlchemy 2.x** — ORM with SQLite (dev) / PostgreSQL (production)
- **JWT (python-jose)** — Stateless authentication
- **httpx** — Async HTTP client for external services

**Key Design Decisions:**
- Status transitions enforced via `STATUS_TRANSITIONS` dictionary
- Payment integration gates order creation (no orphaned orders)
- Notification service is non-fatal (logs errors but doesn't block)
- CORS enabled for frontend origin

See [backend/TECHNICAL_DESIGN.md](backend/TECHNICAL_DESIGN.md) for detailed architecture.

### Frontend (React + TypeScript)

**Tech Stack:**
- **React 18** — Component-based UI
- **TypeScript** — Type safety across API boundary
- **Vite** — Lightning-fast builds and HMR
- **Tailwind CSS** — Utility-first styling
- **React Router v6** — Client-side routing with role guards
- **Axios** — HTTP client with interceptors

**Key Design Decisions:**
- Context API for auth state (no Redux needed)
- JWT decoded client-side for role-based routing
- Axios interceptors for token injection and 401 handling
- Protected routes enforce authentication + manager access

See [frontend/TECHNICAL_DESIGN.md](frontend/TECHNICAL_DESIGN.md) for detailed architecture.

---

## Development Workflow

### Backend Development

```bash
cd backend
source venv/bin/activate

# Run server with auto-reload
uvicorn app.main:app --reload

# View API docs
open http://localhost:8000/docs
```

### Frontend Development

```bash
cd frontend

# Development server
npm run dev

# TypeScript check
npm run build

# Lint
npm run lint
```

### Testing the Integration

1. **Start Backend:** `cd backend && uvicorn app.main:app --reload`
2. **Start Frontend:** `cd frontend && npm run dev`
3. **Login as Customer:** `customer` / `customer123`
4. **Browse menu** and add items to cart
5. **Place order** (watch terminal for payment service logs)
6. **Note order ID** from confirmation screen
7. **Logout** and login as **Manager:** `manager` / `manager123`
8. **Go to Manager Dashboard**
9. **Lookup order** by ID
10. **Advance status** (watch terminal for notification service logs)
11. **Logout** and login back as **Customer**
12. **View order details** to see updated status

---

## Production Deployment

### Backend

**Railway / Render / AWS ECS**
1. Set environment variables:
   ```
   DATABASE_URL=postgresql://...
   SECRET_KEY=<generate with openssl rand -hex 32>
   ```
2. Deploy with Dockerfile (add if needed)
3. Run migrations with Alembic

### Frontend

**Vercel / Netlify / S3+CloudFront**
1. Build: `npm run build` (generates `/dist`)
2. Set environment variable:
   ```
   VITE_API_BASE_URL=https://api.yourdomain.com
   ```
3. Deploy static files
4. Configure SPA routing (404 → index.html)

---

## Environment Variables

### Backend (.env)
```bash
SECRET_KEY=your-super-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
DATABASE_URL=sqlite:///./coffee_shop.db
PAYMENT_SERVICE_URL=https://challenge.trio.dev/api/v1/payment
NOTIFICATION_SERVICE_URL=https://challenge.trio.dev/api/v1/notification
```

### Frontend (.env)
```bash
VITE_API_BASE_URL=http://localhost:8000
```

---

## Catalog

| Product | Base Price | Variations |
|---------|-----------|------------|
| **Latte** | $4.00 | Pumpkin Spice (+$0.50), Vanilla (+$0.30), Hazelnut (+$0.40) |
| **Espresso** | $2.50 | Single Shot (+$0.00), Double Shot (+$1.00) |
| **Macchiato** | $4.00 | Caramel (+$0.50), Vanilla (+$0.30) |
| **Iced Coffee** | $3.50 | Regular (+$0.00), Sweetened (+$0.30), Extra Ice (+$0.20) |
| **Donuts** | $2.00 | Glazed (+$0.00), Jelly (+$0.30), Boston Cream (+$0.50) |

---

## Project Highlights

### Senior Engineer Principles

**Code Quality:**
- Comments explain **why**, not **what**
- Production trade-offs documented inline
- Clean separation of concerns
- No magic numbers or hard-coded values

**Architecture:**
- Stateless JWT for horizontal scalability
- Service layer isolates external integrations
- Type safety across frontend-backend boundary
- SOLID principles applied (single responsibility, open/closed)

**Documentation:**
- Technical Design documents analyze alternatives
- READMEs provide complete setup instructions
- API contracts defined in TypeScript interfaces
- Deployment guides for multiple platforms

### What Would Be Added in Production

**Backend:**
- Alembic for database migrations
- User registration and management
- Rate limiting on order endpoint
- Idempotency keys for payment retries
- Structured logging (JSON) with request IDs
- Automated tests (pytest)

**Frontend:**
- Automated testing (Vitest + Playwright)
- React Query for server state management
- Real-time updates via WebSocket
- Toast notifications
- Error tracking (Sentry)
- Performance monitoring

**DevOps:**
- Docker Compose for local development
- CI/CD pipeline (GitHub Actions)
- Kubernetes manifests for production
- Monitoring (Prometheus + Grafana)
- Log aggregation (CloudWatch / Datadog)

---

## Technical Stack Rationale

### Why FastAPI?
- Async-native for non-blocking I/O (payment/notification services)
- Auto-generated OpenAPI docs
- Pydantic validation catches errors before business logic

### Why React + TypeScript?
- Industry standard with largest ecosystem
- TypeScript catches API mismatches at compile time
- React's component model scales to large teams

### Why Vite?
- 100x faster than Create React App
- Native ESM, instant HMR
- Optimal production builds with Rollup

### Why Context API (no Redux)?
- Minimal client state (mostly server-driven)
- Avoid over-engineering for 5-6 routes
- Zero dependencies, built-in React feature

---

## License

This project is for demonstration purposes as part of a technical assessment for a Fullstack (React.js & Python) position.

---

## Support

For questions or issues:
1. Check [backend/README.md](backend/README.md) for backend setup
2. Check [frontend/README.md](frontend/README.md) for frontend setup
3. Review Technical Design documents for architecture details
