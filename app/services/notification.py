import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


async def send_status_notification(order_status: str) -> dict:
    """Calls the external notification service with the new order status.

    Notification failure is non-fatal — the caller should log a warning and
    continue rather than rolling back the status update, because the order
    state change has already been committed to the database.
    """
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            settings.NOTIFICATION_SERVICE_URL,
            json={"status": order_status},
        )

    data = response.json()

    # Per requirements: display the full notification service response in the terminal.
    print(f"[Notification Service] Status: {response.status_code} | Response: {data}")
    logger.info("Notification service response: status=%s body=%s", response.status_code, data)

    return data
