"""KisanSaar web server.

    uvicorn app.main:app --port 7860
"""

from __future__ import annotations

import json
from pathlib import Path

from fastapi import FastAPI, Query
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app import param2
from app.search import Engine

WEB = Path("src/web")
NEXT = Path("web/out")  # the Next.js frontend, after `npm run build` in web/
engine = Engine()
app = FastAPI(title="KisanSaar")


@app.get("/api/ask")
def ask(q: str = Query(..., max_length=500), state: str = "", lang: str = "", crop: str = "") -> JSONResponse:
    return JSONResponse(engine.ask(q, state=state, want_lang=lang, crop=crop))


@app.get("/api/radar")
def radar(q: str = Query(..., max_length=500)) -> JSONResponse:
    return JSONResponse(engine.radar(q))


@app.get("/api/meta")
def meta() -> dict:
    examples = json.loads((WEB / "examples.json").read_text(encoding="utf-8"))
    examples["more"] = [
        q for f in ("more_questions.json", "extra_questions.json") for q in json.loads((WEB / f).read_text("utf-8"))
    ]
    return {
        "rows": len(engine.df),
        "states": sorted(s for s in engine.df["state"].unique() if s),
        "languages": engine.df["lang"].value_counts().to_dict(),
        "years": [int(engine.df["year"].min()), int(engine.df["year"].max())],
        "live_model": param2.available(),
        "examples": examples,
    }


if NEXT.is_dir():
    # Serve the Next.js build; its /api calls reach the routes above, so any question is answered live.
    app.mount("/", StaticFiles(directory=NEXT, html=True), name="web")
else:
    # Fallback: the original single-page app, no Node build needed.

    @app.get("/")
    def index() -> FileResponse:
        return FileResponse(WEB / "index.html")

    app.mount("/static", StaticFiles(directory=WEB), name="static")
