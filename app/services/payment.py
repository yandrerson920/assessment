import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


class PaymentError(Exception):
    pass


async def process_payment(total_amount: float) -> dict:
    """Calls the external payment service and returns the parsed response.

    The external service expects the amount as an integer number of cents,
    so $6.30 is sent as 630.

    Raises PaymentError if the service returns a non-2xx status.
    Raises httpx.HTTPError for network-level failures (caller maps to 503).
    """
    # Convert dollars to cents to satisfy the payment service's integer requirement.
    value_in_cents = round(total_amount * 100)

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            settings.PAYMENT_SERVICE_URL,
            json={"value": value_in_cents},
        )

    data = response.json()

    # Per requirements: display the full payment service response in the terminal.
    print(f"[Payment Service] Status: {response.status_code} | Response: {data}")
    logger.info("Payment service response: status=%s body=%s", response.status_code, data)

    if not response.is_success:
        raise PaymentError(f"Payment failed (HTTP {response.status_code}): {data}")

    return data
