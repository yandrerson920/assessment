# Coffee Shop Order Management API

A production-ready RESTful API for managing coffee shop orders, built with **FastAPI**, **SQLAlchemy**, and **JWT authentication**.

---

## Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | FastAPI | Async-first, auto-generates OpenAPI docs, excellent DX with Pydantic validation |
| ORM | SQLAlchemy 2.x | Battle-tested, supports multiple databases, clean migration path via Alembic |
| Database | SQLite (dev) | Zero-config for local development; swap for PostgreSQL in production via `DATABASE_URL` |
| Auth | JWT (python-jose) | Stateless, role embedded in payload — no extra DB call per request |
| HTTP Client | httpx | Native async support for calling external payment/notification services |

---

## Setup

```bash
# 1. Create and activate a virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment (optional — defaults work out of the box)
cp .env.example .env

# 4. Start the server
uvicorn app.main:app --reload
```

The API is now live at **http://localhost:8000**.

Interactive documentation:
- Swagger UI → http://localhost:8000/docs
- ReDoc → http://localhost:8000/redoc

---

## Default Users

| Username | Password | Role |
|---|---|---|
| `manager` | `manager123` | Manager |
| `customer` | `customer123` | Customer |

---

## Endpoints

### Authentication

```
POST /auth/token
```

Returns a Bearer JWT. Include it in subsequent requests as:
```
Authorization: Bearer <token>
```

### Menu

```
GET /menu          — View all products, variations, and pricing (any authenticated user)
```

### Orders

```
POST   /orders                — Place a new order (any authenticated user)
GET    /orders/{id}           — View order details (any authenticated user)
PATCH  /orders/{id}/status    — Advance order status (Manager only)
```

Status sequence (strictly enforced): **Waiting → Preparation → Ready → Delivered**

---

## Usage Examples

```bash
# 1. Get a token (customer)
TOKEN=$(curl -s -X POST http://localhost:8000/auth/token \
  -d "username=customer&password=customer123" | jq -r .access_token)

# 2. View the menu
curl -s http://localhost:8000/menu \
  -H "Authorization: Bearer $TOKEN" | jq

# 3. Place an order
ORDER=$(curl -s -X POST http://localhost:8000/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"product":"Latte","variation":"Vanilla"},{"product":"Donuts","variation":"Glazed"}]}')
echo $ORDER | jq

ORDER_ID=$(echo $ORDER | jq .id)

# 4. View order details
curl -s http://localhost:8000/orders/$ORDER_ID \
  -H "Authorization: Bearer $TOKEN" | jq

# 5. Advance order status (manager)
MANAGER_TOKEN=$(curl -s -X POST http://localhost:8000/auth/token \
  -d "username=manager&password=manager123" | jq -r .access_token)

curl -s -X PATCH http://localhost:8000/orders/$ORDER_ID/status \
  -H "Authorization: Bearer $MANAGER_TOKEN" | jq
```

---

## Project Structure

```
app/
├── main.py             # FastAPI app, startup, router registration
├── config.py           # Pydantic-settings configuration (reads .env)
├── database.py         # SQLAlchemy engine, session factory, Base
├── models.py           # ORM models: Order, OrderItem, OrderStatus, STATUS_TRANSITIONS
├── schemas.py          # Pydantic request/response schemas
├── auth.py             # JWT creation/validation, RBAC dependencies
├── catalog.py          # Static menu catalog (single source of truth for pricing)
├── routers/
│   ├── auth.py         # POST /auth/token
│   ├── menu.py         # GET /menu
│   └── orders.py       # POST /orders, GET /orders/{id}, PATCH /orders/{id}/status
└── services/
    ├── payment.py      # External payment service client
    └── notification.py # External notification service client
```

---

## Production Considerations

- Replace SQLite with **PostgreSQL** for concurrent writes and connection pooling.
- Use **Alembic** for database migrations instead of `create_all`.
- Move user management into a proper **users table** with registration/admin flows.
- Add **rate limiting** on the order placement endpoint to prevent abuse.
- Use a secure random **SECRET_KEY** (e.g., `openssl rand -hex 32`) stored in a secrets manager, not `.env`.
- Add **structured logging** and ship logs to an aggregation service (e.g., Datadog, CloudWatch).
- Wrap the payment + DB write in an **idempotency layer** to safely handle retries.
