"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Bookmark, BookOpen, Building2, ChartNoAxesCombined, Coffee, Globe2, Moon, Newspaper, Sun } from "lucide-react";
import { useTea } from "./tea-provider";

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
  const { theme, toggleTheme, saved, storageError, saveWarning } = useTea();
  const normalizedPath = path === "/" ? path : path.replace(/\/$/, "") + "/";
  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="The Market Tea home"><span className="brand-icon"><Coffee size={25} strokeWidth={2} /></span><span>the market<span className="brand-tea">tea<span className="lime">.</span></span></span></Link>
      <div className="edition-tag">THE WORLD, DECODED.</div>
      <nav className="main-nav" aria-label="Main navigation">
        {navigation.map(({ label, href, icon: Icon }) => <Link key={href} href={href} aria-current={normalizedPath === href ? "page" : undefined} className={normalizedPath === href ? "nav-link active" : "nav-link"}>
          <Icon size={19} /><span>{label}</span>{label === "Saved" && saved.length > 0 && <span className="nav-count">{saved.length}</span>}
        </Link>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note"><span className="small-caps">LESS NOISE.<br />MORE &ldquo;OH, I GET IT.&rdquo;</span><p>Your reading desk for the money side of the world.</p><Coffee size={28} /></div>
        <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}><Sun size={17} /><span>{theme === "dark" ? "Dark" : "Light"} roast</span><Moon size={17} /></button>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><span className="topbar-label">A LITTLE CONTEXT GOES A LONG WAY.</span><a href="https://github.com/Zanark/SpillTheMarketTea" target="_blank" rel="noreferrer">Behind the brew <ArrowUpRight size={14} /></a></header>
      {storageError && <p className="storage-warning" role="alert">{storageError}</p>}
      {saveWarning && <p className="storage-warning" role="alert">{saveWarning}</p>}
      {children}
      <footer className="footer"><span><Coffee size={16} /> Brewed for curious minds.</span><p>Educational context, not investment advice. No generated news, fake prices or hidden tracking.</p><Link href="/about/">Sources &amp; how it works <ArrowUpRight size={13} /></Link></footer>
    </div>
  </div>;
}
