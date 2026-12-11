"use client";

import { Share2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { storyTime, type Story } from "../lib/news";

export function ShareStory({ story }: { story: Story }) {
  const id = useId();
  const [notice, setNotice] = useState("");
  const [fallback, setFallback] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (fallback) dialog.current?.showModal(); }, [fallback]);
  const text = `The Market Tea ☕\n\n${story.title}\n${story.publisher ?? story.domain} · ${storyTime(story)}`;
  const share = async () => {
    setNotice(""); setFallback(false);
    try {
      if (navigator.share) await navigator.share({ title: story.title, text, url: story.url });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${text}\n\n${story.url}`);
        setNotice("Share message copied.");
      } else {
        setNotice("Automatic sharing is unavailable. Select and copy the message below.");
        setFallback(true);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice("Sharing could not complete. Select and copy the message below.");
      setFallback(true);
    }
  };
  return <div className="share-story">
    <button className="reader-icon-button" aria-label="Share story" title="Share story" onClick={share}>
      <Share2 size={18} />
    </button>
    <p className="sr-only" role="status">{notice}</p>
    <dialog ref={dialog} className="share-message" aria-labelledby={id} onClose={() => setFallback(false)}>
      <p id={id}>{notice}</p>
      <textarea aria-label="Share message" readOnly value={`${text}\n\n${story.url}`} onFocus={event => event.currentTarget.select()} />
      <button onClick={() => dialog.current?.close()}><X size={16} /> Close sharing</button>
    </dialog>
  </div>;
}
