# PadelHub: one-minute pitches

Each pitch takes about 60 seconds at a calm pace (non-technical: 136 words; technical: 138 words). Read the visitor first: start with the non-technical pitch, and switch to the technical one when someone asks "how does it work?" or "what's the stack?". End by pointing at the QR code.

---

## 1. For a non-technical visitor

> Many padel clubs in Bahrain still take bookings by WhatsApp, phone or a paper sheet. That means waiting hours for a reply, a court sometimes given to two groups, and one friend paying for everyone and chasing the rest.
>
> PadelHub puts many clubs on one website. You see which courts are free, pick a time, and tap the court you want on a 3D view of the club. You invite your friends, the app splits the price to the fils, and you share the booking on WhatsApp in one tap. If a full slot frees up, the waitlist gets an alert.
>
> Clubs get a live schedule and reports, and a court can never be sold twice.
>
> It's a working prototype with sample clubs and simulated card payments. Scan the code and try it on your phone.

**If they ask "can I book a real court?":** Not yet. The clubs are sample data and card payments are simulated with a test card, so no real money moves.

**If they ask "isn't this Playtomic?":** Playtomic is a strong global platform with many clubs and split payments. Our proposal found its gap for small Bahraini clubs: it is international and built around its own app. PadelHub is a browser site for clubs that run on WhatsApp: WhatsApp share links, shares in BHD to the fils, governorate search, and Ramadan and holiday schedules. We don't claim to beat it; we show a prototype with a double-booking guarantee built into the database.

---

## 2. For a technical visitor

> PadelHub is a React 18 single-page app with Vite and Tailwind, a FastAPI backend, and MongoDB 8 on a single-node replica set, which is what enables multi-document transactions.
>
> The core problem is concurrency. One transaction writes the booking, payment, invites, notifications and an audit row. A unique partial index on court and start time, for confirmed bookings only, makes the database refuse a second booking. With 50 simultaneous requests, exactly one succeeds and 49 get a 409 with other open slots.
>
> Access is deny-by-default on all 94 API routes.
>
> Every pull request runs lint, types, 247 backend and 129 frontend tests, an image smoke test and a secret scan. After a merge to main, a runner on our server pulls the build and deploys it, with a health check and automatic rollback. Cloudflare Tunnel only carries visitor traffic.

**Honest follow-up, if asked about weaknesses:** phone load time is 2.8–3.2 s against our 2.5 s goal, the 50-request race is correct but 95 % of answers take up to 1.1 s against a 0.5 s goal, rollback has never been triggered, and usability sessions with real users are still to come.

---

## 3. Ten-second hook (for people walking past)

> "Book a padel court in four steps, split the bill with your friends, and never get double-booked. Want to see it?"

---

## Numbers to update after the fixes

These pitches deliberately avoid quoting Lighthouse, axe or W3C values. If the test counts change, update "247 backend and 129 frontend tests" here, in poster panel 05, and in the DEMO-SCRIPT evidence table.
