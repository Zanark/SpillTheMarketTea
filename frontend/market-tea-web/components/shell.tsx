"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Bookmark, BookOpen, Building2, ChartNoAxesCombined, Coffee, Globe2, Layers3, Menu, Newspaper, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTea } from "./tea-provider";
import { ThemeToggle } from "./theme-toggle";
import { TeaWordmark } from "./tea-wordmark";
import { BriefFilters, SourceStatus } from "./reader-desk";

export const navigation = [
  { label: "The Brief", href: "/", icon: Newspaper },
  { label: "Markets", href: "/markets/", icon: ChartNoAxesCombined },
  { label: "Companies", href: "/companies/", icon: Building2 },
  { label: "Economy", href: "/economy/", icon: Globe2 },
  { label: "Learn", href: "/learn/", icon: BookOpen },
  { label: "Saved", href: "/saved/", icon: Bookmark },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { saved, storageError, saveWarning, market, setMarket, depthView, setDepthView, glassOpacity, setGlassOpacity, feed, error } = useTea();
  const normalizedPath = path === "/" ? path : path.replace(/\/$/, "") + "/";
  const isBrief = market === "IN" && normalizedPath === "/";
  const menu = useRef<HTMLDetailsElement>(null);
  const [animateTea, setAnimateTea] = useState(true);
  const [fontError, setFontError] = useState("");
  const closeMenu = () => {
    if (!menu.current) return;
    menu.current.open = false;
    menu.current.querySelector("summary")?.focus();
  };
  useEffect(() => { if (menu.current) menu.current.open = false; }, [path]);
  useEffect(() => {
    const dismissOutside = (event: PointerEvent) => {
      const current = menu.current;
      if (current?.open && !event.composedPath().includes(current)) current.open = false;
    };
    document.addEventListener("pointerdown", dismissOutside, true);
    return () => document.removeEventListener("pointerdown", dismissOutside, true);
  }, []);
  const links = navigation.map(({ label, href, icon: Icon }) => <Link key={href} href={href}
    aria-current={normalizedPath === href ? "page" : undefined} className="edition-link">
    <Icon size={17} /><span>{label}</span>{label === "Saved" && saved.length > 0 && <span className="nav-count">{saved.length}</span>}
  </Link>);
  return <div className={`app-shell editorial-shell${isBrief ? " is-brief" : ""}`}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="masthead newspaper-masthead">
      <Link href="/" className="masthead-brand" aria-label="The Market Tea home">
        <svg className="tea-paper-mark" width="44" height="44" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M12 30h38l7 25H6z" fill="currentColor" opacity=".1" />
          <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 30h-4L6 55h51l-7-25h-5M12 45h12m-13 5h17m8-5h12m-13 5h15" />
            <path d="M21 22h21v8c0 8-4 12-10.5 12S21 38 21 30z" fill="var(--surface)" />
            <path d="M42 25h3a5 5 0 0 1 0 10h-4M18 42h27M27 17c-5-4 4-6 0-11m10 11c-5-4 4-6 0-11M35 23v10" />
            <path d="m32 33 3-2 3 2v5h-6z" fill="currentColor" opacity=".65" />
          </g>
        </svg>
        <span className="brand-copy"><span className="brand-title">The Market <em><TeaWordmark animate={animateTea} onError={setFontError} /></em></span></span>
      </Link>
      <div className="newspaper-navigation">
        <span className="masthead-edition">{market === "IN" ? "India edition" : "US · Coming soon"}</span>
        <div className="masthead-tools">
          <ThemeToggle />
          <details ref={menu} className="section-menu" onKeyDown={event => {
            if (event.key === "Escape" && menu.current?.open) {
              menu.current.open = false; menu.current.querySelector("summary")?.focus();
            }
          }} onBlur={event => {
            if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}>
            <summary aria-label="Open menu"><Menu size={19} />{isBrief && (error || feed?.preparation?.lastError
              || feed?.feeds?.some(receipt => receipt.status === "unavailable")) && <span className="menu-source-alert" aria-label="Source or preparation issue">!</span>}</summary>
            <nav aria-label="All sections" onClick={event => {
              if (event.target instanceof Element && event.target.closest("a")) closeMenu();
            }}>
              <div className="section-menu-group" aria-label="Destinations">{links}</div>
              {isBrief && <section className="section-menu-group section-menu-sources" aria-label="Sources and refresh">
                <p className="section-menu-heading">Sources &amp; refresh</p>
                <SourceStatus compact />
              </section>}
              {isBrief && <BriefFilters />}
              <section className="section-menu-group section-menu-settings" aria-label="Reading preferences">
              <p className="section-menu-heading">Reading preferences</p>
              <label className="glass-opacity"><span>Card opacity <output>{glassOpacity}%</output></span>
                <input aria-label="Card opacity" type="range" min="35" max="100" step="1" value={glassOpacity}
                  onChange={event => setGlassOpacity(Number(event.target.value))} />
                <small>Lower is more transparent. Reduced-transparency settings override this control.</small>
              </label>
              <label className="market-picker"><span>Market</span><select aria-label="Target market" value={market} onChange={event => {
                if (event.target.value === "IN" || event.target.value === "US") { setMarket(event.target.value); closeMenu(); }
              }}><option value="IN">India</option><option value="US">US · Coming soon</option></select></label>
              <button className="depth-toggle" aria-pressed={depthView} onClick={() => setDepthView(!depthView)}
                title="Optional 3D story view"><Layers3 size={17} /><span>3D view</span>
                <span className="depth-toggle-state" aria-hidden="true">{depthView ? "On" : "Off"}</span></button>
              <button className="wordmark-motion-toggle" aria-pressed={animateTea} onClick={() => setAnimateTea(!animateTea)}>
                {animateTea ? <Pause size={17} /> : <Play size={17} />}
                <span>{animateTea ? "Pause tea lettering" : "Resume tea lettering"}</span>
                <span className="depth-toggle-state" aria-hidden="true">{animateTea ? "On" : "Off"}</span></button>
              <small className="wordmark-motion-note">30 cursive fonts, two per second. Reduced motion stops cycling.</small>
              {fontError && <p className="source-error-detail" role="alert">{fontError}</p>}
              </section>
              <div className="section-menu-group section-menu-about">
              <Link className="edition-link" href="/about/">Sources &amp; how it works</Link><a className="edition-link" href="https://github.com/Zanark/SpillTheMarketTea" target="_blank" rel="noreferrer">Behind the brew <ArrowUpRight size={14} /></a>
              </div></nav>
          </details>
        </div>
      </div>
    </header>
    <div className="main-shell">
      {storageError && <p className="storage-warning" role="alert">{storageError}</p>}
      {saveWarning && <p className="storage-warning" role="alert">{saveWarning}</p>}
      {market === "US" ? <main id="main-content" className="reader-main prose-page"><p className="eyebrow">US MARKET</p><h1>Coming soon.</h1><p>US-market news, companies, economy and learning coverage are not implemented yet. Indian-market content is not relabelled as US coverage.</p><button className="primary-link" onClick={() => setMarket("IN")}>Back to Indian market</button></main> : children}
      {!isBrief && <footer className="footer"><span><Coffee size={16} /> Brewed for curious minds.</span><p>Educational context, not investment advice. No invented news, fake prices or hidden tracking.</p><Link href="/about/">Sources &amp; how it works <ArrowUpRight size={13} /></Link></footer>}
    </div>
    {!isBrief && <nav className="mobile-dock" aria-label="Reading shortcuts">{navigation.filter(item => item.href === "/" || item.href === "/saved/").map(({ label, href, icon: Icon }) => <Link key={href} href={href} aria-current={normalizedPath === href ? "page" : undefined}><Icon size={18} />{label}{label === "Saved" && saved.length > 0 && <span>{saved.length}</span>}</Link>)}</nav>}
  </div>;
}
