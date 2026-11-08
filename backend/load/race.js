// Booking race (NFR04, BR-21): 50 different players book the same court and slot at the same instant.
// Pass: exactly one 201, every other response a 409 SLOT_TAKEN, and no 5xx.
//
//   docker compose exec -T api python -m app.cli load-fixture --users 50 > backend/load/fixture.json
//   docker run --rm -i --network host -v "$PWD/backend/load:/load" grafana/k6:0.57.0 run /load/race.js
//
// The API must run with RATE_LIMIT_ENABLED=false (every request comes from one IP here).
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const fixture = JSON.parse(open('./fixture.json'));
const BASE = __ENV.BASE_URL || 'http://localhost:8000';
const N = fixture.tokens.length;

const created = new Counter('race_created');
const taken = new Counter('race_slot_taken');
const other = new Counter('race_other');

export const options = {
  scenarios: {
    race: { executor: 'per-vu-iterations', vus: N, iterations: 1, maxDuration: '30s' },
  },
  thresholds: {
    race_created: ['count==1'],
    race_slot_taken: [`count==${N - 1}`],
    race_other: ['count==0'],
    http_req_failed: [`rate<=${(N - 1) / N + 0.0001}`], // the 409s count as "failed" in k6
  },
};

export default function () {
  const token = fixture.tokens[__VU - 1];
  const res = http.post(
    `${BASE}/api/v1/bookings`,
    JSON.stringify({ courtId: fixture.courtId, slotStart: fixture.slotStart, payMode: 'at_club' }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'Idempotency-Key': `race-${__VU}-${Date.now()}`,
        'X-Requested-With': 'fetch',
      },
    },
  );
  if (res.status === 201) created.add(1);
  else if (res.status === 409 && res.json('error.code') === 'SLOT_TAKEN') taken.add(1);
  else other.add(1);
  check(res, { 'no server error': (r) => r.status < 500 });
}
