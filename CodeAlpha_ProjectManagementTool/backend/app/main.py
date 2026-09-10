import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import close_mongo_connection, connect_to_mongo
from app.routes import activities, analytics, auth, comments, notifications, projects, tasks, users, websocket_routes

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger("projectflow")

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await connect_to_mongo()
    except Exception as exc:
        logger.error("Failed to connect to MongoDB: %s", exc)
        raise
    yield
    await close_mongo_connection()


app = FastAPI(
    title=settings.app_name,
    description="ProjectFlow API — a collaborative project management platform.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": "Validation error", "errors": exc.errors()},
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(comments.router)
app.include_router(notifications.router)
app.include_router(activities.router)
app.include_router(analytics.router)
app.include_router(websocket_routes.router)


@app.get("/", tags=["Health"])
async def root():
    return {"name": settings.app_name, "status": "ok", "docs": "/docs"}


@app.get("/api/health", tags=["Health"])
async def health_check():
    return {"status": "healthy"}
