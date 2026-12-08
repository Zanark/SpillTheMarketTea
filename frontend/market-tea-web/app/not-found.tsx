import Link from "next/link";
export default function NotFound() {
  return <main id="main-content" className="reader-main prose-page"><p className="eyebrow">404 · THIS CUP IS EMPTY</p><h1>Wrong table.<br /><span className="serif-accent">Right reading desk.</span></h1><p>This page does not exist. No story was substituted.</p><Link href="/" className="primary-link">Return to The Brief</Link></main>;
}
