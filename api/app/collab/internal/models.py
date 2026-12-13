"""Models for Collaboration module"""
from sqlmodel import Field, SQLModel, Column, String, ForeignKey
from typing import Optional
from datetime import datetime, date

# Roles Models

class RoleBase(SQLModel):
    code: str = Field(max_length=50, primary_key=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class Role(RoleBase, table=True):
    __tablename__ = "roles"


class RoleCreate(SQLModel):
    code: str = Field(max_length=50, description="Unique role code")
    name: str = Field(max_length=100, description="Role name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Role description")
    icon: Optional[str] = Field(
        default=None, description="Icon name or path")
    is_active: Optional[bool] = Field(
        default=True, description="Indicates if the role is active")


class RoleUpdate(SQLModel):
    name: Optional[str] = Field(
        default=None, max_length=100, description="Role name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Role description")
    icon: Optional[str] = Field(
        default=None, description="Icon name or path")
    is_active: Optional[bool] = Field(
        default=None, description="Indicates if the role is active")


# Teams Models


class TeamBase(SQLModel):
    code: str = Field(max_length=50, primary_key=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None)
    lead: Optional[int] = Field(default=None, foreign_key="users.id")
    chat_channel_url: Optional[str] = Field(default=None)
    kanban_board_url: Optional[str] = Field(default=None)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class Team(TeamBase, table=True):
    __tablename__ = "teams"


class TeamCreate(SQLModel):
    code: str = Field(max_length=50, description="Unique team code")
    name: str = Field(max_length=100, description="Team name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Team description")
    icon: Optional[str] = Field(
        default=None, description="Icon slug (an SVG in ui/src/images/icons)")
    lead: Optional[int] = Field(default=None, description="Team leader ID")
    chat_channel_url: Optional[str] = Field(
        default=None, description="Chat channel URL")
    kanban_board_url: Optional[str] = Field(
        default=None, description="Kanban board URL")
    is_active: Optional[bool] = Field(
        default=True, description="Indicates if the team is active")


class TeamUpdate(SQLModel):
    name: Optional[str] = Field(
        default=None, max_length=100, description="Team name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Team description")
    icon: Optional[str] = Field(
        default=None, description="Icon slug (an SVG in ui/src/images/icons)")
    lead: Optional[int] = Field(default=None, description="Team leader ID")
    chat_channel_url: Optional[str] = Field(
        default=None, description="Chat channel URL")
    kanban_board_url: Optional[str] = Field(
        default=None, description="Kanban board URL")
    is_active: Optional[bool] = Field(
        default=None, description="Indicates if the team is active")

# Assignments Models


class AssignmentBase(SQLModel):
    team: Optional[str] = Field(default=None, foreign_key="teams.code")
    user_id: int = Field(foreign_key="users.id")
    role: str = Field(max_length=50, foreign_key="roles.code")
    observation: Optional[str] = Field(default=None)
    valid_from: datetime = Field(default_factory=datetime.utcnow)
    valid_to: Optional[datetime] = None
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class Assignment(AssignmentBase, table=True):
    __tablename__ = "assignments"
    id: Optional[int] = Field(default=None, primary_key=True)


class AssignmentCreate(SQLModel):
    team: Optional[str] = Field(
        default=None, max_length=50, description="Team code")
    user_id: int = Field(description="User ID")
    role: str = Field(max_length=50, description="Role code")
    observation: Optional[str] = Field(
        default=None, description="Observation")
    valid_from: Optional[datetime] = Field(
        default=None, description="Validity start date")
    valid_to: Optional[datetime] = Field(
        default=None, description="Validity end date")
    is_active: Optional[bool] = Field(
        default=True, description="Indicates if the assignment is active")


class AssignmentUpdate(SQLModel):
    team: Optional[str] = Field(
        default=None, max_length=50, description="Team code")
    role: Optional[str] = Field(
        default=None, max_length=50, description="Role code")
    observation: Optional[str] = Field(
        default=None, description="Observation")
    valid_from: Optional[datetime] = Field(
        default=None, description="Validity start date")
    valid_to: Optional[datetime] = Field(
        default=None, description="Validity end date")
    is_active: Optional[bool] = Field(
        default=None, description="Indicates if the assignment is active")

# Projects Models


class ProjectBase(SQLModel):
    code: str = Field(max_length=50, primary_key=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    team: Optional[str] = Field(default=None, foreign_key="teams.code")
    repo_url: Optional[str] = Field(default=None)
    status: str = Field(max_length=100)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    detail: Optional[str] = Field(default=None)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class Project(ProjectBase, table=True):
    __tablename__ = "projects"


class ProjectCreate(SQLModel):
    code: str = Field(max_length=50, description="Unique project code")
    name: str = Field(max_length=100, description="Project name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Project description")
    team: Optional[str] = Field(
        default=None, max_length=50, description="Team code")
    repo_url: Optional[str] = Field(
        default=None, description="Repository URL")
    status: str = Field(max_length=100, description="Project status")
    start_date: Optional[date] = Field(default=None, description="Start date")
    end_date: Optional[date] = Field(default=None, description="End date")
    detail: Optional[str] = Field(default=None, description="Rich project detail")
    is_active: Optional[bool] = Field(
        default=True, description="Indicates if the project is active")


class ProjectUpdate(SQLModel):
    name: Optional[str] = Field(
        default=None, max_length=100, description="Project name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Project description")
    team: Optional[str] = Field(
        default=None, max_length=50, description="Team code")
    repo_url: Optional[str] = Field(
        default=None, description="Repository URL")
    status: Optional[str] = Field(
        default=None, max_length=100, description="Project status")
    start_date: Optional[date] = Field(default=None, description="Start date")
    end_date: Optional[date] = Field(default=None, description="End date")
    detail: Optional[str] = Field(default=None, description="Rich project detail")
    is_active: Optional[bool] = Field(
        default=None, description="Indicates if the project is active")

# Dimensions Models


class DimensionBase(SQLModel):
    code: str = Field(max_length=50, primary_key=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    scale: Optional[str] = Field(default=None, foreign_key="lists.code")
    unit: Optional[str] = Field(default=None, max_length=100)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class Dimension(DimensionBase, table=True):
    __tablename__ = "dimensions"


class DimensionCreate(SQLModel):
    code: str = Field(max_length=50, description="Unique dimension code")
    name: str = Field(max_length=100, description="Dimension name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Dimension description")
    scale: Optional[str] = Field(
        default=None, max_length=100, description="Scale code (list)")
    unit: Optional[str] = Field(
        default=None, max_length=100, description="Unit of measure")
    is_active: Optional[bool] = Field(
        default=True, description="Indicates if the dimension is active")


class DimensionUpdate(SQLModel):
    name: Optional[str] = Field(
        default=None, max_length=100, description="Dimension name")
    description: Optional[str] = Field(
        default=None, max_length=500, description="Dimension description")
    scale: Optional[str] = Field(
        default=None, max_length=100, description="Scale code (list)")
    unit: Optional[str] = Field(
        default=None, max_length=100, description="Unit of measure")
    is_active: Optional[bool] = Field(
        default=None, description="Indicates if the dimension is active")

# Metrics Models


class MetricBase(SQLModel):
    dimension: str = Field(max_length=50, foreign_key="dimensions.code")
    assignment: int = Field(foreign_key="assignments.id")
    value: str = Field()
    observation: Optional[str] = Field(default=None)
    measured_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class Metric(MetricBase, table=True):
    __tablename__ = "metrics"
    id: Optional[int] = Field(default=None, primary_key=True)


class MetricCreate(SQLModel):
    dimension: str = Field(max_length=50, description="Dimension code")
    assignment: int = Field(description="Assignment ID")
    value: str = Field(description="Metric value")
    observation: Optional[str] = Field(
        default=None, description="Observation")
    measured_at: Optional[datetime] = Field(
        default=None, description="Measurement date")
    is_active: Optional[bool] = Field(
        default=True, description="Indicates if the metric is active")


class MetricUpdate(SQLModel):
    value: Optional[str] = Field(
        default=None, description="Metric value")
    observation: Optional[str] = Field(
        default=None, description="Observation")
    measured_at: Optional[datetime] = Field(
        default=None, description="Measurement date")
    is_active: Optional[bool] = Field(
        default=None, description="Indicates if the metric is active")

class MetricByDimension(SQLModel):
    """Latest metric value per assignment for a dimension, as of a date."""
    id: int = Field(description="Metric ID (for edit/update from the dashboard)")
    name: str = Field(description="Full name of the assigned user")
    email: str = Field(description="Email of the assigned user")
    role: str = Field(description="Assignment role code")
    team: str = Field(description="Assignment team code")
    metric: str = Field(description="Metric value")
    date: str = Field(description="Measurement date (DD/MM/YYYY)")
    measured_at: str = Field(description="Measurement timestamp (ISO 8601)")
    observation: str = Field(description="Metric observation")
