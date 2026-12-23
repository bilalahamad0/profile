import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { MotionConfig } from "framer-motion";
import { Footer } from "@/components/layout/footer";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { NavbarV2 } from "@/components/v2/NavbarV2";
import { EntryGate } from "@/components/v3/EntryGate";

// The type system is three families, all self-hosted by next/font (no request
// to Google at runtime, so the `font-src 'self'` CSP holds). They are only
// DECLARED here as CSS variables on <html>; globals.css maps them onto
// --font-sans / --font-display / --font-mono in `@theme`. That mapping is the
// part that was missing until 2026-12: Inter was loaded and preloaded, but
// Tailwind v4 never read tailwind.config.js, so nothing applied it and every
// visitor saw their OS font instead.
//
// Preloaded on every page: Inter 47 KB + Newsreader 59 KB + 66 KB = 172 KB.

/** Body, UI and card titles. Weight axis only: Inter's optical-size axis costs
 *  another 24 KB and is not visible at the sizes Inter is set here (≤ 24px). */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",          // Prevent FOIT
});

/**
 * Display, H1 and H2. Italic carries the one accented phrase per heading.
 *
 * Local files, not `next/font/google`, for one reason: payload. These headings
 * need the OPTICAL-SIZE axis (`opsz` — the browser draws finer, tighter
 * letterforms at 72px than at 30px from the same file; `font-optical-sizing:
 * auto` is the default) but only ever ONE weight. next/font/google can only
 * hand out `opsz` together with the full weight axis: 129 KB + 143 KB. The same
 * two styles with `opsz` and weight fixed at 500 are 59 KB + 66 KB.
 *
 * Source: Google Fonts `Newsreader:ital,opsz,wght@0,6..72,500;1,6..72,500`,
 * latin subset. SIL Open Font License — see ./fonts/OFL-Newsreader.txt.
 * Never set a weight other than 500 in this family: there is no other weight
 * in the files, so the browser would fake one.
 */
const newsreader = localFont({
  src: [
    { path: "./fonts/newsreader-latin-500-opsz-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/newsreader-latin-500-opsz-italic.woff2", weight: "500", style: "italic" },
  ],
  variable: "--font-newsreader",
  display: "swap",
  // Size the fallback against a serif, so the swap barely moves the headline.
  adjustFontFallback: "Times New Roman",
});

/** Labels, eyebrows and code. Never the first thing painted, so not preloaded. */
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  // Browser chrome follows the theme on mobile.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://bilalahamad.com"),
  title: {
    default: "Bilal Ahamad — Systems Validation Architect",
    template: "%s | Bilal Ahamad",
  },
  description:
    "Portfolio of Bilal Ahamad — 18+ years engineering quality at Amazon, Google, Rivian, Cruise & Samsara. IoT automation, test architecture & AI-native dev.",
  keywords: [
    "Systems Validation Architect", "Embedded Firmware Validation", "Technical QA Lead",
    "IoT Engineer", "Test Automation", "Amazon", "Google", "Rivian", "Cruise",
    "Samsara", "QA Manager", "Software Engineer", "AI", "Bilal Ahamad", "portfolio",
  ],
  authors: [{ name: "Bilal Ahamad", url: "https://bilalahamad.com" }],
  creator: "Bilal Ahamad",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://bilalahamad.com",
    siteName: "Bilal Ahamad Portfolio",
    title: "Bilal Ahamad — Systems Validation Architect",
    description:
      "18+ years engineering quality for Amazon, Google, Rivian, Cruise & Samsara. Specializing in IoT automation, test architecture, and AI-native development.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Bilal Ahamad — Systems Validation Architect",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bilal Ahamad — Systems Validation Architect",
    description:
      "18+ years engineering quality for Amazon, Google, Rivian, Cruise & Samsara.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  verification: {
    google: "36aoiHz6Nnk5XvQlVxjaN3ObsM4AdVl_RKGzVQMVx7I",
  },
  icons: {
    icon: [{ url: "/icon.png", sizes: "512x512", type: "image/png" }],
    shortcut: "/favicon.ico",
    apple: { url: "/apple-icon.png", sizes: "180x180" },
  },
};

/**
 * Runs before the body paints (first child of <body>). For a human who hasn't
 * entered yet, it instantly drops an opaque #09090b cover (via the
 * `html.ba-prelaunch` rule in globals.css) so the home page never flashes before
 * the entry splash mounts. Skipped for bots and returning visitors, automated
 * browsers (navigator.webdriver) and prefers-reduced-motion, so crawlers
 * still get the full page and repeat visitors see no cover. Mirrors EntryGate's
 * skip decision.
 */
const ENTRY_PRELAUNCH = `(function(){try{
if(navigator.webdriver)return;
if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var ua=navigator.userAgent||"";
if(/bot|crawl|spider|slurp|googlebot|google-inspectiontool|googleother|bingbot|duckduckbot|baiduspider|yandex|headless|lighthouse|facebookexternalhit|embedly|preview|whatsapp|telegram|slackbot|discordbot/i.test(ua))return;
var r=null;try{r=localStorage.getItem("ba_entered")}catch(e){}
if(r){var t=Number(r);if(isFinite(t)&&Date.now()-t<2592000000)return;}
document.documentElement.classList.add("ba-prelaunch");
}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Font variables live on <html>, not <body>: the `@theme` tokens that
  // reference them resolve at :root. next-themes only adds and removes its own
  // theme class there, so these survive a theme switch.
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(inter.variable, newsreader.variable, jetbrainsMono.variable)}
    >
      <body className="font-sans bg-surface text-ink antialiased">
        {/* Pre-paint cover to prevent the home page flashing before the splash. */}
        <script dangerouslySetInnerHTML={{ __html: ENTRY_PRELAUNCH }} />

        {/* Skip to main content — WCAG 2.4.1 */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <GoogleAnalytics />
        <Analytics />
        <SpeedInsights />

        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {/* Honour prefers-reduced-motion across EVERY framer-motion animation.
              The `@media (prefers-reduced-motion: reduce)` block in globals.css
              only zeroes CSS animations; framer-motion drives its values from
              JavaScript, so it sailed straight past that rule (verified on
              production: all six floating hero marks kept animating). Setting it
              here, once, covers the hero, ResumeReel, FeaturedProjects and every
              future motion component. MotionConfig ships its own "use client"
              boundary, so the layout stays a Server Component. */}
          <MotionConfig reducedMotion="user">
            {/* Scroll-to-top on every route change */}
            <ScrollToTop />
            <NavbarV2 />
            <main
              id="main-content"
              aria-label="Portfolio content"
              className="min-h-screen relative flex flex-col"
            >
              {children}
              <Footer />
            </main>
            {/* Client-only entry splash + anti-automation handshake. Renders nothing
                on the server, so the static HTML crawlers read is the full page. */}
            <EntryGate />
          </MotionConfig>
        </ThemeProvider>
      </body>
    </html>
  );
}
