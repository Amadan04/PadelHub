"""Live CRUD "Delete" for the COSC 412 demo, LOCAL stack only.

A player deletes their own review through the API (DELETE /api/v1/reviews/{id}). The service deletes the review and
decrements the club's rating counters in one transaction (backend/app/services/reviews.py `delete`). The script prints
the database state before and after, read directly from MongoDB.

Run from the repo root (stack up, seeded):
  cd backend && uv run python ../docs/deliverables/412-presentation/demo/crud_delete_review.py [email]
Default email: noor@padelhub.bh (has a review on Saar Padel Club in the seed).
"""

import os
import sys

import httpx
from pymongo import MongoClient

BASE = os.environ.get("BASE_URL", "http://localhost:8000")
assert "localhost" in BASE or "127.0.0.1" in BASE, "local stack only"
EMAIL = sys.argv[1] if len(sys.argv) > 1 else "noor@padelhub.bh"
PW = os.environ.get("DEMO_PASSWORD", "PadelHub2026")
db = MongoClient(os.environ.get("MONGO_URI", "mongodb://localhost:27017/?directConnection=true"))["padelhub"]


def state(club_id, review_id) -> str:
    c = db.clubs.find_one({"_id": club_id}, {"ratingSum": 1, "ratingCount": 1, "name": 1})
    exists = db.reviews.count_documents({"_id": review_id})
    audit = db.audit_logs.count_documents({"action": "review_deleted", "documentId": review_id})
    return (f"reviews doc exists={exists}  {c['name']}: ratingCount={c['ratingCount']} ratingSum={c['ratingSum']}"
            f"  audit 'review_deleted' rows={audit}")


user = db.users.find_one({"email": EMAIL})
review = db.reviews.find_one({"userId": user["_id"], "status": "visible"})
if not review:
    sys.exit(f"{EMAIL} has no visible review. Run `python -m app.cli seed --reset` first.")
print(f"> {EMAIL} deletes review {review['_id']} ({review['rating']} stars)")
print("  before:", state(review["clubId"], review["_id"]))
with httpx.Client(base_url=BASE, headers={"X-Requested-With": "fetch"}, timeout=20) as c:
    tok = c.post("/api/v1/auth/login", json={"identifier": EMAIL, "password": PW}).json()["accessToken"]
    r = c.delete(f"/api/v1/reviews/{review['_id']}", headers={"Authorization": f"Bearer {tok}"})
    print(f"> DELETE /api/v1/reviews/{review['_id']} -> {r.status_code}")
    r2 = c.delete(f"/api/v1/reviews/{review['_id']}", headers={"Authorization": f"Bearer {tok}"})
    print(f"> same DELETE again -> {r2.status_code} {r2.text[:90]}")
print("  after: ", state(review["clubId"], review["_id"]))
