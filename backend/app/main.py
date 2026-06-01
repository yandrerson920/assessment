import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.routers import auth, menu, orders

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

# Create tables on startup. In production, use Alembic migrations so schema
# changes are versioned and applied without data loss.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Coffee Shop Order Management API",
    description=(
        "RESTful API for managing coffee shop orders.\n\n"
        "**Default credentials**\n"
        "- Manager: `manager` / `manager123`\n"
        "- Customer: `customer` / `customer123`\n\n"
        "Authenticate via `POST /auth/token` to receive a Bearer token."
    ),
    version="1.0.0",
)

# CORS configuration to allow frontend access
# In production, restrict origins to your deployed frontend domain(s)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Vite dev server
        "http://127.0.0.1:3000",
        # Add production frontend URLs here
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(menu.router)
app.include_router(orders.router)


@app.get("/health", tags=["Health"])
async def health_check() -> dict:
    return {"status": "healthy"}
