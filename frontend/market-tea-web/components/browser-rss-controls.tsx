"use client";

import { useState } from "react";
import { RSS_RELAY_SITE, RSS_SOURCES } from "../lib/rss-sources";
import { formatTime } from "../lib/news";
import { useTea } from "./tea-provider";

export function BrowserRssControls() {
  const { browserOnly, feed, loading, importXml, importError, importNotice, market } = useTea();
  const [source, setSource] = useState(RSS_SOURCES[0].url);
  const [busy, setBusy] = useState(false);
  if (!browserOnly) return null;
  return <details className="browser-rss-controls">
    <summary>Browser RSS sources &amp; XML import</summary>
    <div className="browser-rss-panel">
      <p>Publisher RSS with separately labelled reviewed write-ups where available, not a real-time wire. The browser tries each publisher directly; when cross-origin access fails, it requests a cached conversion from <a href={RSS_RELAY_SITE} target="_blank" rel="noreferrer">rss2json</a>. This external service sees your IP address and the public feed URL, not your saves or credentials. No account or API key is used.</p>
      <p>The free converter returns at most 10 entries per feed; its cached copy may be hours old. Fresh downloads do not make those stories live news. Recent conversions are reused in this tab for five minutes. Service limits or failures remain explicit; XML import is still available. <a href={`${RSS_RELAY_SITE}/terms`} target="_blank" rel="noreferrer">Service terms</a>{" · "}<a href={`${RSS_RELAY_SITE}/privacy-policy`} target="_blank" rel="noreferrer">Privacy</a></p>
      <p>For personal, noncommercial newsreader use only. Open a reviewed feed and save its XML yourself, then select that same feed below. Files stay in this browser; publisher identity cannot be authenticated from an imported file. Only matching publisher article hosts, recent dates and explicit Indian-market references are admitted.</p>
      <ul className="browser-rss-receipts">{RSS_SOURCES.map(item => {
        const receipt = feed?.feeds?.find(value => value.url === item.url);
        return <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.name}</a>
          {" · "}{receipt?.status === "unavailable" ? "Automatic request unavailable" : receipt?.status === "stored" ? `Personal tab copy; not fetched again${receipt.input === "rss2json" ? " · via rss2json" : ""}` :
            receipt?.status === "ok" ? receipt.input === "xml-import" ? "User XML imported" : receipt.input === "rss2json" ? "RSS via rss2json (cached conversion)" : "Direct browser fetch succeeded" : loading ? "Request pending" : "Not checked"}
          {receipt?.observedAt && <> · observed {formatTime(receipt.observedAt)}</>}
          {receipt?.directError && <p className="reading-disclosure">Direct access: {receipt.directError} A converted copy was obtained instead.</p>}
          {receipt?.error && <p className="source-error-detail">{receipt.error}</p>}
          {" · "}<a href={item.terms} target="_blank" rel="noreferrer">{item.publisher} RSS terms</a></li>;
      })}</ul>
      <label className="browser-rss-feed">Reviewed feed for XML import
        <select value={source} onChange={event => setSource(event.target.value)}>{RSS_SOURCES.map(item =>
          <option value={item.url} key={item.url}>{item.name}</option>)}</select>
      </label>
      <label className="browser-rss-file">Import RSS XML file (maximum 1 MB)
        <input type="file" accept=".xml,.rss,application/rss+xml,application/xml,text/xml" disabled={loading || busy || market !== "IN"}
          onChange={async event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setBusy(true);
            try { await importXml(file, source); } finally { setBusy(false); }
          }} />
      </label>
      {importError && <p className="source-error-detail" role="alert">{importError}</p>}
      {importNotice && <p className="browser-rss-import-notice" role="status">{importNotice}</p>}
      <p>At most 200 stories are displayed. Source XML is retained only in this tab&apos;s session storage, up to 2 MB, for navigation/reload; copies keep their original observation times and are revalidated. A converted or imported copy is never labelled a successful direct publisher fetch. No publisher content is bundled in this website.</p>
    </div>
  </details>;
}
