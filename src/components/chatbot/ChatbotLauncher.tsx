"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

import { chatFont } from "./chatFont";
import type { OpenMode } from "./Chatbot";
import "./SaumyaAvatar.css";

// The chat window and everything behind it: only needed once the page is idle, or Vidya is clicked
// The backend (as the chat window reads it)
const CHAT_API = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const Chatbot = dynamic(() => import("./Chatbot"), { ssr: false });

/* Vidya in the corner: her video (public/videos/hh.mp4, or he.mp4 for a visitor who chats in English; their backdrop
   taken out: hh.webm and he.webm, VP9 with transparency), saying who she is and asking the visitor to talk to her,
   with her words as subtitles and a "Chat here" button under her. Safari can't show a see-through WebM, so there she
   stands in a small card (the .mp4). She speaks once per page load, all of it: with her voice if the browser lets the
   page play sound, else muted (her words still shown) and again, heard, from the visitor's first tap or key anywhere.
   After her words she stands still in namaste, as on MokshaVoyage, also on the next pages. */
const LANG_KEY = "mv_chat_lang";

const hasEnglishHistory = () => {
  try {
    return localStorage.getItem(LANG_KEY) === "en";
  } catch {
    return false;
  }
};

type Line = { end: number; words: [string, number][] };
type Take = { src: string; lang: string; listen: string; namasteAt: number; lines: Line[] };

/* What she says (in these recordings she calls herself Siya Anand), each word with the second she starts it, a line at
   a time. The Hindi one is shown in English letters (Hinglish), word for word, so each word still lights up as she
   says it. namasteAt: the moment she stands in namaste, hands folded, lips closed and smiling (just before she
   begins), where the video is held after her words. */
const HINDI: Take = {
  src: "/videos/hh.mp4",
  lang: "hi-Latn",
  listen: "🔊 आवाज़ सुनें",
  namasteAt: 1.9,
  lines: [
    { end: 4.49, words: [["Namaskar,", 2], ["main", 3.11], ["Siya", 3.28], ["Anand", 3.6], ["hoon.", 4]] },
    { end: 7.82, words: [["Vaidhyashala", 4.49], ["mein", 5.2], ["aapka", 5.44], ["hardik", 5.76], ["swagat", 6.16], ["hai.", 6.64]] },
    { end: 9.76, words: [["Aapko", 7.82], ["Ayurvedic", 8.16], ["doctor", 8.72], ["se", 9.12], ["paramarsh", 9.36]] },
    { end: 11.71, words: [["ke", 9.76], ["liye", 10], ["appointment", 10.16], ["lena", 10.72], ["ho,", 10.96]] },
    { end: 14.24, words: [["Panchakarma", 11.71], ["ya", 12.57], ["hamare", 12.72], ["Ayurvedic", 13.12], ["products", 13.76]] },
    { end: 16.2, words: [["ke", 14.24], ["baare", 14.48], ["mein", 14.64], ["jaanna", 14.8], ["ho", 15.12]] },
    { end: 19.29, words: [["ya", 16.2], ["clinic", 16.39], ["aane", 16.8], ["se", 17.04], ["pehle", 17.27], ["koi", 17.59], ["sawaal", 18], ["poochhna", 18.32], ["ho,", 18.71]] },
    { end: 21.37, words: [["mujhe", 19.29], ["aapki", 19.59], ["madad", 19.84], ["karke", 20.16], ["khushi", 20.39], ["hogi.", 20.8]] },
    { end: 22.76, words: [["Aaiye", 21.37], ["baat", 21.76], ["karte", 22.07], ["hain.", 22.32]] },
    { end: 26, words: [["Neeche", 22.76], ["diye", 23.04], ["gaye", 23.27], ["chat", 23.52], ["button", 23.76], ["par", 23.99], ["click", 24.23], ["kijiye.", 24.48]] },
  ],
};
const ENGLISH: Take = {
  src: "/videos/he.mp4",
  lang: "en",
  listen: "🔊 Listen",
  namasteAt: 2.13,
  lines: [
    { end: 5.78, words: [["Namaskar.", 3.32], ["I'm", 4.34], ["Siya", 4.56], ["Anand.", 4.96]] },
    { end: 9.4, words: [["It's", 5.78], ["a", 6], ["pleasure", 6.08], ["to", 6.4], ["welcome", 6.56], ["you", 6.88], ["to", 7.04], ["Vaidhyashala.", 7.28]] },
    { end: 11.64, words: [["Whether", 9.4], ["you'd", 9.68], ["like", 9.92], ["to", 10.08], ["book", 10.24], ["a", 10.4], ["consultation", 10.56]] },
    { end: 13.65, words: [["with", 11.64], ["an", 11.76], ["Ayurvedic", 11.92], ["doctor,", 12.56]] },
    { end: 15.47, words: [["learn", 13.65], ["about", 13.96], ["Panchakarma", 14.21]] },
    { end: 17.4, words: [["or", 15.47], ["our", 15.64], ["Ayurvedic", 15.88], ["products,", 16.45]] },
    { end: 19.87, words: [["or", 17.4], ["ask", 17.64], ["a", 17.96], ["question", 18.12], ["before", 18.45], ["your", 18.77], ["visit,", 19]] },
    { end: 21.62, words: [["I'd", 19.87], ["be", 20.12], ["happy", 20.2], ["to", 20.52], ["help.", 20.68]] },
    { end: 22.77, words: [["Whenever", 21.62], ["you're", 21.96], ["ready,", 22.29]] },
    { end: 26, words: [["just", 22.77], ["click", 22.93], ["Chat", 23.24], ["here", 23.64], ["below.", 23.88]] },
  ],
};
// The same two with her backdrop taken out
const seeThroughOf = (src: string) => src.replace(/\.mp4$/, ".webm?v=3");

/** The video held on her namaste, silent */
const holdNamaste = (video: HTMLVideoElement, at: number) => {
  video.pause();
  video.muted = true;
  video.currentTime = at;
};
const GESTURES = ["pointerdown", "keydown", "touchend"] as const;

// She speaks once per page load (with her voice, once the browser allows it)
let spoken = false;

/** Music and the like pause while she talks (components/layout/MusicToggle) */
const announceVoice = (speaking: boolean) => window.dispatchEvent(new CustomEvent("vaidhyashala:voice", { detail: { speaking } }));

/** Safari (and every iPhone browser) can't show a WebM with transparency: there she stands in a small card */
const seeThroughVideo = () => {
  const ua = navigator.userAgent;
  const apple = /iP(hone|ad|od)/.test(ua) || (/^((?!chrome|chromium|android|edg|crios|fxios).)*safari/i.test(ua) && !/chrome/i.test(ua));
  return !apple && document.createElement("video").canPlayType('video/webm; codecs="vp9"') !== "";
};

function VideoBot({
  hidden,
  onOpen,
  onDismiss,
}: {
  hidden: boolean;
  onOpen: (mode: OpenMode) => void;
  onDismiss: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  // Which of her two videos (Hindi, or English for a visitor who chats in English)
  const [take, setTake] = useState<Take>(HINDI);
  const [videoSrc, setVideoSrc] = useState(HINDI.src);
  const [card, setCard] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rising, setRising] = useState(false);
  // "idle": not started yet; "speaking"; "done": she has said it (or the chat was opened), and stands in namaste
  const [phase, setPhase] = useState<"idle" | "speaking" | "done">("idle");
  const phaseRef = useRef<"idle" | "speaking" | "done">("idle");
  // Speaking without sound (the browser held it back): a tap anywhere starts her again, heard
  const [silent, setSilent] = useState(false);
  const [time, setTime] = useState(0);
  const voiceOnRef = useRef(false);

  const setPhaseBoth = (next: "idle" | "speaking" | "done") => {
    phaseRef.current = next;
    setPhase(next);
  };
  const voice = (on: boolean) => {
    if (voiceOnRef.current === on) return;
    voiceOnRef.current = on;
    announceVoice(on);
  };

  // Her video: asked for once the page is idle
  useEffect(() => {
    const start = () => {
      const chosen = hasEnglishHistory() ? ENGLISH : HINDI;
      const opaque = !seeThroughVideo();
      setTake(chosen);
      setCard(opaque);
      setVideoSrc(opaque ? chosen.src : seeThroughOf(chosen.src));
      setLoad(true);
    };
    const idle = "requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 2500 }) : 0;
    const timer = idle ? undefined : setTimeout(start, 1200);
    return () => {
      if (idle) window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);

  /** She stands with her hands folded (namaste), silent and still */
  const rest = () => {
    setPhaseBoth("done");
    if (videoRef.current) holdNamaste(videoRef.current, take.namasteAt);
  };

  /** She says her lines from the start, with her voice; if the browser won't play sound yet, the whole video plays muted
      and a tap starts it again, heard */
  const speak = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    setPhaseBoth("speaking");
    setSilent(false);
    voice(true);
    video.play().then(
      () => {
        spoken = true;
      },
      () => {
        // Sound not allowed yet: all of it, muted, until the visitor taps
        voice(false);
        setSilent(true);
        video.muted = true;
        video.currentTime = 0;
        void video.play().catch(() => undefined);
      }
    );
  };

  // Ready: she rises, then speaks (once per page load)
  const onReady = () => {
    if (ready) return;
    setReady(true);
    setRising(true);
    const video = videoRef.current;
    if (!video) return;
    if (!spoken && !hidden) speak();
    // Already heard on an earlier page (or the chat is open): her namaste
    else rest();
  };

  // She speaks from the visitor's first tap or key anywhere (when the browser held her voice back)
  useEffect(() => {
    if (!silent) return;
    const tap = (e: Event) => {
      // Her own buttons do their own thing
      if ((e.target as Element)?.closest?.(".vb-actions, .vb-stage, .sv-close")) return;
      speak();
    };
    GESTURES.forEach((type) => window.addEventListener(type, tap, { capture: true, once: true }));
    return () => GESTURES.forEach((type) => window.removeEventListener(type, tap, { capture: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [silent]);

  /** Her buttons open the chat: she stops talking first (the chat has her voice now) */
  const open = (mode: OpenMode) => {
    videoRef.current?.pause();
    voice(false);
    spoken = true;
    setPhaseBoth("done");
    setSilent(false);
    onOpen(mode);
  };

  // While the chat is open she waits; back from it, she stands in namaste
  const wasHiddenRef = useRef(false);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;
    if (hidden) {
      wasHiddenRef.current = true;
      video.pause();
      voice(false);
    } else if (wasHiddenRef.current) {
      wasHiddenRef.current = false;
      rest();
    }
  }, [hidden, ready]);

  useEffect(() => () => voice(false), []);

  const onTime = () => {
    if (phaseRef.current === "speaking" && videoRef.current) setTime(videoRef.current.currentTime);
  };

  // Said all of it: she stands still in namaste (if it played muted, a tap still has her say it aloud, once)
  const onEnded = () => {
    voice(false);
    rest();
  };

  const line = phase === "speaking" ? take.lines.find((l) => time < l.end && time >= l.words[0][1] - 0.15) : undefined;

  return (
    // Phones: above the bottom tab bar. Tablets and up: in the corner, left of the social buttons on the right edge.
    <div
      className={`sv-bot vb-bot ${ready ? "vb-ready" : ""} ${failed ? "mv-failed" : ""} ${rising ? "vb-intro" : ""} ${phase === "done" ? "vb-rest" : ""} ${hidden ? "sv-hidden" : ""} ${card ? "vb-card" : ""} ${chatFont.className} right-1 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[45] md:right-2 md:bottom-0`}
      aria-hidden={hidden || undefined}
    >
      <button type="button" className="vb-stage" onClick={() => open("auto")} tabIndex={hidden ? -1 : 0} aria-label="Talk to Vidya">
        {load && (
          <video
            key={videoSrc}
            ref={videoRef}
            className="vb-video"
            // (on the video itself, not a <source>: so a file that can't be had fires onError here)
            src={videoSrc}
            playsInline
            muted
            preload="auto"
            onCanPlay={onReady}
            onTimeUpdate={onTime}
            onEnded={onEnded}
            onError={() => {
              console.warn("[Vidya] launcher video unavailable");
              // The see-through one can't be played: her ordinary video, in the small card, from the start
              if (!card) {
                setReady(false);
                setCard(true);
                setVideoSrc(take.src);
              } else setFailed(true);
            }}
          />
        )}
      </button>

      {!hidden && (
        <button type="button" onClick={onDismiss} aria-label="Hide Vidya (she comes back when the page is reloaded)" title="Hide" className="sv-close">
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 3l6 6M9 3l-6 6" />
          </svg>
        </button>
      )}

      {/* Her voice held back by the browser: a tap anywhere (or here) and she says it all, heard */}
      {silent && ready && (
        <button type="button" className="vb-sound" onClick={() => speak()} tabIndex={hidden ? -1 : 0}>
          {take.listen}
        </button>
      )}

      {/* What she is saying */}
      {line && (
        <p className="vb-sub" lang={take.lang} key={line.end}>
          {line.words.map(([word, at]) => (
            <span key={at} className={time >= at ? "vb-said" : undefined}>
              {word}{" "}
            </span>
          ))}
        </p>
      )}

      <div className="vb-actions">
        <button type="button" className="vb-btn vb-talk" onClick={() => open("auto")} tabIndex={hidden ? -1 : 0}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z" />
          </svg>
          Chat here
        </button>
      </div>

      <span className="mv-fallback" aria-hidden>
        ॐ
      </span>
    </div>
  );
}

/* Vidya (bottom right) opens the chat. She is sent with the page, so she doesn't wait for the chat's code; that
   loads afterwards, when the page is idle, without the visitor noticing. She stays on the page (hidden) while the chat
   is open, so her video isn't loaded again each time. Her ✕ takes her (and the chat) off the page until it is
   reloaded. Opening and closing the chat is announced ("vaidhyashala:chat"), so the background music pauses for it. */
export const CHAT_EVENT = "vaidhyashala:chat";

export function ChatbotLauncher() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  // ✕ pressed: gone for this visit only (back when the page is reloaded)
  const [dismissed, setDismissed] = useState(false);
  const [loadChat, setLoadChat] = useState(false);
  // Clicked before the chat's code had arrived: how to open it once it has
  const [clickedEarly, setClickedEarly] = useState<OpenMode | false>(false);
  // From the admin's Chatbot Manager: no chat at all when it is switched off (its launcher text isn't shown any more)
  const [settings, setSettings] = useState({ enabled: true, label: "" });
  /* Admin → Chatbot Settings → Show on Website: asked before anything is shown, so a hidden chatbot never appears for a
     moment (the chat's own code, which also reads it, loads only seconds later). Shown if the server can't be asked. */
  const [shown, setShown] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${CHAT_API}/chat/config`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => setShown(body?.data?.enabled !== false))
      .catch(() => {
        if (!controller.signal.aborted) setShown(true);
      });
    return () => controller.abort();
  }, []);
  const openChat = useRef<((mode?: OpenMode) => void) | null>(null);

  useEffect(() => {
    const load = () => setLoadChat(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(load, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(load, 3000);
    return () => clearTimeout(timer);
  }, []);

  const onOpen = (mode: OpenMode) => {
    if (openChat.current) openChat.current(mode);
    else {
      setLoadChat(true);
      setClickedEarly(mode);
    }
  };

  const setOpen = (open: boolean) => {
    setIsOpen(open);
    if (open) setClickedEarly(false);
    window.dispatchEvent(new CustomEvent(CHAT_EVENT, { detail: { open } }));
  };

  if (pathname === "/careers/application-submitted" || !shown || !settings.enabled || dismissed) return null;

  return (
    <>
      <VideoBot hidden={isOpen} onOpen={onOpen} onDismiss={() => setDismissed(true)} />
      {loadChat && <Chatbot isOpen={isOpen} setIsOpen={setOpen} openRef={openChat} openAtOnce={clickedEarly} onConfig={setSettings} />}
    </>
  );
}
