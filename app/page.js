import Link from "next/link";

export default function Home() {
  return (
    <main className="home">
      <div className="home-card">
        <p className="eyebrow">Site AR Viewer · Prototype</p>
        <h1>See the finished room over the real site.</h1>
        <ol>
          <li>Stand at the render&apos;s standing spot in the room.</li>
          <li>Tap <b>Start</b> and allow camera + motion.</li>
          <li>Face the reference wall and tap <b>Lock</b>.</li>
          <li>Slide between <b>Now</b> and <b>Finished</b>.</li>
        </ol>
        <Link className="btn primary big" href="/lens">Open Room Lens</Link>
        <p className="muted">
          Uses a demo room by default. Load your own 360° render (2:1 equirectangular JPG) inside the lens.
        </p>
      </div>
    </main>
  );
}
