import enum
from datetime import datetime

from sqlalchemy import Column, DateTime, Enum, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class OrderStatus(str, enum.Enum):
    WAITING = "Waiting"
    PREPARATION = "Preparation"
    READY = "Ready"
    DELIVERED = "Delivered"


# Encodes the allowed status transitions as a mapping rather than a chain of
# if-statements so new states can be added in one place without touching
# business logic elsewhere.
STATUS_TRANSITIONS: dict[OrderStatus, OrderStatus] = {
    OrderStatus.WAITING: OrderStatus.PREPARATION,
    OrderStatus.PREPARATION: OrderStatus.READY,
    OrderStatus.READY: OrderStatus.DELIVERED,
}


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    status = Column(Enum(OrderStatus), default=OrderStatus.WAITING, nullable=False)
    total_price = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    # Stores the username of whoever placed the order.
    # In production this would be a FK to a proper users table.
    customer_id = Column(String, nullable=True)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_name = Column(String, nullable=False)
    variation = Column(String, nullable=False)
    base_price = Column(Float, nullable=False)
    variation_price = Column(Float, nullable=False)
    item_price = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")
