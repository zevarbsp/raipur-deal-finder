import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

const GA_ID = "G-9H7HWXKDEG";
const CONSENT_KEY = "raipur-deal.analytics-consent.v1";
const CHANGE_EVENT = "raipur-deal.analytics-consent-changed";
const DISABLE_KEY = "ga-disable-G-9H7HWXKDEG";
const ORIGIN = "https://raipurdeal.com";

type Consent = "allow" | "deny" | null;
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [DISABLE_KEY]?: boolean;
  __raipurAnalyticsConfigured?: boolean;
  __raipurAnalyticsLastPath?: string;
  __raipurAnalyticsLastRoute?: string;
};

function isProduction() {
  return ["raipurdeal.com", "www.raipurdeal.com"].includes(window.location.hostname);
}

const PUBLIC_SECTIONS = new Set([
  "shops", "marketplace", "services", "property", "rentals", "buy-sell",
  "jobs", "events", "deals", "restaurants", "resorts", "places",
  "directory", "phone-directory", "blog", "about", "contact", "privacy",
  "terms", "search", "trip-planner",
]);

/** Exclude private/auth paths, query/hash and free-text slugs from analytics. */
export function analyticsPath(pathname: string): string | null {
  if (pathname === "/") return "/";
  const parts = pathname.split("/").filter(Boolean);
  if (!parts.length || !PUBLIC_SECTIONS.has(parts[0])) return null;
  return parts.length === 1 ? "/" + parts[0] : "/" + parts[0] + "/detail";
}

function readChoice(): Consent {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "allow" || value === "deny" ? value : null;
  } catch { return null; }
}
function updateChoice(choice: Consent) {
  try {
    if (choice) window.localStorage.setItem(CONSENT_KEY, choice);
    else window.localStorage.removeItem(CONSENT_KEY);
  } catch { /* The choice still applies for this page session. */ }
  if (choice !== "allow") {
    const w = window as AnalyticsWindow;
    w[DISABLE_KEY] = true;
    w.__raipurAnalyticsLastPath = undefined;
    w.__raipurAnalyticsLastRoute = undefined;
  }
  window.dispatchEvent(new CustomEvent<Consent>(CHANGE_EVENT, { detail: choice }));
}

export function AnalyticsPreferences() {
  return <button type="button" className="mt-3 font-semibold text-foreground underline"
    onClick={() => updateChoice(null)}>Change optional analytics preferences</button>;
}

export function WebsiteAnalytics() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<Consent>(null);
  const path = analyticsPath(pathname);
  useEffect(() => {
    if (!isProduction()) return;
    setChoice(readChoice());
    setReady(true);
    function onChoice(e: Event) { setChoice((e as CustomEvent<Consent>).detail); }
    window.addEventListener(CHANGE_EVENT, onChoice);
    return () => window.removeEventListener(CHANGE_EVENT, onChoice);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const w = window as AnalyticsWindow;
    if (choice !== "allow" || !path) {
      w[DISABLE_KEY] = true;
      w.__raipurAnalyticsLastPath = undefined;
    w.__raipurAnalyticsLastRoute = undefined;
      return;
    }
    w[DISABLE_KEY] = false;
    const pageLocation = ORIGIN + path;
    // Use only a public referrer origin. Never pass queries, IDs or form data.
    let referrer = "";
    try {
      if (document.referrer) referrer = new URL(document.referrer).origin;
      if (w.__raipurAnalyticsLastPath) referrer = ORIGIN + w.__raipurAnalyticsLastPath;
    } catch { /* ignore invalid referrer */ }
    if (!w.__raipurAnalyticsConfigured) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = w.gtag || function () { w.dataLayer!.push(arguments); };
      w.gtag("js", new Date());
      w.gtag("config", GA_ID, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: pageLocation,
        page_referrer: referrer,
        page_title: path,
        cookie_flags: "SameSite=Lax;Secure",
      });
      const script = document.createElement("script");
      script.id = "raipur-ga4";
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
      script.referrerPolicy = "strict-origin";
      document.head.appendChild(script);
      w.__raipurAnalyticsConfigured = true;
    }
    if (w.__raipurAnalyticsLastRoute !== pathname) {
      // Explicit page views for TanStack client-side navigation; enhanced
      // measurement is disabled in this stream to avoid collecting contacts.
      w.gtag?.("set", {
        page_location: pageLocation, page_referrer: referrer, page_title: path,
      });
      w.gtag?.("event", "page_view", {
        send_to: GA_ID, page_location: pageLocation, page_referrer: referrer, page_title: path,
      });
      w.__raipurAnalyticsLastPath = path;
      w.__raipurAnalyticsLastRoute = pathname;
    }
  }, [choice, path, pathname, ready]);
  if (!ready || choice !== null || !path) return null;
  return (
    <aside aria-label="Optional analytics" className="fixed bottom-24 left-3 z-40 max-w-[min(24rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-4 text-sm text-foreground shadow-lg">
      <p className="font-semibold">Help us improve Raipur Deal</p>
      <p className="mt-1 text-xs text-muted-foreground">Allow optional analytics to measure visits. No contact details, search terms or order information are sent. <a href="/privacy" className="underline">Privacy</a></p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="rounded-xl border border-border px-3 py-2 text-xs font-semibold" onClick={() => updateChoice("deny")}>No thanks</button>
        <button type="button" className="rounded-xl bg-foreground px-3 py-2 text-xs font-semibold text-background" onClick={() => updateChoice("allow")}>Allow analytics</button>
      </div>
    </aside>
  );
}
