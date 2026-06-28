from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.services import csv_store

router = APIRouter()

PLAYED_FIELDS = ["category_name", "track_index"]
STATE_DEFAULTS = {
    "current_stage": "1",
    "game_active": "false",
    "current_category": "",
    "current_track_index": "",
}


def _state() -> dict[str, str]:
    data = csv_store.read_kv("game_state.csv")
    return {**STATE_DEFAULTS, **data}


def _save_state(state: dict[str, str]) -> None:
    csv_store.write_kv("game_state.csv", state)


def _played() -> list[dict]:
    return csv_store.read_csv("played_cards.csv")


def _save_played(rows: list[dict]) -> None:
    csv_store.write_csv("played_cards.csv", rows, PLAYED_FIELDS)


@router.get("/game/state")
def get_state():
    state = _state()
    played = _played()
    return {
        "current_stage": int(state["current_stage"]),
        "game_active": state["game_active"] == "true",
        "current_category": state["current_category"] or None,
        "current_track_index": int(state["current_track_index"]) if state["current_track_index"] else None,
        "played_cards": [
            {"category": r["category_name"], "track_index": int(r["track_index"])}
            for r in played
        ],
    }


@router.post("/game/start")
def start_game():
    _save_state({"current_stage": "1", "game_active": "true", "current_category": "", "current_track_index": ""})
    _save_played([])

    teams = csv_store.read_csv("teams.csv")
    for t in teams:
        t["score"] = 0
    csv_store.write_csv("teams.csv", teams, ["team_id", "team_name", "score"])

    return {"ok": True}


class PlayCardBody(BaseModel):
    category: str
    track_index: int


@router.post("/game/play-card")
def play_card(body: PlayCardBody):
    state = _state()
    state["current_category"] = body.category
    state["current_track_index"] = str(body.track_index)
    _save_state(state)
    return {"ok": True}


class AnswerBody(BaseModel):
    correct: bool
    team_id: int
    denomination: int


@router.post("/game/answer")
def answer(body: AnswerBody):
    state = _state()
    category = state.get("current_category", "")
    track_index = state.get("current_track_index", "")

    teams = csv_store.read_csv("teams.csv")
    team = next((t for t in teams if int(t["team_id"]) == body.team_id), None)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")

    delta = body.denomination if body.correct else -body.denomination
    team["score"] = int(team["score"]) + delta
    csv_store.write_csv("teams.csv", teams, ["team_id", "team_name", "score"])

    if body.correct and category and track_index:
        played = _played()
        played.append({"category_name": category, "track_index": track_index})
        _save_played(played)

    return {"ok": True, "new_score": int(team["score"])}


@router.post("/game/next-stage")
def next_stage():
    state = _state()
    current = int(state["current_stage"])
    if current >= 3:
        state["game_active"] = "false"
    else:
        state["current_stage"] = str(current + 1)
    state["current_category"] = ""
    state["current_track_index"] = ""
    _save_state(state)
    return {"ok": True, "current_stage": int(state["current_stage"]), "game_active": state["game_active"] == "true"}


@router.post("/game/reset")
def reset_game():
    _save_state({"current_stage": "1", "game_active": "false", "current_category": "", "current_track_index": ""})
    _save_played([])
    teams = csv_store.read_csv("teams.csv")
    for t in teams:
        t["score"] = 0
    csv_store.write_csv("teams.csv", teams, ["team_id", "team_name", "score"])
    return {"ok": True}
