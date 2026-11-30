import Link from "next/link";
import { ArrowLeft, CheckCheck } from "lucide-react";
import { PublicEvents } from "../../components/public-events";

export default function EventsDiscoveryPage() {
  return (
    <main className="landing landing-simple">
      <header className="landing-nav">
        <Link className="brand" href="/">
          <span className="brand-mark"><CheckCheck size={18} /></span>
          attend<span className="brand-dot">.</span>
        </Link>
        <Link className="nav-link" href="/"><ArrowLeft size={15} /> Home</Link>
      </header>

      <section className="simple-hero">
        <span className="eyebrow">OPEN TO EVERYONE</span>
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
