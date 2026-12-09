import Link from "next/link";
import { PLAN } from "../lib/plans/revisedGround";

const highlights = [
  ["01", "Place the entrance", "Align the main door to the real site, then set the plan direction."],
  ["02", "Walk the rooms", "Move from the foyer into the hall, bedroom, work space and washroom."],
  ["03", "Walk the real layout", "Move around the full-scale house and look into each room."],
];

export default function Home() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <Link href="/" className="brand-lockup" aria-label="Map AR home">
          <span className="brand-mark">M</span>
          <span>MAP<span className="brand-light">/</span>AR</span>
        </Link>
        <span className="nav-project"><span className="status-dot" /> REVISED GROUND FLOOR</span>
        <Link href="/site" className="nav-action">Open project <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> A HOME BEFORE IT EXISTS</p>
          <h1>Walk the plan.<br /><em>See the place.</em></h1>
          <p className="hero-intro">
            Place the main entrance on the real plot, then walk through the full-scale home and see where the rooms and furniture will be.
          </p>
          <div className="hero-actions">
            <Link href="/site" className="launch-button">Start the walk-through <span aria-hidden="true">→</span></Link>
            <span className="secure-note"><span aria-hidden="true">⌖</span> Designed for phone &amp; iPad</span>
          </div>
          <div className="hero-meta">
            <div><span className="meta-value">01</span><span className="meta-label">GROUND FLOOR</span></div>
            <div><span className="meta-value">34 × 41</span><span className="meta-label">PLOT · FEET</span></div>
            <div><span className="meta-value">10 ft</span><span className="meta-label">CEILING HEIGHT</span></div>
          </div>
        </div>

        <div className="plan-feature">
          <div className="plan-feature-top"><span>PROJECT DRAWING</span><span>GF · REVISION 02</span></div>
          <div className="plan-image-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PLAN.map} alt="Revised ground-floor plan showing the hall, work space, bedroom, washroom, utility and garden" />
            <span className="plan-pin entrance-pin"><span /> MAIN ENTRANCE</span>
            <span className="plan-pin bedroom-pin"><span /> BEDROOM</span>
          </div>
          <div className="plan-feature-bottom"><span>ORIENTATION</span><span className="orientation-value">NORTH ← &nbsp;·&nbsp; EAST ↑</span></div>
        </div>
      </section>

      <section className="steps-section" aria-labelledby="steps-title">
        <div className="steps-heading">
          <p className="eyebrow">FROM DRAWING TO PLACE</p>
          <h2 id="steps-title">An idea you can step into.</h2>
        </div>
        <div className="steps-grid">
          {highlights.map(([number, title, detail]) => (
            <article className="step-item" key={number}>
              <span className="step-number">{number}</span>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="landing-footer"><span>MAP/AR · CONCEPT PREVIEW</span><span>BASED ON THE SUPPLIED REVISED FLOOR PLAN</span></footer>
    </main>
  );
}
