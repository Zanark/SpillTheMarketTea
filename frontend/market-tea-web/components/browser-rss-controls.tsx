"use client";

import { useState } from "react";
import { RSS_SOURCES } from "../lib/rss-sources";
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
      <p>Browser-only personal RSS reading, not prepared AI stories or a real-time wire. Direct requests can fail because publishers do not allow browser cross-origin access. No proxy or server mirror is used.</p>
      <p>Automatic access to these eleven feeds from GitHub Pages was unsuccessful in the reviewed browser probe. XML import is a manual alternative, not evidence that automatic access works.</p>
      <p>For personal, noncommercial newsreader use only. Open a reviewed feed and save its XML yourself, then select that same feed below. Files stay in this browser; publisher identity cannot be authenticated from an imported file. Only matching publisher article hosts, recent dates and explicit Indian-market references are admitted.</p>
      <ul className="browser-rss-receipts">{RSS_SOURCES.map(item => {
        const receipt = feed?.feeds?.find(value => value.url === item.url);
        return <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.name}</a>
          {" · "}{receipt?.status === "unavailable" ? "Direct request unavailable" : receipt?.status === "stored" ? "Personal tab copy, not fetched this visit" :
            receipt?.status === "ok" ? receipt.input === "xml-import" ? "User XML imported" : "Direct browser fetch succeeded" : loading ? "Request pending" : "Not checked"}
          {receipt?.observedAt && <> · observed {formatTime(receipt.observedAt)}</>}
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
      <p>At most 200 stories are displayed. Source XML is retained only in this tab&apos;s session storage, up to 2 MB, for navigation/reload; copies keep their original observation times and are revalidated. Failed direct requests stay unavailable even when an explicitly labelled personal copy exists. Nothing is bundled for public redistribution.</p>
    </div>
  </details>;
}
