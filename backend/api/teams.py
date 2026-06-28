from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.services import csv_store

router = APIRouter()

FIELDS = ["team_id", "team_name", "score"]


def _load() -> list[dict]:
    return csv_store.read_csv("teams.csv")


def _save(rows: list[dict]) -> None:
    csv_store.write_csv("teams.csv", rows, FIELDS)


def _next_id(rows: list[dict]) -> int:
    if not rows:
        return 1
    return max(int(r["team_id"]) for r in rows) + 1


@router.get("/teams")
def get_teams():
    rows = _load()
    return [
        {"id": int(r["team_id"]), "name": r["team_name"], "score": int(r["score"])}
        for r in rows
    ]


class TeamCreate(BaseModel):
    name: str


@router.post("/teams")
def create_team(body: TeamCreate):
    rows = _load()
    new_id = _next_id(rows)
    rows.append({"team_id": new_id, "team_name": body.name, "score": 0})
    _save(rows)
    return {"id": new_id, "name": body.name, "score": 0}


class TeamUpdate(BaseModel):
    name: str | None = None
    score: int | None = None


@router.put("/teams/{team_id}")
def update_team(team_id: int, body: TeamUpdate):
    rows = _load()
    for r in rows:
        if int(r["team_id"]) == team_id:
            if body.name is not None:
                r["team_name"] = body.name
            if body.score is not None:
                r["score"] = body.score
            _save(rows)
            return {"id": team_id, "name": r["team_name"], "score": int(r["score"])}
    raise HTTPException(status_code=404, detail="Team not found")


@router.delete("/teams/{team_id}")
def delete_team(team_id: int):
    rows = _load()
    new_rows = [r for r in rows if int(r["team_id"]) != team_id]
    if len(new_rows) == len(rows):
        raise HTTPException(status_code=404, detail="Team not found")
    _save(new_rows)
    return {"ok": True}


@router.post("/teams/reset-scores")
def reset_scores():
    rows = _load()
    for r in rows:
        r["score"] = 0
    _save(rows)
    return {"ok": True}
