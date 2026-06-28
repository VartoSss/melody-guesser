from fastapi import APIRouter
from pydantic import BaseModel
from backend.services import csv_store, music_scanner

router = APIRouter()


class CategoryAssignment(BaseModel):
    name: str
    stage: int  # 0 = not assigned


class StageColConfig(BaseModel):
    col1: int
    col2: int
    col3: int
    col4: int
    col5: int


class SettingsPayload(BaseModel):
    categories: list[CategoryAssignment]
    stage_config: dict[str, StageColConfig]  # keys: "1", "2", "3"


@router.get("/settings")
def get_settings():
    music_cats = {c["name"]: c["tracks"] for c in music_scanner.scan_music()}

    assignments: dict[str, int] = {}
    for row in csv_store.read_csv("settings.csv"):
        assignments[row["category_name"]] = int(row["stage"])

    stage_cfg: dict[str, dict] = {"1": {}, "2": {}, "3": {}}
    for row in csv_store.read_csv("stage_config.csv"):
        stage_cfg[row["stage"]] = {
            "col1": int(row["col1"]),
            "col2": int(row["col2"]),
            "col3": int(row["col3"]),
            "col4": int(row["col4"]),
            "col5": int(row["col5"]),
        }

    categories = []
    for name, tracks in music_cats.items():
        categories.append(
            {
                "name": name,
                "stage": assignments.get(name, 0),
                "tracks": [t["name"] for t in tracks],
            }
        )

    return {"categories": categories, "stage_config": stage_cfg}


@router.post("/settings")
def save_settings(payload: SettingsPayload):
    cat_rows = [
        {"category_name": c.name, "stage": c.stage} for c in payload.categories
    ]
    csv_store.write_csv("settings.csv", cat_rows, ["category_name", "stage"])

    cfg_rows = []
    for stage_key, cfg in payload.stage_config.items():
        cfg_rows.append(
            {
                "stage": stage_key,
                "col1": cfg.col1,
                "col2": cfg.col2,
                "col3": cfg.col3,
                "col4": cfg.col4,
                "col5": cfg.col5,
            }
        )
    csv_store.write_csv(
        "stage_config.csv",
        cfg_rows,
        ["stage", "col1", "col2", "col3", "col4", "col5"],
    )

    return {"ok": True}


@router.get("/music/scan")
def scan_music():
    return {"categories": music_scanner.scan_music()}


class ConfigPayload(BaseModel):
    playback_mode: str  # "frontend" | "manual"


@router.get("/config")
def get_config():
    kv = csv_store.read_kv("config.csv")
    return {"playback_mode": kv.get("playback_mode", "frontend")}


@router.post("/config")
def save_config(payload: ConfigPayload):
    if payload.playback_mode not in ("frontend", "manual"):
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid playback_mode")
    csv_store.write_kv("config.csv", {"playback_mode": payload.playback_mode})
    return {"ok": True}
