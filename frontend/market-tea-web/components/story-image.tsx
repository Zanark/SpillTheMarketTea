"use client";

/* eslint-disable @next/next/no-img-element -- Publisher-hosted RSS images must not be copied through an image optimization proxy. */
import { useState } from "react";
import type { Story } from "../lib/news";

export function StoryImage({ story }: { story: Story }) {
  const [failed, setFailed] = useState(false);
  if (!story.image && !story.imageError) return null;
  const unavailable = failed || !story.image;
  return <figure className={`story-image${story.image ? "" : " story-image-withheld"}`}>
    {story.image && <a className="story-image-link" href={story.url} target="_blank" rel="noreferrer"
      aria-label="View image in the original report">
      <span className="story-image-frame">
        {unavailable ? <span className="story-image-unavailable" role="status">Publisher image unavailable.<br />View the original report.</span>
          : <img src={story.image.url} alt={story.image.caption || `Publisher-supplied image for: ${story.title}`}
            width={640} height={360} loading="lazy" decoding="async" referrerPolicy="no-referrer"
            draggable={false} onError={() => setFailed(true)} />}
      </span>
    </a>}
    <figcaption>{story.image ? <>
      {story.image.caption && <span className="story-image-caption">{story.image.caption}</span>}
      <span>{story.image.credit ? `${story.image.credit} · ` : ""}Via {story.publisher} RSS</span>
    </> : <>{story.imageError} <a href={story.url} target="_blank" rel="noreferrer">Original report</a></>}</figcaption>
  </figure>;
}
