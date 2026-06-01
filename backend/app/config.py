from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    SECRET_KEY: str = "change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    # SQLite is used here for portability in a challenge context.
    # In a production environment, PostgreSQL would be preferred for concurrency,
    # advanced indexing, and scalability.
    DATABASE_URL: str = "sqlite:///./coffee_shop.db"
    PAYMENT_SERVICE_URL: str = "https://challenge.trio.dev/api/v1/payment"
    NOTIFICATION_SERVICE_URL: str = "https://challenge.trio.dev/api/v1/notification"

    class Config:
        env_file = ".env"


settings = Settings()
