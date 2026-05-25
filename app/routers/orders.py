import logging

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_manager
from app.catalog import MENU_CATALOG
from app.database import get_db
from app.models import Order, OrderItem, OrderStatus, STATUS_TRANSITIONS
from app.schemas import OrderRequest, OrderResponse
from app.services.notification import send_status_notification
from app.services.payment import PaymentError, process_payment

router = APIRouter(prefix="/orders", tags=["Orders"])
logger = logging.getLogger(__name__)


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def place_order(
    order_request: OrderRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> Order:
    """Place a new order.

    Validates every requested item against the catalog, computes the total,
    calls the payment service, and only persists the order if payment succeeds.
    All orders start in the Waiting status.
    """
    line_items = []
    total_price = 0.0

    for req_item in order_request.items:
        product = MENU_CATALOG.get(req_item.product)
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product '{req_item.product}' is not on the menu",
            )

        variation_price = product["variations"].get(req_item.variation)
        if variation_price is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Variation '{req_item.variation}' is not available for '{req_item.product}'",
            )

        base_price = product["base_price"]
        item_price = round(base_price + variation_price, 2)
        total_price += item_price

        line_items.append(
            {
                "product_name": req_item.product,
                "variation": req_item.variation,
                "base_price": base_price,
                "variation_price": variation_price,
                "item_price": item_price,
            }
        )

    total_price = round(total_price, 2)

    # Payment must succeed before the order is created. If it fails we return
    # an error and leave the database untouched — no orphaned orders.
    try:
        await process_payment(total_price)
    except PaymentError as exc:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(exc))
    except httpx.HTTPError as exc:
        logger.exception("Payment service unreachable")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Payment service unavailable: {exc}",
        )

    db_order = Order(
        status=OrderStatus.WAITING,
        total_price=total_price,
        customer_id=current_user.username,
    )
    db.add(db_order)
    db.flush()  # Obtain the auto-generated order ID before adding child rows.

    for item_data in line_items:
        db.add(OrderItem(order_id=db_order.id, **item_data))

    db.commit()
    db.refresh(db_order)
    return db_order


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: object = Depends(get_current_user),
) -> Order:
    """Returns full details for a specific order: items, pricing, status, and timestamp."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order {order_id} not found",
        )
    return order


@router.patch("/{order_id}/status", response_model=OrderResponse)
async def update_order_status(
    order_id: int,
    db: Session = Depends(get_db),
    _: object = Depends(require_manager),
) -> Order:
    """Manager-only endpoint that advances an order to the next status.

    The transition map enforces the strict sequence:
        Waiting → Preparation → Ready → Delivered

    After a successful update the notification service is called. A notification
    failure does NOT roll back the status change — the database is the system
    of record, and the notification is best-effort.
    """
    order = db.query(Order).filter(Order.id == order_id).first()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order {order_id} not found",
        )

    next_status = STATUS_TRANSITIONS.get(order.status)
    if next_status is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order is already in its final status: {order.status.value}",
        )

    order.status = next_status
    db.commit()
    db.refresh(order)

    try:
        await send_status_notification(next_status.value)
    except Exception:
        logger.exception("Notification service call failed for order %s", order_id)
        print(f"[Notification Service] Warning: failed to notify for order {order_id}")

    return order
