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
# 1. Navigate to backend directory
cd backend

# 2. Create and activate a virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment (optional — defaults work out of the box)
cp .env.example .env

# 5. Start the server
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

## Environment Variables

Create a `.env` file (copy from `.env.example`):

```bash
SECRET_KEY=your-super-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
DATABASE_URL=sqlite:///./coffee_shop.db
PAYMENT_SERVICE_URL=https://challenge.trio.dev/api/v1/payment
NOTIFICATION_SERVICE_URL=https://challenge.trio.dev/api/v1/notification
```

**Production Note:** Generate a secure `SECRET_KEY` with:
```bash
openssl rand -hex 32
```

---

## API Endpoints

### Authentication

```
POST /auth/token
```

**Request:** OAuth2 form data with `username` and `password`

**Response:** 
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "token_type": "bearer"
}
```

Include the token in subsequent requests:
```
Authorization: Bearer <access_token>
```

The JWT payload contains `{"sub": "username", "role": "manager|customer"}` for RBAC.

---

### Menu

```
GET /menu
```

**Access:** Any authenticated user

**Response:**
```json
[
  {
    "product": "Latte",
    "base_price": 4.0,
    "variations": [
      {"name": "Pumpkin Spice", "price_change": 0.5},
      {"name": "Vanilla", "price_change": 0.3},
      {"name": "Hazelnut", "price_change": 0.4}
    ]
  }
]
```

---

### Orders

#### Place a New Order

```
POST /orders
```

**Access:** Any authenticated user

**Request:**
```json
{
  "items": [
    {"product": "Latte", "variation": "Vanilla"},
    {"product": "Donuts", "variation": "Glazed"}
  ]
}
```

**Critical Requirement:** Calls external payment service before creating order:
- `POST https://challenge.trio.dev/api/v1/payment` with `{"value": TOTAL_IN_CENTS}`
- Displays full payment response in terminal
- Order only created if payment succeeds (HTTP 2xx)
- Returns 402 if payment fails, 503 if service unavailable

**Response:**
```json
{
  "id": 1,
  "status": "Waiting",
  "items": [...],
  "total_price": 6.3,
  "created_at": "2026-06-01T22:00:00"
}
```

---

#### View Order Details

```
GET /orders/{id}
```

**Access:** Any authenticated user

**Response:**
```json
{
  "id": 1,
  "status": "Waiting",
  "items": [
    {
      "product_name": "Latte",
      "variation": "Vanilla",
      "base_price": 4.0,
      "variation_price": 0.3,
      "item_price": 4.3
    }
  ],
  "total_price": 6.3,
  "created_at": "2026-06-01T22:00:00"
}
```

---

#### Advance Order Status

```
PATCH /orders/{id}/status
```

**Access:** Manager only (returns 403 for customers)

**No request body** — automatically advances to the next status in sequence:
- Waiting → Preparation
- Preparation → Ready
- Ready → Delivered
- Delivered → 400 error (already in final state)

**Critical Requirement:** Calls external notification service after status update:
- `POST https://challenge.trio.dev/api/v1/notification` with `{"status": "NEW_STATUS"}`
- Displays full notification response in terminal
- Notification failure is logged but does NOT roll back the status update

**Response:**
```json
{
  "id": 1,
  "status": "Preparation",
  "items": [...],
  "total_price": 6.3,
  "created_at": "2026-06-01T22:00:00"
}
```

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
├── main.py             # FastAPI app, startup, CORS, router registration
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

## Key Features

### Authentication & Authorization

- **JWT with role in payload** (not as separate header)
- **Stateless:** No database lookup per request
- **RBAC:** Manager-only endpoints enforced via `require_manager` dependency

### Status Workflow

Status transitions are strictly enforced via `STATUS_TRANSITIONS` dictionary:

```python
STATUS_TRANSITIONS = {
    OrderStatus.WAITING: OrderStatus.PREPARATION,
    OrderStatus.PREPARATION: OrderStatus.READY,
    OrderStatus.READY: OrderStatus.DELIVERED,
}
```

Attempting to advance a "Delivered" order returns HTTP 400.

### Payment Integration

Order creation is **gated behind payment success**:
1. Validate items against catalog
2. Calculate total price
3. Call external payment service
4. **Only if payment succeeds** → persist order to database
5. On payment failure → return 402 (no orphaned orders)

### Notification Integration

Status updates trigger **non-fatal notification calls**:
- Called after database commit (status already updated)
- Failure is logged but does NOT roll back the transaction
- The database is the system of record, not the notification service

### CORS Support

CORS middleware allows frontend access:
```python
allow_origins=["http://localhost:3000"]  # Vite dev server
```

In production, add your deployed frontend URLs.

---

## Catalog with Pricing

| Product | Base Price | Variations |
|---------|-----------|------------|
| **Latte** | $4.00 | Pumpkin Spice (+$0.50), Vanilla (+$0.30), Hazelnut (+$0.40) |
| **Espresso** | $2.50 | Single Shot (+$0.00), Double Shot (+$1.00) |
| **Macchiato** | $4.00 | Caramel (+$0.50), Vanilla (+$0.30) |
| **Iced Coffee** | $3.50 | Regular (+$0.00), Sweetened (+$0.30), Extra Ice (+$0.20) |
| **Donuts** | $2.00 | Glazed (+$0.00), Jelly (+$0.30), Boston Cream (+$0.50) |

---

## Production Considerations

### What's Implemented

- JWT authentication with role-based access control
- Async HTTP clients for external services (payment, notification)
- Clean separation: routers, services, models, schemas
- Error handling for payment/notification failures
- SQLAlchemy ORM with type hints
- OpenAPI documentation (auto-generated)

### What Would Be Added in Production

| Concern | Approach |
|---------|----------|
| **Database** | PostgreSQL instead of SQLite for concurrency |
| **Migrations** | Alembic for versioned schema changes |
| **User Management** | Registration endpoint, users table, password hashing |
| **Rate Limiting** | `slowapi` middleware on `/orders` to prevent abuse |
| **Idempotency** | Idempotency key header on `POST /orders` for safe retries |
| **Logging** | Structured JSON logs with request IDs, ship to Datadog/CloudWatch |
| **Secret Management** | AWS Secrets Manager / HashiCorp Vault (not `.env` files) |
| **Testing** | pytest with fixtures, 80%+ coverage |
| **CI/CD** | GitHub Actions: lint (ruff), type-check (mypy), tests, Docker build |
| **Monitoring** | Prometheus metrics, Sentry for error tracking |

---

## Deployment

### Docker (Optional)

Create a `Dockerfile`:
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Build and run:
```bash
docker build -t coffee-shop-api .
docker run -p 8000:8000 -e DATABASE_URL=postgresql://... coffee-shop-api
```

### Cloud Platforms

**Railway / Render / Fly.io:**
1. Connect GitHub repository
2. Set environment variables (esp. `DATABASE_URL` for PostgreSQL)
3. Deploy automatically on push

**AWS ECS / Google Cloud Run:**
1. Build Docker image
2. Push to ECR / GCR
3. Create service with environment variables
4. Expose on port 8000

---

## Troubleshooting

**"Module not found" errors?**
- Ensure you're in the virtual environment: `source venv/bin/activate`
- Reinstall dependencies: `pip install -r requirements.txt`

**Payment service errors?**
- Check terminal output for full payment service response
- Verify `PAYMENT_SERVICE_URL` is correct
- Test connectivity: `curl -X POST https://challenge.trio.dev/api/v1/payment -d '{"value": 100}'`

**Database locked errors?**
- SQLite doesn't handle concurrent writes well
- Switch to PostgreSQL for production
- Restart the server if database is corrupted

---

## License

This project is for demonstration purposes as part of a technical assessment.

