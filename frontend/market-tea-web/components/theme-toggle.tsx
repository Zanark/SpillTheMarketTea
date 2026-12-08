"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTea } from "./tea-provider";

const MOTION_MS = 1200;

export function ThemeToggle() {
  const { theme, toggleTheme, ready } = useTea();
  const [angle, setAngle] = useState<number | null>(null);
  const [motion, setMotion] = useState<"sunrise" | "sunset" | null>(null);
  const travel = useRef({ from: -180, to: -180 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const orbitAngle = angle ?? (theme === "dark" ? -180 : 0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    delete document.documentElement.dataset.themeMotion;
  }, []);

  const toggle = (button: HTMLButtonElement) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = theme === "dark" ? "light" : "dark";
    let from = orbitAngle;
    const orbit = button.querySelector(".theme-orbit");
    const running = orbit?.getAnimations().some(animation =>
      animation instanceof CSSTransition && animation.transitionProperty === "transform" && animation.playState === "running");
    if (orbit && running) {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(orbit).transform);
      const principal = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
      // Matrices lose full turns; recover the visible angle before retargeting a rapid click.
      const unwrapped = principal + 360 * Math.floor((travel.current.from - principal + .00001) / 360);
      from = Math.max(travel.current.to, Math.min(travel.current.from, unwrapped));
    }
    const phase = next === "dark" ? -180 : 0;
    const to = reduced ? phase : phase + 360 * Math.floor((from - phase + .00001) / 360);
    travel.current = { from, to };
    setAngle(to);
    if (timer.current) clearTimeout(timer.current);
    if (reduced) {
      setMotion(null);
      delete document.documentElement.dataset.themeMotion;
    } else {
      setMotion(next === "light" ? "sunrise" : "sunset");
      document.documentElement.dataset.themeMotion = "";
      timer.current = setTimeout(() => {
        setMotion(null);
        delete document.documentElement.dataset.themeMotion;
      }, MOTION_MS + 100);
    }
    toggleTheme();
  };

  return <button type="button" className="theme-toggle day-cycle-toggle" disabled={!ready}
    aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
    title={`${theme === "dark" ? "Sunrise: light" : "Sunset: dark"} theme`}
    data-motion={motion ?? undefined}
    style={{ "--theme-orbit-angle": `${orbitAngle}deg` } as CSSProperties}
    onClick={event => toggle(event.currentTarget)}>
    <span className="theme-scene" aria-hidden="true">
      <span className="theme-sky" />
      <svg className="theme-stars" width="56" height="32" viewBox="0 0 56 32" fill="currentColor"><circle cx="10" cy="8" r="1" /><circle cx="43" cy="6" r=".8" /><path d="m40 14 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z" /></svg>
      <span className="theme-orbit"><Sun className="theme-sun" size={20} /><Moon className="theme-moon" size={16} /></span>
      <svg className="theme-clouds" width="56" height="32" viewBox="0 0 56 32" fill="currentColor"><path d="M1 19h11a2.5 2.5 0 0 0 .3-5 3.6 3.6 0 0 0-6.9-1.2A3.3 3.3 0 0 0 1 19Zm42-3h12a2.6 2.6 0 0 0 .1-5.2 3.5 3.5 0 0 0-6.5-1.5A3.6 3.6 0 0 0 43 16Z" /></svg>
      <svg className="theme-water" width="56" height="12" viewBox="0 0 56 12" fill="none"><path d="M0 3c7-4 12 4 20 0s13 4 21 0 12 2 15 0v9H0Z" fill="currentColor" /><path d="M4 6h10m10 0h7m10 0h9M17 9h10m8 0h6" stroke="currentColor" strokeOpacity=".4" strokeWidth=".6" /></svg>
    </span>
    <span className="theme-toggle-label">{theme === "dark" ? "Dark" : "Light"}</span>
  </button>;
}
