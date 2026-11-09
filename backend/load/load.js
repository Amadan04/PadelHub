// Read load (NFR01/NFR03): players browsing search, club detail and live availability.
// Target: p95 < 500 ms and < 1% errors at 50 concurrent users.
//
//   docker run --rm -i --network host -v "$PWD/backend/load:/load" grafana/k6:0.57.0 run /load/load.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:8000';
const CLUBS = ['saar-padel-club', 'juffair-smash-arena', 'amwaj-beach-padel', 'riffa-rally-house', 'seef-glass-courts'];
const HEADERS = { headers: { 'X-Requested-With': 'fetch' } };

export const options = {
  stages: [
    { duration: '20s', target: 50 },
    { duration: '60s', target: 50 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

function ymd(offset) {
  const d = new Date(Date.now() + 3 * 3600 * 1000 + offset * 86400 * 1000); // Bahrain date
  return d.toISOString().slice(0, 10);
}

export default function () {
  const date = ymd(Math.floor(Math.random() * 7));
  const slug = CLUBS[Math.floor(Math.random() * CLUBS.length)];
  const search = http.get(`${BASE}/api/v1/clubs?date=${date}&time=20:30`, HEADERS);
  check(search, { 'search 200': (r) => r.status === 200 });
  sleep(1);
  const detail = http.get(`${BASE}/api/v1/clubs/${slug}`, HEADERS);
  check(detail, { 'detail 200': (r) => r.status === 200 });
  const avail = http.get(`${BASE}/api/v1/clubs/${slug}/availability?date=${date}`, HEADERS);
  check(avail, { 'availability 200': (r) => r.status === 200 });
  sleep(2);
}
