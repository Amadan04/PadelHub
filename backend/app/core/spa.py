"""Serve the built frontend from the API process (self-hosted single image, spec/00-decisions.md T17).

Only active when `STATIC_DIR` points at the Vite `dist/` folder (the production image sets it). Unknown
`/api/...` paths still get the JSON 404; every other unknown path gets `index.html` so client-side routes
load on refresh. Hashed files under `/assets/` (scripts, styles, fonts, the poster) are cached for a year;
`index.html` is always revalidated; other files in `public/` (favicon, robots.txt) for an hour.

The build writes Brotli and gzip copies of text files next to them (`frontend/vite.config.ts`); the smallest
one the browser accepts is sent, with `Content-Encoding` and `Vary: Accept-Encoding` (NFR01).
"""

import mimetypes
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

IMMUTABLE = "public, max-age=31536000, immutable"
SHORT = "public, max-age=3600"
REVALIDATE = "no-cache"
ENCODINGS = (("br", ".br"), ("gzip", ".gz"))


def _accepts(request: Request, coding: str) -> bool:
    for part in request.headers.get("accept-encoding", "").lower().split(","):
        name, _, params = part.strip().partition(";")
        if name.strip() == coding:
            return params.replace(" ", "") not in ("q=0", "q=0.0", "q=0.00", "q=0.000")
    return False


def _file(request: Request, path: Path, cache: str) -> FileResponse:
    # the type of the original file, also for its compressed copy (Starlette adds the charset to text/*)
    media_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    for coding, suffix in ENCODINGS:
        packed = path.with_name(path.name + suffix)
        if packed.is_file() and _accepts(request, coding):
            return FileResponse(
                packed,
                media_type=media_type,
                headers={"cache-control": cache, "content-encoding": coding, "vary": "Accept-Encoding"},
            )
    headers = {"cache-control": cache}
    if path.with_name(path.name + ".gz").is_file():
        headers["vary"] = "Accept-Encoding"  # caches must not hand this plain copy to a browser that gets .br
    return FileResponse(path, media_type=media_type, headers=headers)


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
                return _file(request, candidate, cache)
            if path.startswith("assets/"):
                raise StarletteHTTPException(status_code=404)  # a missing chunk must not turn into HTML
        return _file(request, index, REVALIDATE)

    # not under /api/v1, so the default rate limit doesn't apply: one page load fetches dozens of files
    app.add_api_route("/{path:path}", spa, methods=["GET", "HEAD"], include_in_schema=False)
