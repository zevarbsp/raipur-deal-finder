import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot,
  X,
  Send,
  Sparkles,
  Mic,
  MapPin,
  Star,
  Phone,
  MessageCircle,
  Navigation,
  ExternalLink,
  BadgeCheck,
} from "lucide-react";
import {
  askRaipurGuide,
  type GuideMerchant,
  type GuideReply,
} from "@/lib/raipur-guide.functions";
import { cn } from "@/lib/utils";

type ChatMessage =
  | { id: string; role: "assistant"; reply: GuideReply }
  | { id: string; role: "user"; text: string }
  | { id: string; role: "typing" };

const SUGGESTED = [
  "Best Restaurants",
  "Hotels Near Me",
  "Doctors",
  "Jewellery Shops",
  "Property",
  "Jobs",
  "Offers",
  "Beauty Salon",
  "Gym",
  "Hospital",
];

const WELCOME: ChatMessage = {
  id: "welcome",
  role: "assistant",
  reply: {
    kind: "results",
    merchants: [],
    message:
      "Hi 👋 I'm Raipur Guide. I can help you discover businesses, restaurants, hotels, doctors, jobs, property, offers and everything in Raipur. Ask me anything.",
  },
};

function newId() {
  return Math.random().toString(36).slice(2);
}

export function RaipurGuide() {
  const [open, setOpen] = useState(false);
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
    if (open) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  async function submit(q: string) {
    const text = q.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    const userMsg: ChatMessage = { id: newId(), role: "user", text };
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
            <span className="relative flex items-center gap-2 rounded-full bg-foreground/90 py-2 pl-2 pr-3 text-primary-foreground shadow-2xl ring-1 ring-white/20 backdrop-blur-xl md:pr-4">
              <span
                className={cn(
                  "pointer-events-none absolute inset-0 rounded-full",
                  "shadow-[0_0_40px_10px_hsl(var(--primary)/0.35)]",
                  pulse && "animate-ping-slow",
                )}
                aria-hidden
              />
              <span className="relative flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-primary via-accent to-primary text-primary-foreground shadow-inner md:size-16">
                <Bot className="size-6 md:size-7" strokeWidth={2.4} />
                <span className="absolute -right-0.5 -top-0.5 flex size-3.5 items-center justify-center rounded-full bg-background">
                  <span className="size-2.5 animate-pulse rounded-full bg-emerald-500" />
                </span>
              </span>
              <span className="relative hidden text-sm font-semibold tracking-tight md:inline">
                Ask Raipur Guide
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
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className={cn(
              "fixed z-[100] flex flex-col overflow-hidden rounded-3xl border border-white/20 bg-background/85 shadow-2xl ring-1 ring-black/5 backdrop-blur-2xl",
              "inset-x-3 bottom-3 top-16",
              "md:inset-auto md:bottom-6 md:right-6 md:top-auto md:h-[640px] md:w-[420px]",
            )}
            role="dialog"
            aria-label="Raipur Guide chat"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="relative flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-primary via-accent to-primary text-primary-foreground shadow">
                  <Bot className="size-5" />
                  <span className="absolute -right-0.5 -top-0.5 flex size-3 items-center justify-center rounded-full bg-background">
                    <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight text-foreground">
                    Raipur Guide
                  </p>
                  <p className="text-[11px] font-medium leading-tight text-muted-foreground">
                    Your Smart Local AI Assistant
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto px-3 py-4"
            >
              {messages.map((m) => (
                <MessageBubble key={m.id} msg={m} />
              ))}

              {messages.length <= 1 && (
                <div className="pt-2">
                  <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Try asking
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED.map((s) => (
                      <button
                        key={s}
                        onClick={() => submit(s)}
                        className="rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition-all hover:border-primary/40 hover:bg-primary/5"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={onSubmit}
              className="flex items-center gap-2 border-t border-border/60 bg-background/70 px-3 py-3"
            >
              <div className="flex flex-1 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 shadow-inner focus-within:border-primary/50">
                <Sparkles className="size-4 shrink-0 text-primary" />
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about anything in Raipur..."
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  aria-label="Ask Raipur Guide"
                />
                <button
                  type="button"
                  onClick={startVoice}
                  aria-label="Voice search"
                  className={cn(
                    "grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    listening && "animate-pulse text-primary",
                  )}
                >
                  <Mic className="size-4" />
                </button>
              </div>
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-[1.04] disabled:opacity-50"
              >
                <Send className="size-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-2 text-sm text-primary-foreground shadow-sm">
          {msg.text}
        </div>
      </div>
    );
  }
  if (msg.role === "typing") {
    return (
      <div className="flex items-center gap-2 px-2">
        <div className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground">
          <Bot className="size-3.5" />
        </div>
        <div className="flex items-center gap-1 rounded-2xl bg-muted px-3 py-2">
          <span className="size-1.5 animate-bounce rounded-full bg-foreground/50 [animation-delay:-0.2s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-foreground/50 [animation-delay:-0.1s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-foreground/50" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <div className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground">
        <Bot className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="rounded-2xl rounded-tl-md bg-muted/80 px-4 py-2 text-sm text-foreground">
          {msg.reply.message}
        </div>
        {msg.reply.merchants.length > 0 && (
          <div className="space-y-2">
            {msg.reply.merchants.map((m) => (
              <GuideBusinessCard key={m.id} m={m} />
            ))}
          </div>
        )}
        {msg.reply.followup && msg.reply.merchants.length > 0 && (
          <p className="pl-1 text-xs italic text-muted-foreground">
            {msg.reply.followup}
          </p>
        )}
      </div>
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
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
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
              <BadgeCheck className="size-3.5 shrink-0 text-accent" />
            )}
          </div>
          <p className="mt-0.5 line-clamp-1 text-[11px] uppercase tracking-tight text-muted-foreground">
            {m.category?.name ?? "Business"}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
            {m.rating_count > 0 && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
                <Star className="size-3 fill-accent stroke-accent" />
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
      <div className="flex flex-wrap gap-1 border-t border-border/60 bg-muted/30 px-2 py-2 text-[11px]">
        {m.phone_e164 && (
          <a
            href={`tel:${m.phone_e164}`}
            className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 font-medium text-foreground ring-1 ring-border hover:bg-primary/10"
          >
            <Phone className="size-3" /> Call
          </a>
        )}
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 font-medium text-emerald-600 ring-1 ring-border hover:bg-emerald-50"
          >
            <MessageCircle className="size-3" /> WhatsApp
          </a>
        )}
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-1 font-medium text-foreground ring-1 ring-border hover:bg-primary/10"
          >
            <Navigation className="size-3" /> Directions
          </a>
        )}
        <Link
          to="/shops/$slug"
          params={{ slug: m.slug }}
          className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 font-semibold text-primary-foreground shadow-sm hover:opacity-90"
        >
          Open <ExternalLink className="size-3" />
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