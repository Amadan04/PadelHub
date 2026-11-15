"""Application settings, read from environment variables (see .env.example)."""

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    env: Literal["local", "test", "preview", "production"] = "local"
    app_base_url: str = "http://localhost:5173"
    log_level: str = "INFO"

    mongodb_uri: str = "mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true"
    mongodb_db: str = "padelhub"

    jwt_secret: str = Field(default="dev-only-change-me-dev-only-change-me", min_length=32)
    access_token_minutes: int = 15
    refresh_token_days: int = 7
    card_token_secret: str = Field(default="dev-only-card-secret-change-me-0000", min_length=32)

    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_starttls: bool = False
    mail_from: str = "PadelHub <no-reply@padelhub.local>"
    email_backend: Literal["smtp", "memory"] = "smtp"
    rate_limit_enabled: bool = True
    trusted_proxy_hops: int = 0  # proxies in front of the API that append to X-Forwarded-For
    # a CDN's own client-IP header (Cloudflare: CF-Connecting-IP). Only safe when the server accepts traffic from
    # that CDN alone (Cloudflare Tunnel, or a firewall allowing only its ranges); otherwise anyone can forge it
    client_ip_header: str | None = None

    demo_mode: bool = True
    # dev servers; the same app opened as 127.0.0.1 is a different origin for the CSRF check
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ]
    static_dir: str | None = None  # built frontend (dist/) served by the API in the production image
    jobs_enabled: bool = True
    jobs_interval_seconds: int = 300

    @property
    def is_production(self) -> bool:
        return self.env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
