"use client";

/* eslint-disable @next/next/no-img-element -- Publisher-hosted RSS images must not be copied through an image optimization proxy. */
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import type { Story } from "../lib/news";

export function StoryBackdrop({ story, children }: { story?: Story; children: (credit: ReactNode) => ReactNode }) {
  const creditId = useId();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ url: string; ratio: number } | null>(null);
  const image = story?.image;
  const sceneStyle: CSSProperties & { "--story-photo-ratio": number } = {
    "--story-photo-ratio": dimensions?.url === image?.url && dimensions ? dimensions.ratio : 9 / 16,
  };
  const unavailable = !image || failedUrl === image.url;
  const credit = story && (image || story.imageError) ? <div className="story-image-credit" id={creditId}>
    {unavailable && <span className="story-image-unavailable" role="status">{image ? "Publisher image unavailable." : story.imageError} View the original report.</span>}
    {image?.caption && <span className="story-image-caption">{image.caption}</span>}
    {image && <span>{image.credit ? `${image.credit} · ` : ""}Via {story.publisher} RSS</span>}
    <a className="story-image-link" href={story.url} target="_blank" rel="noreferrer"
      aria-label="View image in the original report">View original image and report</a>
  </div> : null;
  return <div className="story-scene" style={sceneStyle} data-image={image && !unavailable ? "ready" : credit ? "unavailable" : "none"}>
    {story && image && !unavailable && <figure className="story-image story-backdrop">
      <a className="story-image-original" href={story.url} target="_blank" rel="noreferrer" draggable={false}
        aria-label={`Open original report: ${story.title}`}>
        <img src={image.url} alt={image.caption || `Publisher-supplied image for: ${story.title}`} aria-describedby={creditId}
            width={640} height={360} loading="lazy" decoding="async" referrerPolicy="no-referrer"
            draggable={false} onLoad={event => setDimensions({ url: image.url,
              ratio: event.currentTarget.naturalHeight / event.currentTarget.naturalWidth })}
            onError={() => setFailedUrl(image.url)} />
      </a>
    </figure>}
    {children(credit)}
  </div>;
}
