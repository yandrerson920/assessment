from typing import List

from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.catalog import MENU_CATALOG
from app.schemas import MenuItem, MenuVariation

router = APIRouter(prefix="/menu", tags=["Menu"])


@router.get("", response_model=List[MenuItem])
async def get_menu(_: object = Depends(get_current_user)) -> List[MenuItem]:
    """Returns the full menu: all products, their base prices, and every
    available variation with its price change."""
    return [
        MenuItem(
            product=name,
            base_price=details["base_price"],
            variations=[
                MenuVariation(name=var, price_change=change)
                for var, change in details["variations"].items()
            ],
        )
        for name, details in MENU_CATALOG.items()
    ]
