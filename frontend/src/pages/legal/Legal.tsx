import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '@/app/usePageTitle'

function H({ children }: { children: ReactNode }) {
  return <h2 className="t-section mt-3 mb-0">{children}</h2>
}

function Page({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  usePageTitle(title)
  return (
    <article
      className="page flex flex-col gap-4 !pt-4 !pb-12 text-[15px] leading-relaxed font-medium"
      style={{ maxWidth: 720 }}
    >
      <Link to="/" className="self-start py-1 text-sm font-semibold text-muted">
        ← PadelHub
      </Link>
      <h1 className="t-h1 m-0">{title}</h1>
      <p className="m-0 text-sm text-muted">
        Last updated {updated}. A student project for AUBH (COSC 412 / COSC 485).
      </p>
      <div className="flex flex-col gap-3 [&_li]:mb-1 [&_p]:m-0 [&_ul]:m-0 [&_ul]:pl-5">{children}</div>
    </article>
  )
}

/** /privacy: what we keep, who sees it, how long, and your rights (spec/09 PDPL, NFR11). */
export function Privacy() {
  return (
    <Page title="Privacy notice" updated="8 Nov 2026">
      <p>
        PadelHub follows Bahrain's Personal Data Protection Law (PDPL). This notice says what we collect, why,
        who can see it, and how to remove it.
      </p>
      <H>What we collect</H>
      <ul>
        <li>
          Account: name, username, email, Bahraini mobile number, a hashed password (never the password
          itself).
        </li>
        <li>Bookings: club, court, time, the players on them, shares and payment records.</li>
        <li>
          Card payments are simulated in this project. Card numbers and CVCs go to a tokenizer and are never
          stored or logged; we keep only the brand and last four digits.
        </li>
        <li>Reviews you write, waitlists you join, and notifications we send you.</li>
        <li>
          Security records: sign-in sessions, and an audit log of changes (who, what, when, IP address).
        </li>
      </ul>
      <H>Who sees what</H>
      <ul>
        <li>Other players see your name on games you share. They never see your email or phone.</li>
        <li>
          Your phone number is visible only to managers of clubs where you have a booking, and to PadelHub
          admins.
        </li>
        <li>Reviews show your first name and last initial.</li>
      </ul>
      <H>How long we keep it</H>
      <ul>
        <li>
          Notifications: 180 days. Audit log: 1 year. Sign-in sessions and email links expire on their own.
        </li>
        <li>
          Bookings and payment records stay while your account exists (clubs need them for their records).
        </li>
      </ul>
      <H>Your choices</H>
      <ul>
        <li>Turn emails off in Me (security emails like password resets still arrive).</li>
        <li>Edit your profile in Me at any time.</li>
        <li>
          Delete your account in Me. Your name, email, phone and password are removed; past games and reviews
          stay as "Former player"; payments and audit entries keep only an anonymous id.
        </li>
      </ul>
      <H>Contact</H>
      <p>Questions about your data: privacy@padelhub.bh.</p>
    </Page>
  )
}

/** /terms: the rules of booking on PadelHub (BR-31, BR-40..53, BR-80). */
export function Terms() {
  return (
    <Page title="Terms of use" updated="8 Nov 2026">
      <p>By creating an account you agree to these terms. Clubs set their own prices, hours and policies.</p>
      <H>Bookings</H>
      <ul>
        <li>Courts are booked in 90-minute slots. A booking is confirmed when your payment step succeeds.</li>
        <li>You can hold at most two bookings a day as the booker.</li>
        <li>Nothing is reserved while you're choosing; the first confirmed booking gets the court.</li>
      </ul>
      <H>Paying and splitting</H>
      <ul>
        <li>
          Shares are split equally to the fils; leftover fils go to the booker. Unpaid shares are the booker's
          to collect at the club.
        </li>
        <li>In this course project all card payments are simulated. No real money is charged.</li>
      </ul>
      <H>Cancelling</H>
      <ul>
        <li>
          Cancelling before the club's deadline (usually 6 hours before) refunds card payments in full. Later
          cancellations are recorded as late and aren't refunded.
        </li>
        <li>If a club cancels your booking, you're refunded in full.</li>
      </ul>
      <H>Reviews and conduct</H>
      <ul>
        <li>Only players with a completed booking can review it, once. Keep it about the club.</li>
        <li>Reported reviews may be removed. Repeated no-shows are visible to that club.</li>
      </ul>
    </Page>
  )
}
