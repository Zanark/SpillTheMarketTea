import type { Metadata } from "next";
import { TeaProvider } from "../components/tea-provider";
import { Shell } from "../components/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "The Market Tea — Finance, minus the jargon", template: "%s | The Market Tea" },
  description: "Indian business, economy and markets. Actual source headlines, transparent freshness, and clear educational context. No fake prices. No investment advice.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-theme="dark"><body><TeaProvider><Shell>{children}</Shell></TeaProvider></body></html>;
}
