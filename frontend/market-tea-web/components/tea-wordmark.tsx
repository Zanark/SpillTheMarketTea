"use client";

import { useEffect, useState } from "react";

type Script = { family: string; alias: string; size: number; x: number; y: number };
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const fallback: Script = { family: "Monotype Corsiva", alias: "Monotype Corsiva", size: 100, x: 10, y: 80 };

export function TeaWordmark({ animate, onError }: { animate: boolean; onError: (message: string) => void }) {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const owned: FontFace[] = [];
    let active = true;
    async function load() {
      const response = await fetch(`${base}/fonts/tea/manifest.json`, { signal: controller.signal });
      if (!response.ok) throw new Error(`Font catalogue returned HTTP ${response.status}.`);
      const manifest: unknown = await response.json();
      if (!manifest || typeof manifest !== "object" || !("fonts" in manifest) || !Array.isArray(manifest.fonts)
        || manifest.fonts.length !== 30) throw new Error("The 30-font catalogue is invalid.");
      const definitions = manifest.fonts.map((value: unknown) => {
        if (!value || typeof value !== "object" || !("family" in value) || typeof value.family !== "string"
          || !("alias" in value) || typeof value.alias !== "string" || !/^MarketTeaScript\d{2}$/.test(value.alias)
          || !("file" in value) || typeof value.file !== "string" || !/^\d{2}-[a-z]+\.(woff2?|ttf|otf)$/.test(value.file))
          throw new Error("A local font definition is invalid.");
        return { family: value.family, alias: value.alias, file: value.file };
      });
      if (new Set(definitions.map(item => item.alias)).size !== 30
        || new Set(definitions.map(item => item.family)).size !== 30) throw new Error("Font definitions must be distinct.");
      await Promise.all(definitions.map(async item => {
        const face = await new FontFace(item.alias, `url("${base}/fonts/tea/${item.file}")`).load();
        owned.push(face);
      }));
      if (!active) return;
      owned.forEach(face => document.fonts.add(face));
      const canvas = document.createElement("canvas").getContext("2d");
      if (!canvas) throw new Error("Font measurement is unavailable.");
      const measured = definitions.map(item => {
        canvas.font = `100px "${item.alias}"`;
        const metrics = canvas.measureText("tea");
        const width = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
        const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
        if (width <= 0 || height <= 0) throw new Error(`${item.family} has no measurable tea lettering.`);
        const scale = Math.min(160 / width, 72 / height);
        return { family: item.family, alias: item.alias, size: 100 * scale,
          x: 90 + (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) * scale / 2,
          y: 55 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) * scale / 2 };
      });
      setScripts(measured);
      onError("");
    }
    load().catch((error: unknown) => {
      if (active && !controller.signal.aborted) {
        owned.forEach(face => document.fonts.delete(face));
        onError(`Tea lettering is paused. ${error instanceof Error ? error.message : "The local fonts could not load."}`);
      }
    });
    return () => {
      active = false;
      controller.abort();
      owned.forEach(face => document.fonts.delete(face));
    };
  }, [onError]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    const configure = () => {
      clearInterval(timer);
      if (animate && scripts.length === 30 && !media.matches && !document.hidden)
        timer = setInterval(() => {
          if (!media.matches && !document.hidden) setIndex(value => (value + 1) % scripts.length);
        }, 500);
    };
    configure();
    media.addEventListener("change", configure);
    document.addEventListener("visibilitychange", configure);
    return () => {
      clearInterval(timer);
      media.removeEventListener("change", configure);
      document.removeEventListener("visibilitychange", configure);
    };
  }, [animate, scripts]);
  const script = scripts[index] ?? fallback;
  return <svg className="tea-lettering" viewBox="0 0 180 110" aria-hidden="true"
    data-font-count={scripts.length} data-font={script.family}>
    <text x={script.x} y={script.y} fontSize={script.size} style={{ fontFamily: `"${script.alias}", cursive` }}>tea</text>
  </svg>;
}
