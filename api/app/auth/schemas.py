"""FastAPI-Users schemas for authentication."""
from typing import Optional
from fastapi_users import schemas
from datetime import datetime


class UserRead(schemas.BaseUser[int]):
    """User read schema for API responses."""
    id: int
    username: str
    email: str
    first_name: str
    last_name: str
    profile: str
    unit: str
    is_active: bool
    is_superuser: bool
    created_at: datetime
    last_login_at: Optional[datetime] = None


class UserUpdate(schemas.BaseUserUpdate):
    """User update schema."""
    email: Optional[str] = None
    password: Optional[str] = None
    username: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    profile: Optional[str] = None
    unit: Optional[str] = None

    def create_update_dict(self):
        """Fields a user may change on their own account (PATCH /api/auth/me).

        `profile` and `unit` decide what the user can access, so they are
        ignored here, like `is_superuser`. Superusers (PATCH /api/auth/{id})
        go through `create_update_dict_superuser`, which keeps them.
        """
        data = super().create_update_dict()
        data.pop("profile", None)
        data.pop("unit", None)
        return data
