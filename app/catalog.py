from typing import Dict, Any

# Static catalog — the single source of truth for all product and pricing logic.
# In a production environment this would likely live in the database so managers
# could update it without a deploy, but a static catalog is perfectly appropriate
# for this challenge scope.
MENU_CATALOG: Dict[str, Any] = {
    "Latte": {
        "base_price": 4.00,
        "variations": {
            "Pumpkin Spice": 0.50,
            "Vanilla": 0.30,
            "Hazelnut": 0.40,
        },
    },
    "Espresso": {
        "base_price": 2.50,
        "variations": {
            "Single Shot": 0.00,
            "Double Shot": 1.00,
        },
    },
    "Macchiato": {
        "base_price": 4.00,
        "variations": {
            "Caramel": 0.50,
            "Vanilla": 0.30,
        },
    },
    "Iced Coffee": {
        "base_price": 3.50,
        "variations": {
            "Regular": 0.00,
            "Sweetened": 0.30,
            "Extra Ice": 0.20,
        },
    },
    "Donuts": {
        "base_price": 2.00,
        "variations": {
            "Glazed": 0.00,
            "Jelly": 0.30,
            "Boston Cream": 0.50,
        },
    },
}
