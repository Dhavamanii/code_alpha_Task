from enum import Enum


class UserRole(str, Enum):
    ADMIN = "ADMIN"
    PROJECT_OWNER = "PROJECT_OWNER"
    PROJECT_MEMBER = "PROJECT_MEMBER"


class ProjectStatus(str, Enum):
    PLANNING = "planning"
    ACTIVE = "active"
    ON_HOLD = "on_hold"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class Priority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class TaskStatus(str, Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    REVIEW = "review"
    DONE = "done"


class ProjectMemberRole(str, Enum):
    OWNER = "owner"
    MEMBER = "member"


class NotificationType(str, Enum):
    TASK_ASSIGNED = "task_assigned"
    TASK_COMMENTED = "task_commented"
    PROJECT_ADDED = "project_added"
    DEADLINE_APPROACHING = "deadline_approaching"
    TASK_COMPLETED = "task_completed"
    TASK_MENTIONED = "task_mentioned"
    MEMBER_REMOVED = "member_removed"


class ActivityAction(str, Enum):
    CREATED_PROJECT = "created_project"
    UPDATED_PROJECT = "updated_project"
    ARCHIVED_PROJECT = "archived_project"
    ADDED_MEMBER = "added_member"
    REMOVED_MEMBER = "removed_member"
    CREATED_TASK = "created_task"
    UPDATED_TASK = "updated_task"
    MOVED_TASK = "moved_task"
    DELETED_TASK = "deleted_task"
    ASSIGNED_TASK = "assigned_task"
    COMMENTED = "commented"
    COMPLETED_TASK = "completed_task"
    CREATED_SUBTASK = "created_subtask"
    COMPLETED_SUBTASK = "completed_subtask"
