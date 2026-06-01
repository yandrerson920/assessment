from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, field_validator

from app.models import OrderStatus


# --- Auth ---

class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None


# --- Menu ---

class MenuVariation(BaseModel):
    name: str
    price_change: float


class MenuItem(BaseModel):
    product: str
    base_price: float
    variations: List[MenuVariation]


# --- Orders ---

class OrderItemRequest(BaseModel):
    product: str
    variation: str


class OrderRequest(BaseModel):
    items: List[OrderItemRequest]

    @field_validator("items")
    @classmethod
    def items_not_empty(cls, v: list) -> list:
        if not v:
            raise ValueError("Order must contain at least one item")
        return v


class OrderItemResponse(BaseModel):
    product_name: str
    variation: str
    base_price: float
    variation_price: float
    item_price: float

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: int
    status: OrderStatus
    items: List[OrderItemResponse]
    total_price: float
    created_at: datetime

    model_config = {"from_attributes": True}
