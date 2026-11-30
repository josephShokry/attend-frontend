import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCheck,
  CircleUserRound,
  ClipboardCheck,
  Sparkles,
} from "lucide-react";

export default function Home() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <Link className="brand" href="/">
          <span className="brand-mark">
            <CheckCheck size={18} />
          </span>
          attend<span className="brand-dot">.</span>
        </Link>
        <nav>
          <a href="#how-it-works">How it works</a>
          <Link className="nav-link" href="/app">
            Sign in <ArrowRight size={15} />
          </Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sparkles size={14} /> A little more present
          </div>
          <h1>
            Good gatherings
            <br />
            start with <em>being there.</em>
          </h1>
          <p className="hero-lead">
            The simple home for your people, events, and the moments you share.
            Spend less time keeping track and more time together.
          </p>
          <Link className="button button-dark" href="/app">
            Open your workspace <ArrowRight size={17} />
          </Link>
          <div className="hero-proof">
            <span className="avatar-stack">
              <i>J</i>
              <i>M</i>
              <i>A</i>
            </span>
            <span>For the people who bring people together</span>
          </div>
        </div>

        <div className="hero-art">
          <div className="sun-orb" />
          <div className="floating-note note-top">
            <span className="note-icon violet">
              <CalendarDays size={17} />
            </span>
            <span>
              <b>Sunday supper</b>
              <small>Saturday · 6:30 PM</small>
            </span>
            <span className="note-check">
              <Check size={15} />
            </span>
          </div>

          <div className="illustration">
            <div className="window">
              <div className="window-top">
                <span />
                <span />
                <span />
              </div>
              <div className="window-body">
                <div className="window-label">YOUR PEOPLE, TOGETHER</div>
                <div className="window-title">
                  A good day
                  <br />
                  to gather.
                </div>
                <div className="window-row">
                  <div className="mini-avatars">
                    <i>M</i>
                    <i>T</i>
                    <i>R</i>
                    <i>+</i>
                  </div>
                  <span>12 people coming</span>
                </div>
                <div className="window-event">
                  <div className="event-date">
                    <b>18</b>
                    <small>OCT</small>
                  </div>
                  <div>
                    <b>Sunday supper</b>
                    <small>6:30 PM · The garden</small>
                  </div>
                  <div className="event-status">
                    <Check size={14} />
                  </div>
                </div>
              </div>
            </div>
            <div className="plant plant-one">✿</div>
            <div className="plant plant-two">✽</div>
          </div>

          <div className="floating-note note-bottom">
            <span className="attend-icon">
              <ClipboardCheck size={17} />
            </span>
            <span>
              <b>All here!</b>
              <small>Attendance taken</small>
            </span>
            <span className="avatar-mini">S</span>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="features">
        <div className="section-intro">
          <span className="eyebrow">THE DETAILS, TAKEN CARE OF</span>
          <h2>
            Less admin. More <em>meaning.</em>
          </h2>
          <p>Everything you need to make showing up feel effortless.</p>
        </div>
        <div className="feature-grid">
          <article>
            <span className="feature-icon peach">
              <CircleUserRound size={20} />
            </span>
            <h3>Your people</h3>
            <p>
              Keep your community in one friendly place. Add people in seconds
              and find them whenever you need.
            </p>
          </article>
          <article>
            <span className="feature-icon lilac">
              <CalendarDays size={20} />
            </span>
            <h3>Your gatherings</h3>
            <p>
              Create events and add each date as it comes. A recurring tradition
              or a one-time get-together, all fit.
            </p>
          </article>
          <article>
            <span className="feature-icon green">
              <ClipboardCheck size={20} />
            </span>
            <h3>Who showed up</h3>
            <p>
              See who's coming, then mark who's here. The little details stay
              organized so you can be present.
            </p>
          </article>
        </div>
      </section>

      <section className="closing">
        <div>
          <span className="eyebrow">MAKE ROOM FOR THE GOOD STUFF</span>
          <h2>
            Let’s get everyone
            <br />
            in the same room.
          </h2>
        </div>
        <Link className="button button-light" href="/app">
          Get started <ArrowRight size={17} />
        </Link>
        <div className="closing-sun" />
      </section>

      <footer className="landing-footer">
        <Link className="brand" href="/">
          <span className="brand-mark">
            <CheckCheck size={17} />
          </span>
          attend<span className="brand-dot">.</span>
        </Link>
        <span>Made for showing up.</span>
        <span>© 2026 Attend</span>
      </footer>
    </main>
  );
}
