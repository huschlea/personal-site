"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ResponseJournalSandbox } from "../components/ResponseJournalSandbox";
import { HumanAgentSandbox } from "../components/HumanAgentSandbox";
import { DixonScheduleSandbox } from "../components/DixonScheduleSandbox";
// Single source for the essays: rendered here, and compiled into the
// design-system chat corpus by scripts/build-design-system-corpus.mjs.
import observations from "../content/observations.json";

// Runs before paint on the client; falls back to useEffect during SSR to avoid
// React's "useLayoutEffect does nothing on the server" warning.
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type Tab = "home" | "design" | "music" | "observations" | "changelog";

const PATH_TO_TAB: Record<string, Tab> = {
  "": "home",
  "home": "home",
  "design": "design",
  "work": "design",
  "music": "music",
  "observations": "observations",
  "changelog": "changelog",
  "promptlog": "changelog",
};

const GIG_POSTERS = [
  { name: "lyla-minor-2", alt: "Lyla Minor gig poster", width: 1740, height: 2174, large: "1740" },
  { name: "elvis-batchild", alt: "Elvis Batchild gig poster", width: 1740, height: 2174, large: "1740" },
  { name: "little-planet", alt: "Little Planet gig poster", width: 1753, height: 2179, large: "1753" },
  { name: "lyla-minor", alt: "Lyla Minor gig poster", width: 1302, height: 1627, large: "1302" },
  { name: "esteb", alt: "McKenna Esteb gig poster", width: 1737, height: 2170, large: "1737" },
  { name: "dull-culprit", alt: "Dull Culprit gig poster", width: 955, height: 1194, large: "955" },
  { name: "bathroom-poets", alt: "The Bathroom Poets gig poster", width: 955, height: 1193, large: "955" },
  { name: "shoecraft", alt: "Fine Arts Shoecraft gig poster", width: 1740, height: 2174, large: "1740" },
] as const;


// Hidden from public view, not deleted. Flip to true to bring back the Design
// and Observations tabs and the Resume link. Routes still resolve by direct URL.
const SHOW_HIDDEN_NAV = false;

function UpRightArrow() {
  return (
    <svg
      className="v2-link-arrow"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.2"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3.25 8.75 8.75 3.25" />
      <path d="M4.25 3.25h4.5v4.5" />
    </svg>
  );
}

export default function Site({ changelog, initialTab = "home" }: { changelog: string[]; initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [houseHintHidden, setHouseHintHidden] = useState(false);
  const mountedRef = useRef(false);
  const houseStripRef = useRef<HTMLDivElement>(null);

  // Path-based tab routing (with legacy hash fallback)
  useEffect(() => {
    const hash = window.location.hash.slice(1).toLowerCase();
    if (hash && PATH_TO_TAB[hash]) {
      const target = PATH_TO_TAB[hash];
      setTab(target);
      history.replaceState(null, "", target === "home" ? "/" : `/${target}`);
    }
    const readPath = () => {
      const segment = window.location.pathname.toLowerCase().replace(/^\/+|\/+$/g, "");
      const next = PATH_TO_TAB[segment];
      if (!next) return;
      setTab(next);
    };
    window.addEventListener("popstate", readPath);
    return () => window.removeEventListener("popstate", readPath);
  }, []);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, "") || "/";
    const desiredPath = tab === "home" ? "/" : `/${tab}`;
    if (currentPath !== desiredPath) {
      history.pushState(null, "", desiredPath);
    }
    window.scrollTo({ top: 0 });
  }, [tab]);

  // Image fade-in. Runs before paint (layout effect) so images that are already
  // cached/complete are revealed instantly — no fade — instead of re-running the
  // fade-in every time a panel remounts on a tab switch. Only images still
  // arriving over the network fade in, which is the intended first-load touch.
  useIsoLayoutEffect(() => {
    document.querySelectorAll<HTMLImageElement>(".site-v2 .v2-img").forEach((img) => {
      if (img.classList.contains("v2-loaded")) return;
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add("v2-instant", "v2-loaded");
      } else {
        const reveal = () => img.classList.add("v2-loaded");
        img.addEventListener("load", reveal, { once: true });
        img.addEventListener("error", reveal, { once: true });
      }
    });
  }, [tab]);

  useEffect(() => {
    if (tab !== "design") return;
    const strip = houseStripRef.current;
    if (!strip) return;
    setHouseHintHidden(false);

    let dragging = false;
    let startX = 0;
    let startScroll = 0;
    let velX = 0;
    let lastX = 0;
    let lastT = 0;
    let rafId = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      dragging = true;
      startX = e.clientX;
      startScroll = strip.scrollLeft;
      lastX = e.clientX;
      lastT = Date.now();
      velX = 0;
      strip.classList.add("v2-dragging");
      strip.setPointerCapture(e.pointerId);
      cancelAnimationFrame(rafId);
      e.preventDefault();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const now = Date.now();
      const dt = Math.max(1, now - lastT);
      velX = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastT = now;
      strip.scrollLeft = startScroll - (e.clientX - startX);
    };

    const onEndDrag = () => {
      if (!dragging) return;
      dragging = false;
      strip.classList.remove("v2-dragging");

      let v = -velX * 16;
      const coast = () => {
        if (Math.abs(v) < 0.3) return;
        strip.scrollLeft += v;
        v *= 0.92;
        rafId = requestAnimationFrame(coast);
      };
      coast();
    };

    const hideHint = () => setHouseHintHidden(true);

    strip.addEventListener("pointerdown", onPointerDown);
    strip.addEventListener("pointermove", onPointerMove);
    strip.addEventListener("pointerup", onEndDrag);
    strip.addEventListener("pointercancel", onEndDrag);
    strip.addEventListener("pointerdown", hideHint, { once: true });
    strip.addEventListener("scroll", hideHint, { once: true });

    return () => {
      cancelAnimationFrame(rafId);
      strip.removeEventListener("pointerdown", onPointerDown);
      strip.removeEventListener("pointermove", onPointerMove);
      strip.removeEventListener("pointerup", onEndDrag);
      strip.removeEventListener("pointercancel", onEndDrag);
      strip.removeEventListener("pointerdown", hideHint);
      strip.removeEventListener("scroll", hideHint);
    };
  }, [tab]);

  return (
    <div className="site site-v2">
      <nav className="v2-tabs">
        <button
          className={`v2-tab v2-tab-name ${tab === "home" ? "v2-tab-active" : ""}`}
          onClick={() => setTab("home")}
        >
          Alden Huschle
        </button>
        {SHOW_HIDDEN_NAV && (
          <button
            className={`v2-tab ${tab === "design" ? "v2-tab-active" : ""}`}
            onClick={() => setTab("design")}
          >
            Design
          </button>
        )}
        <button
          className={`v2-tab ${tab === "music" ? "v2-tab-active" : ""}`}
          onClick={() => setTab("music")}
        >
          Music
        </button>
        {SHOW_HIDDEN_NAV && (
          <span className="v2-tab-group">
            <button
              className={`v2-tab ${tab === "observations" ? "v2-tab-active" : ""}`}
              onClick={() => setTab("observations")}
            >
              Observations
            </button>
          </span>
        )}
        <a className="v2-tab" href="mailto:alden@aldenhuschle.com">Contact</a>
      </nav>

      {/* ─── HOME ─── */}
      {tab === "home" && (
        <section className="v2-panel v2-panel-home">
          <div className="v2-feature-image">
            <picture className="v2-feature-image-pic v2-feature-image-default">
              <source type="image/avif" srcSet="/optimized/home-feature-800.avif 800w, /optimized/home-feature-1600.avif 1600w, /optimized/home-feature-2500.avif 2500w" sizes="(max-width: 768px) 100vw, 620px" />
              <source type="image/webp" srcSet="/optimized/home-feature-800.webp 800w, /optimized/home-feature-1600.webp 1600w, /optimized/home-feature-2500.webp 2500w" sizes="(max-width: 768px) 100vw, 620px" />
              <img className="v2-img" src="/home-feature.jpg" alt="" width={3024} height={1684} loading="eager" fetchPriority="high" decoding="async" />
            </picture>
          </div>

          {SHOW_HIDDEN_NAV && (
            <div className="v2-footer-links">
              <a
                href="/alden-huschle-resume-june-2026.pdf"
                target="_blank"
                rel="noopener"
              >
                Resume
              </a>
              <span className="v2-footer-sep"> / </span>
              <a href="mailto:alden@aldenhuschle.com">Contact</a>
            </div>
          )}
        </section>
      )}

      {/* ─── DESIGN ─── */}
      {tab === "design" && (
        <section className="v2-panel v2-panel-design">
          <div className="v2-section">
            <h2 className="v2-section-title">Design OS</h2>
            <p className="v2-section-kicker">Concept</p>
            <p className="v2-section-body">
              A living design system that codifies what a brand knows, how it speaks, the machinery it employs, and the laws that keep it uniform and distinct.
            </p>
            <p className="v2-section-body v2-release-links">
              <a href="/design-os" className="v2-link">Explore the system <UpRightArrow /></a>
            </p>
          </div>

          <div className="v2-section">
            <h2 className="v2-section-title">WethosAI</h2>
            <p className="v2-section-kicker">In-house</p>
            <p className="v2-section-body">
              WethosAI is an executive decision intelligence company incubated inside NumberOne AI. I lead brand and web design with an AI-forward identity built from scratch so the surface area of the work can move as fast as the product.
            </p>
            <p className="v2-section-body v2-release-links">
              <a href="https://wethos.ai/" target="_blank" rel="noopener" className="v2-link">Live at wethos.ai <UpRightArrow /></a>
            </p>
            <div style={{ marginTop: "clamp(0.5rem, 1.2vw, 1rem)" }}>
              <HumanAgentSandbox />
            </div>
          </div>

          <div className="v2-section">
            <h2 className="v2-section-title">Prompting People</h2>
            <p className="v2-section-kicker">Side project</p>
            <p className="v2-section-body">
              Most social products are built around ephemerality. Click and scroll until you (maybe) find something interesting, move on. Prompting People is built around the opposite instinct: sitting still as a feature, not a flaw.
            </p>
            <p className="v2-section-body">
              The core mechanic is simple. One prompt at a time. Written by humans for humans. You write your response before you can read anyone else&apos;s. The feed only opens after you&apos;ve contributed something unique to you.
            </p>
            <p className="v2-section-body v2-aside">
              In the final stages of development.
            </p>
            <div style={{ marginTop: "clamp(1.5rem, 3vw, 2rem)" }}>
              <ResponseJournalSandbox />
            </div>
          </div>

          <div className="v2-section">
            <h2 className="v2-section-title">Dixon Creative Center</h2>
            <p className="v2-section-kicker">Client work</p>
            <p className="v2-section-body">
              Dixon Creative Center is a creative center in Long Beach. The site is built around a facade-as-interface conceit: a hand-drawn pen-and-paper world where every surface speaks the same visual language.
            </p>
            <p className="v2-section-body v2-release-links">
              <a href="https://dixoncreativecenter.com/" target="_blank" rel="noopener" className="v2-link">Live at dixoncreativecenter.com <UpRightArrow /></a>
            </p>
            <div style={{ marginTop: "clamp(1.5rem, 3vw, 2rem)" }}>
              <DixonScheduleSandbox />
            </div>
          </div>

          <div className="v2-section">
            <h2 className="v2-section-title">Gig posters</h2>
            <p className="v2-section-kicker">Client work</p>
            <p className="v2-section-body">
              A set of show posters made for Seattle&apos;s music scene circa 2022, designed to bring a distinct visual identity to each bill.
            </p>
            <div className="v2-poster-grid">
              {GIG_POSTERS.map((poster) => (
                <picture key={poster.name}>
                  <source type="image/avif" srcSet={`/optimized/poster-${poster.name}-800.avif 800w, /optimized/poster-${poster.name}-${poster.large}.avif ${poster.large}w`} sizes="(max-width: 759px) 100vw, 250px" />
                  <source type="image/webp" srcSet={`/optimized/poster-${poster.name}-800.webp 800w, /optimized/poster-${poster.name}-${poster.large}.webp ${poster.large}w`} sizes="(max-width: 759px) 100vw, 250px" />
                  <img className="v2-img" src={`/poster-${poster.name}.png`} alt={poster.alt} width={poster.width} height={poster.height} loading="lazy" decoding="async" />
                </picture>
              ))}
            </div>
          </div>

          <div className="v2-section">
            <h2 className="v2-section-title">A House Is Not a Home</h2>
            <p className="v2-section-kicker">Side project</p>
            <p className="v2-section-body">
              A collection of images from Snoqualmie, WA, and Seattle, WA, pieced together into a horizontal composition of contrast.
            </p>
            <div className="v2-house-body" ref={houseStripRef} aria-label="A house is not a home image strip">
              <div className="v2-house-strip">
                <picture>
                  <source type="image/avif" srcSet="/optimized/house-strip-4500.avif 4500w, /optimized/house-strip-9000.avif 9000w, /optimized/house-strip-12000.avif 12000w" sizes="(max-width: 640px) 3304px, 6608px" />
                  <source type="image/webp" srcSet="/optimized/house-strip-4500.webp 4500w, /optimized/house-strip-9000.webp 9000w" sizes="(max-width: 640px) 3304px, 6608px" />
                  <img className="v2-img v2-house-img" src="/house-strip.jpg" alt="A house is not a home" width={12000} height={763} loading="eager" fetchPriority="high" decoding="async" />
                </picture>
              </div>
            </div>
            <div className={`v2-house-hint${houseHintHidden ? " v2-house-hint-hidden" : ""}`} aria-hidden="true">
              <svg viewBox="0 0 56 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="15" y1="12" x2="4" y2="12" />
                <polyline points="9,7 4,12 9,17" />
                <circle cx="28" cy="12" r="3" fill="currentColor" stroke="none" />
                <line x1="41" y1="12" x2="52" y2="12" />
                <polyline points="47,7 52,12 47,17" />
              </svg>
            </div>
          </div>
        </section>
      )}

      {/* ─── MUSIC ─── */}
      {tab === "music" && (
        <section className="v2-panel v2-panel-music">
          <div className="v2-section v2-music-release">
            <a href="https://untitled.stream/library/project/vb44xdBFQh4WQ15UdPJmX" target="_blank" rel="noopener" className="v2-cover" aria-label="album-01_wip-unmixed">
              <picture>
                <source type="image/webp" srcSet="/optimized/cover-unmixed.webp" />
                <img className="v2-img" src="/cover-unmixed.png" alt="album-01_wip-unmixed cover" width={884} height={884} loading="lazy" decoding="async" />
              </picture>
            </a>
            <div className="v2-music-info">
              <h2 className="v2-section-title">album-01_wip-unmixed</h2>
              <p className="v2-section-kicker">Alden Huschle</p>
              <p className="v2-section-body v2-release-links">
                <a href="https://untitled.stream/library/project/vb44xdBFQh4WQ15UdPJmX" target="_blank" rel="noopener" className="v2-link">Listen to the work in progress <UpRightArrow /></a>
              </p>
            </div>
          </div>

          <div className="v2-section v2-music-release">
            <a href="https://music.apple.com/us/album/lyla-minor-ep/1754043528" target="_blank" rel="noopener" className="v2-cover">
              <picture>
                <source type="image/avif" srcSet="/optimized/cover-lyla-minor-400.avif 400w, /optimized/cover-lyla-minor-800.avif 800w, /optimized/cover-lyla-minor-1600.avif 1600w" sizes="(max-width: 480px) 320px, 240px" />
                <source type="image/webp" srcSet="/optimized/cover-lyla-minor-400.webp 400w, /optimized/cover-lyla-minor-800.webp 800w, /optimized/cover-lyla-minor-1600.webp 1600w" sizes="(max-width: 480px) 320px, 240px" />
                <img className="v2-img" src="/cover-lyla-minor.jpg" alt="Lyla Minor EP cover" width={1200} height={1200} loading="lazy" decoding="async" />
              </picture>
            </a>
            <div className="v2-music-info">
              <h2 className="v2-section-title">Lyla Minor — EP</h2>
              <p className="v2-section-kicker">Lyla Minor</p>
              <p className="v2-section-body v2-release-links">
                <a href="https://music.apple.com/us/album/lyla-minor-ep/1754043528" target="_blank" rel="noopener" className="v2-link">Apple Music</a>
                <span className="v2-footer-sep"> / </span>
                <a href="https://open.spotify.com/album/24py69B0xZhT1V27lXv8us" target="_blank" rel="noopener" className="v2-link">Spotify</a>
              </p>
            </div>
          </div>

          <div className="v2-section v2-music-release">
            <a href="https://music.apple.com/us/album/intermezzos-vol-1-ep/1754047264" target="_blank" rel="noopener" className="v2-cover">
              <picture>
                <source type="image/avif" srcSet="/optimized/cover-intermezzos-400.avif 400w, /optimized/cover-intermezzos-800.avif 800w, /optimized/cover-intermezzos-1600.avif 1600w" sizes="(max-width: 480px) 320px, 240px" />
                <source type="image/webp" srcSet="/optimized/cover-intermezzos-400.webp 400w, /optimized/cover-intermezzos-800.webp 800w, /optimized/cover-intermezzos-1600.webp 1600w" sizes="(max-width: 480px) 320px, 240px" />
                <img className="v2-img" src="/cover-intermezzos.jpg" alt="Intermezzos Vol. 1 EP cover" width={1200} height={1200} loading="lazy" decoding="async" />
              </picture>
            </a>
            <div className="v2-music-info">
              <h2 className="v2-section-title">Intermezzos Vol. 1 — EP</h2>
              <p className="v2-section-kicker">Lyla Minor</p>
              <p className="v2-section-body v2-release-links">
                <a href="https://music.apple.com/us/album/intermezzos-vol-1-ep/1754047264" target="_blank" rel="noopener" className="v2-link">Apple Music</a>
                <span className="v2-footer-sep"> / </span>
                <a href="https://open.spotify.com/album/0BDZT0rTYIAtGlzGr10YDl" target="_blank" rel="noopener" className="v2-link">Spotify</a>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ─── OBSERVATIONS ─── */}
      {tab === "observations" && (
        <section className="v2-panel v2-panel-observations">
          {observations.map((w, i) => (
            <div className={`v2-section v2-writing-entry${i === 0 ? " v2-section-first" : ""}`} key={w.title}>
              <h2 className="v2-section-title">{w.title}</h2>
              <p className="v2-section-body">{w.body}</p>
            </div>
          ))}
        </section>
      )}

      {/* ─── CHANGELOG ─── */}
      {tab === "changelog" && (
        <section className="v2-panel v2-panel-changelog">
          <ol className="v2-changelog" style={{ counterReset: `v2log ${changelog.length + 1}` }}>
            {[...changelog].reverse().map((entry, i) => (
              <li key={i} className="v2-changelog-entry"><p>{entry}</p></li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
