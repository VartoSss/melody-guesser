from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from backend.services.music_scanner import get_track_files

router = APIRouter()


@router.get("/media/audio/{category}/{track}")
def serve_audio(category: str, track: str):
    audio, _ = get_track_files(category, track)
    if not audio or not audio.exists():
        raise HTTPException(status_code=404, detail="Audio not found")
    return FileResponse(audio)


@router.get("/media/image/{category}/{track}")
def serve_image(category: str, track: str):
    _, image = get_track_files(category, track)
    if not image or not image.exists():
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(image)
