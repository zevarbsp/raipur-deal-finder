import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot,
  X,
  Send,
  Mic,
  MapPin,
  Star,
  Phone,
  MessageCircle,
  Navigation,
  ExternalLink,
  BadgeCheck,
  Minus,
  Clock,
  Ticket,
  Users,
  Baby,
  Heart,
  ParkingCircle,
} from "lucide-react";
import {
  askRaipurGuide,
  type GuideMerchant,
  type GuidePlace,
  type GuideReply,
} from "@/lib/raipur-guide.functions";
import { cn } from "@/lib/utils";

type ChatMessage =
  | { id: string; role: "assistant"; reply: GuideReply }
  | { id: string; role: "user"; text: string; time: string }
  | { id: string; role: "typing" };

const QUICK_ACTIONS: { label: string; icon: string; query: string }[] = [
  { label: "Places to Visit", icon: "🗺", query: "Best places to visit near Raipur" },
  { label: "Weekend Trip", icon: "🚗", query: "Weekend trip near Raipur" },
  { label: "Waterfalls", icon: "💧", query: "Waterfalls near Raipur" },
  { label: "Temples", icon: "🛕", query: "Famous temples near Raipur" },
  { label: "Restaurants", icon: "🍽", query: "Best Restaurants" },
  { label: "Hotels", icon: "🏨", query: "Hotels Near Me" },
  { label: "Jewellery", icon: "💍", query: "Jewellery Shops" },
  { label: "Hospitals", icon: "🏥", query: "Hospitals" },
  { label: "Jobs", icon: "💼", query: "Jobs" },
  { label: "Property", icon: "🏠", query: "Property" },
  { label: "Offers", icon: "🎉", query: "Offers" },
  { label: "Near Me", icon: "📍", query: "Near Me" },
];

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const WELCOME: ChatMessage = {
  id: "welcome",
  role: "assistant",
  reply: {
    kind: "results",
    merchants: [],
    message:
      "Hi 👋 I'm Raipur Guide — your smart local travel + business guide. Ask me about places to visit, weekend trips, waterfalls, temples, restaurants, hotels or any business in Raipur.",
  },
};

function newId() {
  return Math.random().toString(36).slice(2);
}

export function RaipurGuide() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ask = useServerFn(askRaipurGuide);

  // Pulse every 15s while closed
  useEffect(() => {
    if (open) return;
    const t = setInterval(() => {
      setPulse(true);
      setTimeout(() => setPulse(false), 1500);
    }, 15000);
    return () => clearInterval(t);
  }, [open]);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (open && !minimized) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open, minimized]);

  async function submit(q: string) {
    const text = q.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    const userMsg: ChatMessage = { id: newId(), role: "user", text, time: nowTime() };
    const typing: ChatMessage = { id: "typing", role: "typing" };
    setMessages((m) => [...m, userMsg, typing]);
    try {
      const reply = await ask({ data: { q: text } });
      setMessages((m) => [
        ...m.filter((x) => x.id !== "typing"),
        { id: newId(), role: "assistant", reply },
      ]);
    } catch {
      setMessages((m) => [
        ...m.filter((x) => x.id !== "typing"),
        {
          id: newId(),
          role: "assistant",
          reply: {
            kind: "error",
            merchants: [],
            message:
              "Sorry, I couldn't reach the assistant. Please try again in a moment.",
          },
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submit(input);
  }

  function startVoice() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-IN";
    r.interimResults = false;
    r.maxAlternatives = 1;
    setListening(true);
    r.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) submit(transcript);
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    r.start();
  }

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="fab"
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
            onClick={() => setOpen(true)}
            aria-label="Ask Raipur Guide"
            className="group fixed bottom-5 right-5 z-[100] md:bottom-6 md:right-6"
          >
            <span className="relative block">
              {pulse && (
                <span
                  className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-emerald-500/40"
                  aria-hidden
                />
              )}
              <span className="relative flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-[0_10px_30px_-8px_rgba(16,185,129,0.6)] ring-4 ring-white/70 md:size-16 dark:ring-neutral-900/70">
                <Bot className="size-7 md:size-8" strokeWidth={2.2} />
                <span className="absolute bottom-0.5 right-0.5 flex size-3.5 items-center justify-center rounded-full bg-white dark:bg-neutral-900">
                  <span className="size-2.5 animate-pulse rounded-full bg-emerald-500" />
                </span>
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className={cn(
              "fixed z-[100] flex flex-col overflow-hidden border border-black/5 bg-white/95 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/95",
              "inset-x-0 bottom-0 top-14 rounded-t-[20px]",
              minimized
                ? "md:h-[64px] md:w-[380px]"
                : "md:h-[620px] md:w-[380px]",
              "md:inset-auto md:bottom-6 md:right-6 md:top-auto md:rounded-[20px]",
            )}
            role="dialog"
            aria-label="Raipur Guide chat"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 py-3 text-white">
              <div className="flex items-center gap-3">
                <div className="relative flex size-10 items-center justify-center rounded-full bg-white/20 ring-2 ring-white/40 backdrop-blur">
                  <Bot className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight">
                    Raipur Guide
                  </p>
                  <p className="flex items-center gap-1 text-[11px] font-medium leading-tight text-white/85">
                    <span className="size-1.5 animate-pulse rounded-full bg-emerald-300" />
                    Online
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setMinimized((v) => !v)}
                  aria-label="Minimize"
                  className="grid size-8 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15"
                >
                  <Minus className="size-4" />
                </button>
                <button
                  onClick={() => {
                    setOpen(false);
                    setMinimized(false);
                  }}
                  aria-label="Close"
                  className="grid size-8 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {!minimized && (
              <>
                {/* Messages */}
                <div
                  ref={scrollRef}
                  className="flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.04)_1px,transparent_0)] [background-size:20px_20px] px-3 py-4 dark:bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.04)_1px,transparent_0)]"
                >
                  {messages.map((m) => (
                    <MessageBubble key={m.id} msg={m} />
                  ))}
                </div>

                {/* Quick actions */}
                <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-black/5 bg-white/60 px-3 py-2 dark:border-white/10 dark:bg-neutral-900/60">
                  {QUICK_ACTIONS.map((q) => (
                    <button
                      key={q.label}
                      onClick={() => submit(q.query)}
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 shadow-sm transition-all hover:bg-emerald-100 dark:border-emerald-800/40 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                    >
                      <span>{q.icon}</span>
                      <span>{q.label}</span>
                    </button>
                  ))}
                </div>

                {/* Composer */}
                <form
                  onSubmit={onSubmit}
                  className="flex items-center gap-2 border-t border-black/5 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-neutral-900"
                >
                  <button
                    type="button"
                    onClick={startVoice}
                    aria-label="Voice search"
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-emerald-100 hover:text-emerald-700 dark:hover:bg-emerald-900/40 dark:hover:text-emerald-300",
                      listening && "animate-pulse bg-emerald-100 text-emerald-700",
                    )}
                  >
                    <Mic className="size-4" />
                  </button>
                  <div className="flex flex-1 items-center rounded-full border border-black/10 bg-neutral-100 px-4 py-2 focus-within:border-emerald-500 dark:border-white/10 dark:bg-neutral-800">
                    <input
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Ask anything about Raipur..."
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                      aria-label="Ask Raipur Guide"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Send"
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-md transition-transform hover:scale-[1.05] disabled:opacity-50"
                  >
                    <Send className="size-4" />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  if (msg.role === "user") {
    return (
      <div className="flex flex-col items-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-gradient-to-br from-emerald-500 to-emerald-600 px-3.5 py-2 text-sm text-white shadow-sm">
          {msg.text}
        </div>
        <span className="mr-1 mt-1 text-[10px] text-muted-foreground">
          {msg.time}
        </span>
      </div>
    );
  }
  if (msg.role === "typing") {
    return (
      <div className="flex items-center gap-2 px-2">
        <div className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
          <Bot className="size-3.5" />
        </div>
        <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-white px-3 py-2 shadow-sm dark:bg-neutral-800">
          <span className="size-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.2s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.1s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-emerald-500" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <div className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
        <Bot className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="inline-block max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-sm text-foreground shadow-sm dark:bg-neutral-800">
          {msg.reply.message}
          <div className="mt-0.5 text-right text-[10px] text-muted-foreground">
            {nowTime()}
          </div>
        </div>
        {msg.reply.merchants.length > 0 && (
          <div className="space-y-2">
            {msg.reply.merchants.map((m) => (
              <GuideBusinessCard key={m.id} m={m} />
            ))}
          </div>
        )}
        {msg.reply.places && msg.reply.places.length > 0 && (
          <div className="space-y-2">
            {msg.reply.places.map((p) => (
              <GuidePlaceCard key={p.id} p={p} />
            ))}
          </div>
        )}
        {msg.reply.followup && msg.reply.merchants.length > 0 && (
          <p className="pl-1 text-xs italic text-muted-foreground">
            {msg.reply.followup}
          </p>
        )}
        {msg.reply.followup && msg.reply.places && msg.reply.places.length > 0 && msg.reply.merchants.length === 0 && (
          <p className="pl-1 text-xs italic text-muted-foreground">
            {msg.reply.followup}
          </p>
        )}
      </div>
    </div>
  );
}

function GuidePlaceCard({ p }: { p: GuidePlace }) {
  const cover = p.images?.[0] ?? "/placeholder.svg";
  const mapsUrl =
    p.google_maps_url ??
    (p.lat != null && p.lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
      : p.address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address)}`
        : null);
  return (
    <div className="max-w-[92%] overflow-hidden rounded-2xl rounded-tl-sm border border-black/5 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-800">
      <div className="relative h-28 w-full overflow-hidden bg-muted">
        <img
          src={cover}
          alt={p.name}
          loading="lazy"
          className="size-full object-cover"
        />
        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur">
          {p.category}
        </span>
        {p.distance_km != null && (
          <span className="absolute right-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shadow">
            {Number(p.distance_km)} km
          </span>
        )}
      </div>
      <div className="space-y-1.5 p-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="truncate text-sm font-bold text-foreground">{p.name}</h4>
          {p.rating_avg > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-foreground">
              <Star className="size-3 fill-amber-500 stroke-amber-500" />
              {Number(p.rating_avg).toFixed(1)}
            </span>
          )}
        </div>
        {p.description && (
          <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {p.description}
          </p>
        )}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
          {p.best_time_to_visit && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" /> {p.best_time_to_visit}
            </span>
          )}
          {p.entry_fee && (
            <span className="inline-flex items-center gap-1">
              <Ticket className="size-3" /> {p.entry_fee}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1 pt-0.5 text-[10px]">
          {p.family_friendly && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
              <Users className="size-2.5" /> Family
            </span>
          )}
          {p.couple_friendly && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-pink-50 px-1.5 py-0.5 text-pink-700 dark:bg-pink-900/30 dark:text-pink-200">
              <Heart className="size-2.5" /> Couple
            </span>
          )}
          {p.kids_friendly && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
              <Baby className="size-2.5" /> Kids
            </span>
          )}
          {p.parking_available && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200">
              <ParkingCircle className="size-2.5" /> Parking
            </span>
          )}
        </div>
        {(p.nearby_hotels.length > 0 || p.nearby_restaurants.length > 0) && (
          <div className="mt-1 space-y-0.5 border-t border-black/5 pt-1.5 text-[10.5px] text-muted-foreground dark:border-white/5">
            {p.nearby_hotels.length > 0 && (
              <p className="truncate"><span className="font-semibold text-foreground">Hotels:</span> {p.nearby_hotels.slice(0, 2).join(", ")}</p>
            )}
            {p.nearby_restaurants.length > 0 && (
              <p className="truncate"><span className="font-semibold text-foreground">Food:</span> {p.nearby_restaurants.slice(0, 2).join(", ")}</p>
            )}
          </div>
        )}
      </div>
      {mapsUrl && (
        <div className="flex gap-1 border-t border-black/5 bg-neutral-50 px-2 py-2 text-[11px] dark:border-white/5 dark:bg-neutral-900/40">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-emerald-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            <Navigation className="size-3" /> Directions
          </a>
          {p.address && (
            <span className="inline-flex min-w-0 items-center gap-1 truncate text-muted-foreground">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate">{p.address}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function GuideBusinessCard({ m }: { m: GuideMerchant }) {
  const cover = m.cover_image_url ?? m.logo_url ?? "/placeholder.svg";
  const mapsUrl =
    m.lat != null && m.lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`
      : m.address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.address + " Raipur")}`
        : null;
  const waNumber = m.whatsapp_e164 ?? m.phone_e164;
  const waUrl = waNumber
    ? `https://wa.me/${waNumber.replace(/[^0-9]/g, "")}`
    : null;
  return (
    <div className="max-w-[90%] overflow-hidden rounded-2xl rounded-tl-sm border border-black/5 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-800">
      <div className="flex gap-3 p-3">
        <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
          <img
            src={cover}
            alt={m.name}
            loading="lazy"
            width={80}
            height={80}
            className="size-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <h4 className="truncate text-sm font-bold text-foreground">
              {m.name}
            </h4>
            {m.is_verified && (
              <BadgeCheck className="size-3.5 shrink-0 text-emerald-600" />
            )}
          </div>
          <p className="mt-0.5 line-clamp-1 text-[11px] uppercase tracking-tight text-muted-foreground">
            {m.category?.name ?? "Business"}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
            {m.rating_count > 0 && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
                <Star className="size-3 fill-amber-500 stroke-amber-500" />
                {Number(m.rating_avg).toFixed(1)}
              </span>
            )}
            {(m.area?.name || m.city) && (
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="size-3" />
                {m.area?.name ?? m.city}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1 border-t border-black/5 bg-neutral-50 px-2 py-2 text-[11px] dark:border-white/5 dark:bg-neutral-900/40">
        {m.phone_e164 && (
          <a
            href={`tel:${m.phone_e164}`}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-emerald-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            <Phone className="size-3" /> Call
          </a>
        )}
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-emerald-600 ring-1 ring-black/5 hover:bg-emerald-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            <MessageCircle className="size-3" /> WhatsApp
          </a>
        )}
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-emerald-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            <Navigation className="size-3" /> Directions
          </a>
        )}
        <Link
          to="/shops/$slug"
          params={{ slug: m.slug }}
          className="ml-auto inline-flex items-center gap-1 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 px-2.5 py-1 font-semibold text-white shadow-sm hover:opacity-90"
        >
          View <ExternalLink className="size-3" />
        </Link>
      </div>
    </div>
  );
}

// Minimal Web Speech types (browser-only, avoids DOM lib dependency).
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};