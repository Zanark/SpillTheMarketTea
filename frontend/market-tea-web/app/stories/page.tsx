import { StoryReader } from "../../components/story-reader";
import { Suspense } from "react";
export default function StoryPage() { return <Suspense fallback={<main id="main-content" className="reader-main">Checking the current source response...</main>}><StoryReader /></Suspense>; }
