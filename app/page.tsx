import Link from "next/link";
import { ArrowRight, CheckCheck } from "lucide-react";
import { PublicEvents } from "../components/public-events";

export default function Home() {
  return (
    <main className="landing landing-simple">
      <header className="landing-nav">
        <Link className="brand" href="/">
          <span className="brand-mark"><CheckCheck size={18} /></span>
          attend<span className="brand-dot">.</span>
        </Link>
        <Link className="nav-link" href="/auth">Sign in <ArrowRight size={15} /></Link>
      </header>

      <section className="simple-hero">
        <span className="eyebrow">GATHER, SHOW UP, REPEAT</span>
        <h1>Find your next <em>gathering.</em></h1>
        <p>Browse public events and save your place.</p>
      </section>

      <PublicEvents />

      <footer className="landing-footer">
        <Link className="brand" href="/">
          <span className="brand-mark"><CheckCheck size={17} /></span>
          attend<span className="brand-dot">.</span>
        </Link>
        <span>Made for showing up.</span>
        <span>© 2026 Attend</span>
      </footer>
    </main>
  );
}
