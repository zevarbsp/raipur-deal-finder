import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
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
  Navigation,
  BadgeCheck,
  Minus,
  Clock,
  Ticket,
  Users,
  Baby,
  Heart,
  ParkingCircle,
  Eye,
  Film,
  BookOpen,
  Sparkles,
} from "lucide-react";
import {
  askRaipurGuide,
  type GuideMerchant,
  type GuidePlace,
  type GuideReply,
  type GuideSection,
} from "@/lib/raipur-guide.functions";
import { cn } from "@/lib/utils";
import { TripPlannerFlow } from "@/components/assistant/TripPlannerFlow";
import { TripPlanCard } from "@/components/assistant/TripPlanCard";
import { buildTripPlan } from "@/lib/trip-planner.functions";
import type { TripAnswers, TripPlan } from "@/lib/trip-planner";
import { useLocation } from "@/hooks/use-location";

type BuiltPlan = Omit<TripPlan, "id" | "slug" | "createdAt">;

type ChatMessage =
  | { id: string; role: "assistant"; reply: GuideReply; time: string }
  | { id: string; role: "user"; text: string; time: string }
  | { id: string; role: "trip"; plan: BuiltPlan; time: string }
  | { id: string; role: "typing" };

const QUICK_ACTIONS: { icon: string; label: string; query: string }[] = [
  { icon: "📍", label: "Places to Visit", query: "Best places to visit near Raipur" },
  { icon: "🗺", label: "Plan a Trip", query: "__plan_trip__" },
  { icon: "🍽", label: "Restaurants", query: "Best Restaurants" },
  { icon: "☕", label: "Cafes", query: "Best cafes in Raipur" },
  { icon: "🛍", label: "Shopping", query: "Shopping in Raipur" },
  { icon: "💍", label: "Jewellery", query: "Jewellery Shops" },
  { icon: "🏨", label: "Hotels", query: "Hotels in Raipur" },
  { icon: "🏥", label: "Hospitals", query: "Hospitals" },
  { icon: "💼", label: "Jobs", query: "Jobs" },
  { icon: "🏠", label: "Property", query: "Property" },
  { icon: "🎉", label: "Offers", query: "Today's Offers" },
  { icon: "🎡", label: "Weekend Trip", query: "Weekend trip near Raipur" },
  { icon: "🚗", label: "Nearby", query: "Near Me" },
];

const POPULAR_QUESTIONS: string[] = [
  "Best Places Near Me",
  "Family Restaurants",
  "Wedding Shopping",
  "Weekend Getaway",
  "Hotels Under ₹3000",
  "Doctors Near Me",
  "Today's Offers",
  "Explore Raipur",
];

const DEFAULT_FOOTER_CHIPS: { icon: string; label: string; query: string }[] = [
  { icon: "📍", label: "Nearby", query: "near me" },
  { icon: "🎲", label: "Surprise me", query: "surprise me" },
  { icon: "🔥", label: "Trending", query: "trending in Raipur" },
];

const SAVED_KEY = "raipur-guide:saved";

function loadSaved(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    return new Set(JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function newId() {
  return Math.random().toString(36).slice(2);
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult:
    | ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};

export function RaipurGuide() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [tripOpen, setTripOpen] = useState(false);
  const [tripSubmitting, setTripSubmitting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ask = useServerFn(askRaipurGuide);
  const buildTrip = useServerFn(buildTripPlan);
  const { location } = useLocation();

  useEffect(() => setSaved(loadSaved()), []);

  // Allow other parts of the site to open the guide (or jump straight to the
  // trip planner) via a global CustomEvent. Detail: { trip?: boolean; query?: string }.
  useEffect(() => {
    function handler(e: Event) {
      const detail = (e as CustomEvent<{ trip?: boolean; query?: string }>).detail ?? {};
      setOpen(true);
      setMinimized(false);
      if (detail.trip) {
        setTripOpen(true);
        return;
      }
      if (detail.query) {
        // fire after mount so the input/scroll refs exist
        setTimeout(() => submit(detail.query!), 60);
      }
    }
    window.addEventListener("rd:guide:open", handler as EventListener);
    return () => window.removeEventListener("rd:guide:open", handler as EventListener);
    // submit is stable enough for this use — intentionally empty deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  function toggleSave(id: string) {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  async function submit(q: string) {
    const text = q.trim();
    if (!text || sending) return;
    if (text === "__plan_trip__") {
      setTripOpen(true);
      return;
    }
    setInput("");
    setSending(true);
    const userMsg: ChatMessage = { id: newId(), role: "user", text, time: nowTime() };
    const typing: ChatMessage = { id: "typing", role: "typing" };
    setMessages((m) => [...m, userMsg, typing]);
    try {
      // Build lightweight conversation history (last 8 real turns).
      const history = messages
        .filter((x) => x.role === "user" || x.role === "assistant")
        .slice(-8)
        .map((x) =>
          x.role === "user"
            ? { role: "user" as const, text: x.text }
            : { role: "assistant" as const, text: x.reply.message },
        );
      const reply = await ask({
        data: {
          q: text,
          history,
          ...(location.lat != null && location.lng != null
            ? { lat: location.lat, lng: location.lng }
            : {}),
        },
      });
      setMessages((m) => [
        ...m.filter((x) => x.id !== "typing"),
        { id: newId(), role: "assistant", reply, time: nowTime() },
      ]);
    } catch {
      setMessages((m) => [
        ...m.filter((x) => x.id !== "typing"),
        {
          id: newId(),
          role: "assistant",
          time: nowTime(),
          reply: {
            kind: "error",
            merchants: [],
            message: "Sorry, I couldn't reach the assistant. Please try again in a moment.",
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
      const t = ev.results?.[0]?.[0]?.transcript ?? "";
      if (t) submit(t);
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    r.start();
  }

  const showWelcome = messages.length === 0;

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
                  aria-hidden
                  className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-indigo-500/40"
                />
              )}
              <span
                className="relative flex size-14 items-center justify-center rounded-full text-white shadow-[0_10px_30px_-8px_rgba(79,70,229,0.6)] ring-4 ring-white/70 md:size-16 dark:ring-neutral-900/70"
                style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
              >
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
              "fixed z-[100] flex flex-col overflow-hidden border border-black/5 bg-white shadow-[0_25px_60px_-15px_rgba(0,0,0,0.35)] backdrop-blur-xl dark:border-white/10 dark:bg-[#111827]",
              "inset-x-0 bottom-0 top-14 rounded-t-[20px]",
              minimized ? "md:h-[64px] md:w-[400px]" : "md:h-[640px] md:w-[400px]",
              "md:inset-auto md:bottom-6 md:right-6 md:top-auto md:rounded-[20px]",
            )}
            role="dialog"
            aria-label="Raipur Guide chat"
          >
            {/* Header */}
            <div
              className="flex items-center justify-between gap-3 px-4 py-3 text-white"
              style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
            >
              <div className="flex items-center gap-3">
                <div className="relative flex size-10 items-center justify-center rounded-full bg-white/15 ring-2 ring-white/30 backdrop-blur">
                  <Bot className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight">Raipur Guide</p>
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
                  className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] px-3 py-4 dark:bg-[#0b1220]"
                >
                  {showWelcome ? (
                    <WelcomeView onPick={submit} />
                  ) : (
                    messages.map((m) => (
                      <MessageBubble
                        key={m.id}
                        msg={m}
                        saved={saved}
                        onToggleSave={toggleSave}
                        onPick={submit}
                      />
                    ))
                  )}
                </div>

                {/* Composer */}
                {tripOpen ? (
                  <TripPlannerFlow
                    submitting={tripSubmitting}
                    onCancel={() => setTripOpen(false)}
                    onSubmit={async (ans: TripAnswers) => {
                      setTripSubmitting(true);
                      const label = `Plan a ${ans.tripType.replace("-", " ")} trip to ${ans.destination}`;
                      const userMsg: ChatMessage = { id: newId(), role: "user", text: label, time: nowTime() };
                      const typing: ChatMessage = { id: "typing", role: "typing" };
                      setMessages((m) => [...m, userMsg, typing]);
                      setTripOpen(false);
                      try {
                        const plan = (await buildTrip({ data: ans })) as BuiltPlan;
                        setMessages((m) => [
                          ...m.filter((x) => x.id !== "typing"),
                          { id: newId(), role: "trip", plan, time: nowTime() },
                        ]);
                      } catch {
                        setMessages((m) => [
                          ...m.filter((x) => x.id !== "typing"),
                          { id: newId(), role: "assistant", time: nowTime(),
                            reply: { kind: "error", merchants: [], message: "Couldn't build your trip. Please try again." } },
                        ]);
                      } finally {
                        setTripSubmitting(false);
                      }
                    }}
                  />
                ) : (
                <form
                  onSubmit={onSubmit}
                  className="flex items-center gap-2 border-t border-black/5 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-[#111827]"
                >
                  <button
                    type="button"
                    onClick={startVoice}
                    aria-label="Voice search"
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-600 transition-colors hover:bg-indigo-100 hover:text-indigo-700 dark:bg-neutral-800 dark:text-neutral-300",
                      listening && "animate-pulse bg-indigo-100 text-indigo-700",
                    )}
                  >
                    <Mic className="size-4" />
                  </button>
                  <div className="flex flex-1 items-center rounded-full border border-black/10 bg-neutral-100 px-4 py-2 focus-within:border-indigo-500 dark:border-white/10 dark:bg-neutral-800">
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
                    className="grid size-10 shrink-0 place-items-center rounded-full text-white shadow-md transition-transform hover:scale-[1.05] disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
                  >
                    <Send className="size-4" />
                  </button>
                </form>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function WelcomeView({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="space-y-5 pb-2 pt-2">
      <div className="rounded-2xl border border-indigo-100 bg-white p-4 text-center shadow-sm dark:border-indigo-900/40 dark:bg-neutral-900">
        <div
          className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl text-white"
          style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
        >
          <Sparkles className="size-6" />
        </div>
        <h3 className="text-base font-bold text-foreground">👋 Welcome to Raipur Deal</h3>
        <p className="mt-1 text-sm text-muted-foreground">How can I help you today?</p>
      </div>

      <div>
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Quick actions
        </p>
        <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.label}
              onClick={() => onPick(a.query)}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-100 bg-white px-3.5 py-2 text-xs font-medium text-foreground shadow-sm transition-all hover:border-indigo-300 hover:bg-indigo-50 dark:border-white/10 dark:bg-neutral-900 dark:hover:bg-neutral-800"
            >
              <span>{a.icon}</span>
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Popular searches
        </p>
        <div className="space-y-1.5">
          {POPULAR_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => onPick(q)}
              className="flex w-full items-center justify-between rounded-xl border border-black/5 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-foreground shadow-sm transition-all hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-white/10 dark:bg-neutral-900 dark:hover:bg-neutral-800"
            >
              <span>{q}</span>
              <span className="text-indigo-500">↗</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MessageBubble({
  msg,
  saved,
  onToggleSave,
  onPick,
}: {
  msg: ChatMessage;
  saved: Set<string>;
  onToggleSave: (id: string) => void;
  onPick: (q: string) => void;
}) {
  if (msg.role === "user") {
    return (
      <div className="flex flex-col items-end">
        <div
          className="max-w-[80%] rounded-[18px] rounded-br-md px-4 py-2 text-sm text-white shadow-sm"
          style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
        >
          {msg.text}
        </div>
        <span className="mr-1 mt-1 text-[10px] text-muted-foreground">{msg.time}</span>
      </div>
    );
  }
  if (msg.role === "typing") {
    return (
      <div className="flex items-center gap-2 px-2">
        <div
          className="grid size-7 place-items-center rounded-full text-white"
          style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
        >
          <Bot className="size-3.5" />
        </div>
        <div className="flex items-center gap-1 rounded-[18px] rounded-tl-md bg-white px-3 py-2 shadow-sm dark:bg-neutral-800">
          <span className="size-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.2s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.1s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-indigo-500" />
        </div>
      </div>
    );
  }
  if (msg.role === "trip") {
    return (
      <div className="flex gap-2">
        <div className="grid size-7 shrink-0 place-items-center rounded-full text-white"
          style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}>
          <Bot className="size-3.5" />
        </div>
        <div className="min-w-0 flex-1"><TripPlanCard plan={msg.plan} /></div>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <div
        className="grid size-7 shrink-0 place-items-center rounded-full text-white"
        style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
      >
        <Bot className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="inline-block max-w-[92%] rounded-[18px] rounded-tl-md bg-white px-4 py-2.5 text-sm text-foreground shadow-sm dark:bg-neutral-800">
          {msg.reply.message}
          <div className="mt-1 text-right text-[10px] text-muted-foreground">{msg.time}</div>
        </div>
        {msg.reply.places && msg.reply.places.length > 0 && (
          <div className="space-y-2">
            {msg.reply.places.map((p) => (
              <GuidePlaceCard key={p.id} p={p} />
            ))}
          </div>
        )}
        {msg.reply.sections && msg.reply.sections.length > 0 && (
          <div className="space-y-3">
            {msg.reply.sections.map((sec) => (
              <GuideSectionBlock
                key={sec.id}
                section={sec}
                saved={saved}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        )}
        {msg.reply.merchants.length > 0 && (
          <div className="space-y-2">
            {msg.reply.merchants.map((m) => (
              <GuideBusinessCard
                key={m.id}
                m={m}
                saved={saved.has(m.id)}
                onToggleSave={() => onToggleSave(m.id)}
              />
            ))}
          </div>
        )}
        <SmartFooter chips={msg.reply.chips ?? DEFAULT_FOOTER_CHIPS} followup={msg.reply.followup} onPick={onPick} />
      </div>
    </div>
  );
}

function GuideSectionBlock({
  section,
  saved,
  onToggleSave,
}: {
  section: GuideSection;
  saved: Set<string>;
  onToggleSave: (id: string) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 px-1">
        <span className="text-base leading-none">{section.icon}</span>
        <h5 className="text-[13px] font-bold uppercase tracking-wide text-foreground">
          {section.title}
        </h5>
        <span className="ml-auto text-[10px] text-muted-foreground">
          {section.merchants.length} pick{section.merchants.length > 1 ? "s" : ""}
        </span>
      </div>
      <div className="space-y-2">
        {section.merchants.map((m) => (
          <GuideBusinessCard
            key={m.id}
            m={m}
            saved={saved.has(m.id)}
            onToggleSave={() => onToggleSave(m.id)}
          />
        ))}
      </div>
    </div>
  );
}

function SmartFooter({
  chips,
  followup,
  onPick,
}: {
  chips: { icon?: string; label: string; query: string }[];
  followup?: string;
  onPick: (q: string) => void;
}) {
  if (!chips || chips.length === 0) return null;
  return (
    <div className="rounded-2xl border border-black/5 bg-white/80 p-2.5 shadow-sm dark:border-white/10 dark:bg-neutral-900/60">
      {followup && (
        <p className="mb-1.5 px-1 text-[11.5px] leading-snug text-foreground/80">
          {followup}
        </p>
      )}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {chips.map((s) => (
          <button
            key={s.label}
            onClick={() => onPick(s.query)}
            className="flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-3 py-1.5 text-[11px] font-medium text-indigo-700 transition-colors hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-200"
          >
            {s.icon && <span>{s.icon}</span>}
            <span>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function GuideBusinessCard({
  m,
  saved,
  onToggleSave,
}: {
  m: GuideMerchant;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const cover = m.cover_image_url ?? m.logo_url ?? "/placeholder.svg";
  const mapsUrl = useMemo(() => {
    if (m.lat != null && m.lng != null)
      return `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`;
    if (m.address)
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.address + " Raipur")}`;
    return null;
  }, [m]);
  const waNumber = m.whatsapp_e164 ?? m.phone_e164;
  const waUrl = waNumber ? `https://wa.me/${waNumber.replace(/[^0-9]/g, "")}` : null;
  return (
    <div className="max-w-[92%] overflow-hidden rounded-2xl rounded-tl-md border border-black/5 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-800">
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
            <h4 className="truncate text-sm font-bold text-foreground">{m.name}</h4>
            {m.is_verified && (
              <BadgeCheck className="size-3.5 shrink-0 text-indigo-600" />
            )}
          </div>
          <p className="mt-0.5 line-clamp-1 text-[11px] uppercase tracking-tight text-muted-foreground">
            {m.category?.name ?? "Business"}
          </p>
          {m.badge && (
            <span className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-indigo-50 to-violet-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-100 dark:from-indigo-900/30 dark:to-violet-900/30 dark:text-indigo-200 dark:ring-indigo-800/30">
              {m.badge}
            </span>
          )}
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
            {m.distance_km != null && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-indigo-700">
                <Navigation className="size-3" />
                {m.distance_km} km
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
              <span className="size-1.5 rounded-full bg-emerald-500" /> Open
            </span>
          </div>
          {m.reason && (
            <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-foreground/80">
              💡 {m.reason}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-1 border-t border-black/5 bg-[#F8FAFC] px-2 py-2 text-[11px] dark:border-white/5 dark:bg-neutral-900/40">
        <Link
          to="/shops/$slug"
          params={{ slug: m.slug }}
          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-indigo-50 dark:bg-neutral-800 dark:ring-white/10"
        >
          📍 View Details
        </Link>
        {m.phone_e164 && (
          <a
            href={`tel:${m.phone_e164}`}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-indigo-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            📞 Call
          </a>
        )}
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-emerald-600 ring-1 ring-black/5 hover:bg-emerald-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            💬 WhatsApp
          </a>
        )}
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-indigo-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            🧭 Directions
          </a>
        )}
        <button
          type="button"
          onClick={onToggleSave}
          aria-label={saved ? "Unsave" : "Save"}
          className={cn(
            "ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ring-1 transition-colors",
            saved
              ? "bg-rose-50 text-rose-600 ring-rose-200 dark:bg-rose-900/30 dark:text-rose-200 dark:ring-rose-800/40"
              : "bg-white text-foreground ring-black/5 hover:bg-rose-50 hover:text-rose-600 dark:bg-neutral-800 dark:ring-white/10",
          )}
        >
          <Heart className={cn("size-3", saved && "fill-rose-500 stroke-rose-500")} /> Save
        </button>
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
  const vlogUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(p.name + " Raipur travel vlog")}`;
  const blogUrl = `/blog?q=${encodeURIComponent(p.name)}`;
  return (
    <div className="max-w-[92%] overflow-hidden rounded-2xl rounded-tl-md border border-black/5 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-800">
      <div className="relative h-32 w-full overflow-hidden bg-muted">
        <img src={cover} alt={p.name} loading="lazy" className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 shadow backdrop-blur">
          {p.category}
        </span>
        {p.distance_km != null && (
          <span
            className="absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow"
            style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
          >
            {Number(p.distance_km)} km
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-2.5 text-white">
          <h4 className="truncate pr-2 text-sm font-bold drop-shadow">{p.name}</h4>
          {p.rating_avg > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
              <Star className="size-2.5 fill-amber-500 stroke-amber-500" />
              {Number(p.rating_avg).toFixed(1)}
            </span>
          )}
        </div>
      </div>
      <div className="space-y-1.5 p-3">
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
          {p.opening_hours && (
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3" /> {p.opening_hours}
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
            <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-50 px-1.5 py-0.5 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-200">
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
        {(p.nearby_hotels.length > 0 ||
          p.nearby_restaurants.length > 0) && (
          <div className="mt-1 space-y-0.5 border-t border-black/5 pt-1.5 text-[10.5px] text-muted-foreground dark:border-white/5">
            {p.nearby_hotels.length > 0 && (
              <p className="truncate">
                <span className="font-semibold text-foreground">Hotels:</span>{" "}
                {p.nearby_hotels.slice(0, 2).join(", ")}
              </p>
            )}
            {p.nearby_restaurants.length > 0 && (
              <p className="truncate">
                <span className="font-semibold text-foreground">Food:</span>{" "}
                {p.nearby_restaurants.slice(0, 2).join(", ")}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-1 border-t border-black/5 bg-[#F8FAFC] px-2 py-2 text-[11px] dark:border-white/5 dark:bg-neutral-900/40">
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-indigo-50 dark:bg-neutral-800 dark:ring-white/10"
          >
            <Eye className="size-3" /> View
          </a>
        )}
        <a
          href={vlogUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-rose-600 ring-1 ring-black/5 hover:bg-rose-50 dark:bg-neutral-800 dark:ring-white/10"
        >
          <Film className="size-3" /> Vlog
        </a>
        <a
          href={blogUrl}
          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-foreground ring-1 ring-black/5 hover:bg-indigo-50 dark:bg-neutral-800 dark:ring-white/10"
        >
          <BookOpen className="size-3" /> Blog
        </a>
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-white shadow-sm hover:opacity-90"
            style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}
          >
            <Navigation className="size-3" /> Maps
          </a>
        )}
      </div>
    </div>
  );
}