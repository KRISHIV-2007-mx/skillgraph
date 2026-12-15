from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    google_cloud_project: str = ""
    google_application_credentials: str = ""
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    ai_enabled: bool = True
    vertex_location: str = "us-central1"
    gemini_model: str = "gemini-2.5-flash"
    local_auth_secret: str = "skillgraph-local-dev-secret-change-in-prod"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def use_firebase(self) -> bool:
        if not self.google_cloud_project:
            return False
        if self.google_application_credentials:
            return Path(self.google_application_credentials).exists()
        return True


@lru_cache
def get_settings() -> Settings:
    return Settings()
