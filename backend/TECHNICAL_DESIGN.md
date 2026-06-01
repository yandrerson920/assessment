# Technical Design — Coffee Shop Order Management API

## Problem Summary

Build a RESTful API for a coffee shop that supports two user roles (Manager and Customer), manages orders through a strict status lifecycle, and integrates with external payment and notification services.

---

## Approach

### Language & Framework: Python + FastAPI

**Why FastAPI over alternatives (Django REST, Flask, Express.js):**

- FastAPI is async-native, which matters here because every order write and every status update involves an outbound HTTP call to an external service. Blocking on those calls in a synchronous framework would stall threads unnecessarily.
- Built-in Pydantic validation means request body errors are caught before any business logic runs, with automatic 422 responses.
- Auto-generated OpenAPI/Swagger documentation comes for free and is invaluable for evaluators and future consumers.
- Flask and Express are viable but require more glue code for validation, serialization, and async handling.

**Trade-off:** FastAPI's async model requires care with SQLAlchemy (synchronous ORM). In a high-traffic production setting I would consider switching to SQLAlchemy's async session or a fully async ORM like SQLModel or Tortoise ORM. For this challenge scope, synchronous SQLAlchemy sessions managed per-request are clean and correct.

---

## Data Model

```
Order
  id            PK
  status        Enum(Waiting, Preparation, Ready, Delivered)
  total_price   Float
  created_at    DateTime
  customer_id   String (username of the placing user)

OrderItem
  id              PK
  order_id        FK → Order
  product_name    String
  variation       String
  base_price      Float
  variation_price Float
  item_price      Float   (= base_price + variation_price, stored for auditability)
```

**Why store `item_price` redundantly?**
Prices can change over time. Storing the price at time of purchase ensures historical orders remain accurate even if the catalog is updated.

**Database choice: SQLite (dev) → PostgreSQL (production)**
SQLite requires zero setup and is appropriate for a local demo. PostgreSQL handles concurrent writes, supports row-level locking, and is the standard choice for production APIs. The switch requires only a `DATABASE_URL` change since SQLAlchemy abstracts the dialect.

---

## Authentication & Authorization

**JWT with role in payload (as required)**

Each token carries `{ "sub": "username", "role": "manager|customer" }`. The server validates the token signature on every request and extracts the role without a database lookup, keeping request latency low.

**Why not session-based auth?**
Sessions require server-side state (in-memory or Redis), which complicates horizontal scaling. JWTs are stateless and portable across multiple server instances.

**Why not API keys?**
API keys don't carry role information by default and require a database lookup per request to resolve the key to a user and role.

**Trade-off:** JWTs cannot be revoked before expiry without a token blacklist. For this challenge, short expiry times (30 min default) are a reasonable mitigation. In production, a Redis-backed blacklist or refresh-token rotation pattern would be appropriate.

---

## Status Transition Design

The status machine is encoded as a dictionary:

```
STATUS_TRANSITIONS = {
    Waiting: Preparation,
    Preparation: Ready,
    Ready: Delivered,
}
```

When a manager calls `PATCH /orders/{id}/status`, the next status is looked up from the map. If the order is at `Delivered` (absent from the map), a 400 error is returned. This approach:

- Is O(1) to evaluate
- Makes adding or reordering statuses a one-line change
- Keeps the business rule in a single, obvious location

**Alternative considered:** A state machine library (e.g., `transitions`). Rejected as over-engineering for four states.

---

## External Service Integration

### Payment Service

The order write is gated behind a successful payment response. The sequence is:

1. Validate all catalog items and calculate total.
2. Call `POST /api/v1/payment` with the total.
3. Only if payment succeeds → persist the `Order` and `OrderItem` rows.

This prevents orphaned orders from failed payments.

**Failure handling:**
- `PaymentError` (non-2xx from the service) → HTTP 402
- `httpx.HTTPError` (network failure) → HTTP 503

### Notification Service

Called after `PATCH /orders/{id}/status` commits. Notification failure is **non-fatal**: the database is the system of record. The status has already changed, so rolling it back due to a notification failure would be incorrect. The failure is logged and printed but does not propagate to the client.

---

## Project Structure Analysis

```
app/
├── main.py             Entry point — keeps startup logic centralized
├── config.py           All configuration via Pydantic-settings — no scattered os.getenv()
├── database.py         Engine and session factory — one place to swap the DB
├── models.py           ORM layer — includes STATUS_TRANSITIONS alongside the model it governs
├── schemas.py          Separate from models to avoid tight coupling between DB and API shapes
├── auth.py             Auth logic + FastAPI dependency functions (reusable across routers)
├── catalog.py          Isolated from models — pricing is a business concern, not a DB concern
├── routers/            One file per resource — standard FastAPI convention, easy to navigate
└── services/           External integrations isolated from business logic
```

**Key decisions:**
- `schemas.py` is kept separate from `models.py`. This allows the API shape to evolve independently of the database schema — a common production need.
- `STATUS_TRANSITIONS` lives in `models.py` because it is tightly coupled to `OrderStatus`. Moving it elsewhere (e.g., into the router) would scatter related logic.
- `catalog.py` is not part of the ORM. In production, moving catalog data into the database with a management interface would allow live updates without redeploys.

---

## What I Would Add in a Real Production System

| Concern | Approach |
|---|---|
| Database migrations | Alembic — versioned, reversible schema changes |
| User management | Registration endpoint, users table, admin panel |
| Input sanitization | Already handled by Pydantic, but add field-level length limits |
| Rate limiting | `slowapi` middleware on `POST /orders` |
| Idempotency | Idempotency key header on `POST /orders` to safely retry without double-charging |
| Observability | Structured JSON logs + request ID middleware + metrics (Prometheus) |
| Secret management | AWS Secrets Manager / HashiCorp Vault — not `.env` files |
| CI/CD | GitHub Actions: lint (ruff), type-check (mypy), tests (pytest), Docker build |
| Containerization | Dockerfile + docker-compose for local development parity |
