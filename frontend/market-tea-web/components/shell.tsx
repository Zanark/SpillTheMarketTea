"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Bookmark, BookOpen, Building2, ChartNoAxesCombined, Coffee, Globe2, Menu, Newspaper } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTea } from "./tea-provider";
import { ThemeToggle } from "./theme-toggle";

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
  const { saved, storageError, saveWarning, market, setMarket } = useTea();
  const normalizedPath = path === "/" ? path : path.replace(/\/$/, "") + "/";
  const isBrief = market === "IN" && normalizedPath === "/";
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => {
    if (!menu.current) return;
    menu.current.open = false;
    menu.current.querySelector("summary")?.focus();
  };
  useEffect(() => { if (menu.current) menu.current.open = false; }, [path]);
  const links = navigation.map(({ label, href, icon: Icon }) => <Link key={href} href={href}
    aria-current={normalizedPath === href ? "page" : undefined} className="edition-link">
    <Icon size={17} /><span>{label}</span>{label === "Saved" && saved.length > 0 && <span className="nav-count">{saved.length}</span>}
  </Link>);
  return <div className={`app-shell editorial-shell${isBrief ? " is-brief" : ""}`}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="masthead newspaper-masthead">
      <Link href="/" className="masthead-brand" aria-label="The Market Tea home">The Market Tea</Link>
      <div className="newspaper-navigation">
        <span className="masthead-edition">{market === "IN" ? "India focus" : "US · Coming soon"}</span>
        <nav className="newspaper-sections" aria-label="Primary sections">{links}</nav>
        <div className="masthead-tools">
          <ThemeToggle />
          <details ref={menu} className="section-menu" onKeyDown={event => {
            if (event.key === "Escape" && menu.current?.open) {
              menu.current.open = false; menu.current.querySelector("summary")?.focus();
            }
          }} onBlur={event => {
            if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}>
            <summary aria-label="Open menu"><Menu size={19} /></summary>
            <nav aria-label="All sections" onClick={event => {
              if (event.target instanceof Element && event.target.closest("a")) closeMenu();
            }}>{links}
              <label className="market-picker"><span>Market</span><select aria-label="Target market" value={market} onChange={event => {
                if (event.target.value === "IN" || event.target.value === "US") { setMarket(event.target.value); closeMenu(); }
              }}><option value="IN">India</option><option value="US">US · Coming soon</option></select></label>
              <Link className="edition-link" href="/about/">Sources &amp; how it works</Link><a className="edition-link" href="https://github.com/Zanark/SpillTheMarketTea" target="_blank" rel="noreferrer">Behind the brew <ArrowUpRight size={14} /></a></nav>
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
