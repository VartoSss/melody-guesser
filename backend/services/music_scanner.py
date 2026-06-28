from pathlib import Path

MUSIC_DIR = Path("music")
AUDIO_EXT = {".mp3", ".wav"}
IMAGE_EXT = {".png", ".jpg", ".jpeg"}


def scan_music() -> list[dict]:
    if not MUSIC_DIR.exists():
        return []

    categories = []
    for cat_dir in sorted(MUSIC_DIR.iterdir()):
        if not cat_dir.is_dir() or cat_dir.name.startswith("."):
            continue

        tracks = []
        for track_dir in sorted(cat_dir.iterdir()):
            if not track_dir.is_dir() or track_dir.name.startswith("."):
                continue

            audio = image = None
            for f in track_dir.iterdir():
                ext = f.suffix.lower()
                if ext in AUDIO_EXT:
                    audio = f.name
                elif ext in IMAGE_EXT:
                    image = f.name

            tracks.append(
                {
                    "name": track_dir.name,
                    "audio_file": audio,
                    "image_file": image,
                }
            )

        categories.append({"name": cat_dir.name, "tracks": tracks})

    return categories


def get_track_files(category: str, track: str) -> tuple[Path | None, Path | None]:
    track_dir = MUSIC_DIR / category / track
    if not track_dir.is_dir():
        return None, None

    audio = image = None
    for f in track_dir.iterdir():
        ext = f.suffix.lower()
        if ext in AUDIO_EXT:
            audio = f
        elif ext in IMAGE_EXT:
            image = f

    return audio, image
