from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

from backend.api import settings, teams, game, media

app = FastAPI(title="Melody Guesser")

app.include_router(settings.router, prefix="/api")
app.include_router(teams.router, prefix="/api")
app.include_router(game.router, prefix="/api")
app.include_router(media.router, prefix="/api")

app.mount("/static", StaticFiles(directory="frontend"), name="static")


@app.get("/")
def root():
    return FileResponse(Path("frontend/index.html"))


@app.get("/{full_path:path}")
def spa_fallback(full_path: str):
    return FileResponse(Path("frontend/index.html"))
