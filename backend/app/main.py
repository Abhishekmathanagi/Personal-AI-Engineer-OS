import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app.api.routes import (
    applications,
    assistant,
    dashboard,
    goals,
    health,
    insights,
    me,
    problems,
    projects,
    reviews,
    skills,
    study,
    subjects,
    workspace,
)
from app.core.config import get_settings
from app.core.errors import AppError

logger = logging.getLogger(__name__)

# Python hides "info" lines unless asked. Only this app's own are shown, not every library's.
logging.basicConfig(format="%(levelname)s:     %(message)s")
logging.getLogger("app").setLevel(logging.INFO)


def create_app() -> FastAPI:
    app = FastAPI(title="Personal AI Engineer OS API", version="0.6.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().cors_origin_list,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.exception_handler(AppError)
    def handle_app_error(_: Request, error: AppError) -> JSONResponse:
        return JSONResponse({"detail": error.message}, status_code=error.status_code)

    @app.exception_handler(OperationalError)
    def handle_database_down(_: Request, error: OperationalError) -> JSONResponse:
        logger.error("Database error: %s", error.orig)
        return JSONResponse(
            {"detail": "The database isn't responding. Check that it is running."},
            status_code=503,
        )

    for module in (
        health,
        me,
        subjects,
        goals,
        reviews,
        study,
        skills,
        projects,
        applications,
        problems,
        dashboard,
        insights,
        workspace,
        assistant,
    ):
        app.include_router(module.router, prefix="/api")
    return app


app = create_app()
