"""Serve the built frontend from the API process (self-hosted single image, spec/00-decisions.md T17).

Only active when `STATIC_DIR` points at the Vite `dist/` folder (the production image sets it). Unknown
`/api/...` paths still get the JSON 404; every other unknown path gets `index.html` so client-side routes
load on refresh. Hashed files under `/assets/` are cached for a year; `index.html` is always revalidated.
"""

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

IMMUTABLE = "public, max-age=31536000, immutable"
SHORT = "public, max-age=3600"
REVALIDATE = "no-cache"


def install_spa(app: FastAPI, static_dir: str) -> None:
    root = Path(static_dir).resolve()
    index = root / "index.html"
    if not index.is_file():
        raise RuntimeError(f"STATIC_DIR={static_dir} has no index.html; build the frontend first")

    async def spa(request: Request, path: str) -> FileResponse:
        if path == "api" or path.startswith("api/"):
            raise StarletteHTTPException(status_code=404)
        if path:
            candidate = (root / path).resolve()
            if candidate.is_relative_to(root) and candidate.is_file():
                cache = IMMUTABLE if path.startswith("assets/") else SHORT
                return FileResponse(candidate, headers={"cache-control": cache})
            if path.startswith("assets/"):
                raise StarletteHTTPException(status_code=404)  # a missing chunk must not turn into HTML
        return FileResponse(index, headers={"cache-control": REVALIDATE})

    app.add_api_route("/{path:path}", spa, methods=["GET", "HEAD"], include_in_schema=False)
