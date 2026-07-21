import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import {
  Heart, X, MapPin, Phone, MessageCircle, Star, ShieldCheck,
  Clock, Sparkles, RefreshCw, ArrowUp, ArrowDown, Lock,
} from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { DEALS, formatINR, type Deal } from "@/lib/deals";

type Action = "like" | "skip" | "up" | "down";

const COMMIT_THRESHOLD = 120;   // px offset that commits a swipe action
const MIN_INTENT = 40;          // px offset that registers as an intentional swipe
const VELOCITY_COMMIT = 500;    // px/s velocity that commits regardless of offset
const STORAGE_KEY = "rd_swipe_prefs_v1";
const HINT_KEY = "rd:swipe-hint-seen";
const UNLOCK_KEY = "rd:swipe-unlocked";

function loadPrefs(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}
function savePrefs(p: Record<string, number>) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}
function haptic(ms = 15) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(ms);
}

function rankDeals(prefs: Record<string, number>): Deal[] {
  const scored = DEALS.map((d) => {
    const score = (prefs[d.category] ?? 0) + Math.random() * 0.5;
    return { d, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.d);
}

export function SwipeDeals() {
  const [prefs, setPrefs] = useState<Record<string, number>>({});
  const [queue, setQueue] = useState<Deal[]>(() => DEALS);
  const [index, setIndex] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const p = loadPrefs();
    setPrefs(p);
    setQueue(rankDeals(p));
    try {
      if (typeof window !== "undefined" && !localStorage.getItem(HINT_KEY)) {
        setShowHint(true);
      }
    } catch { /* ignore */ }
    try {
      if (typeof window !== "undefined" && localStorage.getItem(UNLOCK_KEY)) {
        setUnlocked(true);
      }
    } catch { /* ignore */ }
  }, []);

  const unlock = useCallback(() => {
    setUnlocked(true);
    try { localStorage.setItem(UNLOCK_KEY, "1"); } catch { /* ignore */ }
    haptic(20);
  }, []);

  const dismissHint = useCallback(() => {
    setShowHint(false);
    try { localStorage.setItem(HINT_KEY, "1"); } catch { /* ignore */ }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1400);
  }, []);

  const bumpPref = useCallback((category: string, delta: number) => {
    setPrefs((prev) => {
      const next = { ...prev, [category]: (prev[category] ?? 0) + delta };
      savePrefs(next);
      return next;
    });
  }, []);

  const advance = useCallback(() => setIndex((i) => i + 1), []);

  const handleAction = useCallback((deal: Deal, action: Action) => {
    if (showHint) dismissHint();
    haptic(action === "like" ? 25 : 12);
    if (action === "like") {
      bumpPref(deal.category, 1);
      showToast("Saved to wishlist ❤️");
      advance();
    } else if (action === "skip") {
      bumpPref(deal.category, -0.4);
      advance();
    } else if (action === "up") {
      navigate({ to: "/deals/$slug", params: { slug: deal.slug } });
    } else if (action === "down") {
      navigate({ to: "/shops/$slug", params: { slug: deal.slug } });
    }
  }, [bumpPref, advance, showToast, navigate, showHint, dismissHint]);

  const reset = useCallback(() => {
    setQueue(rankDeals(prefs));
    setIndex(0);
  }, [prefs]);

  const visible = useMemo(() => queue.slice(index, index + 3), [queue, index]);
  const current = visible[0];
  const finished = index >= queue.length;

  return (
    <section className="px-4 md:px-6">
      <header className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Swipe to discover
          </p>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            <span aria-hidden>🔥</span> Discover Today's Deals
          </h2>
        </div>
        <button
          type="button"
          onClick={reset}
          className="shrink-0 rounded-full border border-border/60 bg-background/60 px-3 py-1.5 text-xs font-semibold text-foreground/80 backdrop-blur transition hover:bg-background"
        >
          <RefreshCw className="mr-1 inline size-3" aria-hidden /> Reshuffle
        </button>
      </header>

      <div className="mx-auto flex max-w-md flex-col items-center">
        <div className="relative h-[560px] w-full select-none sm:h-[600px]">
          {finished || !current ? (
            <EmptyState onReset={reset} />
          ) : (
            <>
              {visible
                .map((deal, i) => ({ deal, i }))
                .reverse()
                .map(({ deal, i }) =>
                  i === 0 ? (
                    <SwipeCard
                      key={deal.slug + index}
                      deal={deal}
                      onAction={(a) => handleAction(deal, a)}
                      unlocked={unlocked}
                      onUnlock={unlock}
                    />
                  ) : (
                    <BackgroundCard key={deal.slug + index + i} deal={deal} depth={i} />
                  ),
                )}
            </>
          )}

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="pointer-events-none absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-foreground/90 px-4 py-1.5 text-xs font-semibold text-background shadow-lg"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!finished && current && (
          <ActionBar deal={current} onAction={(a) => handleAction(current, a)} />
        )}

        <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
          <ArrowUp className="size-3" aria-hidden /> Details
          <span className="mx-1">·</span>
          <ArrowDown className="size-3" aria-hidden /> Business
          <span className="mx-1">·</span>
          Swipe left/right to skip/save
        </p>

        <AnimatePresence>
          {showHint && !finished && current && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="mt-3 rounded-full bg-foreground/90 px-4 py-1.5 text-[11px] font-semibold text-background shadow-lg"
              role="status"
            >
              Swipe left to skip · Swipe right to add wishlist
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function SwipeCard({ deal, onAction, unlocked, onUnlock }: {
  deal: Deal;
  onAction: (a: Action) => void;
  unlocked: boolean;
  onUnlock: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-18, 0, 18]);
  const likeOpacity = useTransform(x, [40, 140], [0, 1]);
  const skipOpacity = useTransform(x, [-140, -40], [1, 0]);
  const upOpacity = useTransform(y, [-140, -40], [1, 0]);
  const downOpacity = useTransform(y, [40, 140], [0, 1]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (!unlocked) return;
    const { offset, velocity } = info;
    const absX = Math.abs(offset.x);
    const absY = Math.abs(offset.y);
    // Ignore micro-drags — snap back cleanly.
    if (absX < MIN_INTENT && absY < MIN_INTENT) return;
    if (absX > absY) {
      if (offset.x > COMMIT_THRESHOLD || velocity.x > VELOCITY_COMMIT) return onAction("like");
      if (offset.x < -COMMIT_THRESHOLD || velocity.x < -VELOCITY_COMMIT) return onAction("skip");
    } else {
      if (offset.y < -COMMIT_THRESHOLD || velocity.y < -VELOCITY_COMMIT) return onAction("up");
      if (offset.y > COMMIT_THRESHOLD || velocity.y > VELOCITY_COMMIT) return onAction("down");
    }
  };

  return (
    <motion.article
      className="absolute inset-0"
      style={{ x, y, rotate }}
      drag={unlocked}
      dragDirectionLock
      dragElastic={0.6}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragTransition={{ bounceStiffness: 300, bounceDamping: 30 }}
      onDragEnd={onDragEnd}
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{ scale: pressed ? 0.97 : 1, opacity: 1 }}
      exit={{ x: 400, opacity: 0, transition: { duration: 0.25 } }}
      transition={{ type: "spring", stiffness: 400, damping: 30, mass: 0.4 }}
      onPointerDown={() => { if (unlocked) { setPressed(true); haptic(8); } }}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
    >
      <CardBody deal={deal}>
        {!unlocked && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[28px] bg-black/55 backdrop-blur-[3px]">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onUnlock(); }}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-3 text-sm font-black uppercase tracking-widest text-white shadow-2xl shadow-rose-500/40 ring-2 ring-white/30 transition hover:scale-105 active:scale-95"
            >
              <Lock className="size-4" aria-hidden /> Unlock Deal
            </button>
          </div>
        )}
        {/* Featherlight press feedback — soft sheen + subtle inner ring */}
        <motion.div
          initial={false}
          animate={{ opacity: pressed ? 1 : 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 rounded-[28px] bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-transparent ring-1 ring-inset ring-white/20"
        />
        <motion.div
          style={{ opacity: likeOpacity }}
          className="absolute left-5 top-5 rotate-[-14deg] rounded-2xl border-2 border-emerald-400 bg-emerald-400/20 px-3 py-1 text-sm font-black uppercase tracking-widest text-emerald-300 backdrop-blur"
        >
          Interested
        </motion.div>
        <motion.div
          style={{ opacity: skipOpacity }}
          className="absolute right-5 top-5 rotate-[14deg] rounded-2xl border-2 border-rose-400 bg-rose-400/20 px-3 py-1 text-sm font-black uppercase tracking-widest text-rose-200 backdrop-blur"
        >
          Skip
        </motion.div>
        <motion.div
          style={{ opacity: upOpacity }}
          className="absolute inset-x-0 top-5 mx-auto w-fit rounded-full border-2 border-sky-300 bg-sky-400/20 px-3 py-1 text-xs font-black uppercase tracking-widest text-sky-100 backdrop-blur"
        >
          View details
        </motion.div>
        <motion.div
          style={{ opacity: downOpacity }}
          className="absolute inset-x-0 bottom-24 mx-auto w-fit rounded-full border-2 border-amber-300 bg-amber-400/20 px-3 py-1 text-xs font-black uppercase tracking-widest text-amber-100 backdrop-blur"
        >
          Open business
        </motion.div>
      </CardBody>
    </motion.article>
  );
}

function BackgroundCard({ deal, depth }: { deal: Deal; depth: number }) {
  const scale = 1 - depth * 0.04;
  const yOff = depth * 10;
  return (
    <motion.div
      className="absolute inset-0 pointer-events-none"
      initial={false}
      animate={{ scale, y: yOff, opacity: 1 - depth * 0.15 }}
      transition={{ type: "spring", stiffness: 200, damping: 22 }}
      style={{ zIndex: -depth }}
    >
      <CardBody deal={deal} muted />
    </motion.div>
  );
}

function CardBody({
  deal, muted, children,
}: { deal: Deal; muted?: boolean; children?: React.ReactNode }) {
  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-black/60 via-black/30 to-black/60 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.55)]"
    >
      <img
        src={deal.image}
        alt={deal.merchant}
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/40" />

      {/* Top row */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-2.5 py-1.5 backdrop-blur">
          <div className="flex size-8 items-center justify-center rounded-xl bg-white text-[11px] font-black text-black">
            {deal.merchant.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="max-w-[130px] truncate text-xs font-bold text-white">{deal.merchant}</p>
            <p className="text-[10px] uppercase tracking-widest text-white/70">{deal.category}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-3 py-1 text-xs font-black text-white shadow-lg">
            {deal.offerPct}% OFF
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
            <ShieldCheck className="size-3" aria-hidden /> Verified
          </div>
        </div>
      </div>

      {/* Bottom info */}
      <div className="absolute inset-x-0 bottom-0 p-5">
        <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
          <h3 className="line-clamp-2 text-lg font-black leading-tight text-white">
            {deal.headline}
          </h3>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{formatINR(deal.priceNow)}</span>
            <span className="text-sm text-white/60 line-through">{formatINR(deal.priceWas)}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/80">
            <span className="flex items-center gap-1">
              <Star className="size-3 fill-amber-300 text-amber-300" aria-hidden />
              <b className="text-white">{deal.rating.toFixed(1)}</b> ({deal.reviewCount})
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="size-3" aria-hidden /> {deal.distanceKm} km · {deal.neighborhood}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-3" aria-hidden /> Valid till Sun
            </span>
          </div>
        </div>
      </div>

      {!muted && children}
    </div>
  );
}

function ActionBar({ deal, onAction }: { deal: Deal; onAction: (a: Action) => void }) {
  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <RoundBtn label="Skip" tone="skip" onClick={() => onAction("skip")}>
        <X className="size-5" />
      </RoundBtn>
      <Link
        to="/shops/$slug"
        params={{ slug: deal.slug }}
        aria-label="Directions"
        className="flex size-11 items-center justify-center rounded-full border border-border/60 bg-background/70 text-foreground shadow-sm backdrop-blur transition hover:scale-105"
      >
        <MapPin className="size-5" />
      </Link>
      <RoundBtn label="Like" tone="like" size="lg" onClick={() => onAction("like")}>
        <Heart className="size-6" />
      </RoundBtn>
      <a
        href={`tel:+919999999999`}
        aria-label="Call"
        className="flex size-11 items-center justify-center rounded-full border border-border/60 bg-background/70 text-foreground shadow-sm backdrop-blur transition hover:scale-105"
      >
        <Phone className="size-5" />
      </a>
      <a
        href={`https://wa.me/919999999999?text=${encodeURIComponent(`Hi, interested in "${deal.headline}"`)}`}
        target="_blank"
        rel="noreferrer"
        aria-label="WhatsApp"
        className="flex size-11 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-500 shadow-sm backdrop-blur transition hover:scale-105"
      >
        <MessageCircle className="size-5" />
      </a>
    </div>
  );
}

function RoundBtn({
  children, onClick, label, tone, size = "md",
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  tone: "like" | "skip";
  size?: "md" | "lg";
}) {
  const dim = size === "lg" ? "size-14" : "size-11";
  const cls = tone === "like"
    ? "border-rose-500/40 bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-lg shadow-rose-500/30"
    : "border-border/60 bg-background/70 text-foreground shadow-sm backdrop-blur";
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex ${dim} items-center justify-center rounded-full border transition hover:scale-105 active:scale-95 ${cls}`}
    >
      {children}
    </button>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 rounded-[28px] border border-dashed border-border/60 bg-muted/30 p-8 text-center">
      <Sparkles className="size-8 text-accent" aria-hidden />
      <div>
        <h3 className="text-lg font-bold text-foreground">No more deals nearby</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          You've seen today's picks. Reshuffle or explore all deals.
        </p>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onReset}
          className="rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background"
        >
          <RefreshCw className="mr-1 inline size-3" aria-hidden /> Refresh
        </button>
        <Link
          to="/deals"
          className="rounded-full border border-border/60 bg-background px-4 py-2 text-xs font-bold text-foreground"
        >
          Load more
        </Link>
      </div>
    </div>
  );
}