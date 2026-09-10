from app.models.enums import Priority, ProjectStatus, TaskStatus, UserRole


def test_user_roles():
    assert UserRole.ADMIN.value == "ADMIN"
    assert UserRole.PROJECT_OWNER.value == "PROJECT_OWNER"
    assert UserRole.PROJECT_MEMBER.value == "PROJECT_MEMBER"


def test_task_status_values():
    assert {s.value for s in TaskStatus} == {"todo", "in_progress", "review", "done"}


def test_project_status_values():
    assert {s.value for s in ProjectStatus} == {"planning", "active", "on_hold", "completed", "archived"}


def test_priority_values():
    assert {p.value for p in Priority} == {"low", "medium", "high", "urgent"}
