import os

os.environ.setdefault("MONGO_DB_NAME", "projectflow_test")

import pytest


@pytest.fixture
def anyio_backend():
    return "asyncio"
