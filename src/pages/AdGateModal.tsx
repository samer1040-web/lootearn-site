import { useEffect, useRef, useState } from "react";

const ADSTERRA_DIRECT_LINK = "https://asiafilm.org/4/b7f7a50e7ca9b326f3408fa0988882e0";
const WAIT_SECONDS = 8; 
const KEY = "adgate_started_at";
const MAX_AGE_MS = 15 * 60 * 1000;

const read = (): number | null => {
  try {
    const v = Number(localStorage.getItem(KEY));
    if (!v || Date.now() - v > MAX_AGE_MS) return null;
    return v;
  } catch {
    return null;
  }
};
const save = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} };
const clear = () => { try { localStorage.removeItem(KEY); } catch {} };

export const hasPendingAdGate = () => read() !== null;

type Props = {
  open: boolean;
  onClose: () => void;
  getTelegramUrl: () => Promise<string> | string;
};

export default function AdGateModal({ open, onClose, getTelegramUrl }: Props) {
  const [step, setStep] = useState<"intro" | "waiting" | "ready">("intro");
  const [left, setLeft] = useState(WAIT_SECONDS);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | null>(null);

  const stopTimer = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
  };

  const sync = () => {
    const started = read();
    if (!started) {
      setStep("intro");
      return;
    }
    const remaining = Math.ceil(WAIT_SECONDS - (Date.now() - started) / 1000);
    if (remaining <= 0) {
      stopTimer();
      setStep("ready");
    } else {
      setStep("waiting");
      setLeft(remaining);
    }
  };

  useEffect(() => {
    if (!open) return;
    sync();
    setBusy(false);

    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);

    timer.current = window.setInterval(() => {
      if (document.visibilityState === "visible" && read()) sync();
    }, 500);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      stopTimer();
    };
  }, [open]);

  const handleWatchAd = () => {
    save();
    setStep("waiting");
    setLeft(WAIT_SECONDS);

    const tg = (window as any).Telegram?.WebApp;
    if (tg?.openLink) {
      tg.openLink(ADSTERRA_DIRECT_LINK);
      return;
    }

    const w = window.open(ADSTERRA_DIRECT_LINK, "_blank");
    if (!w) {
      window.location.href = ADSTERRA_DIRECT_LINK;
      return;
    }

    window.setTimeout(() => {
      try {
        if (!w.closed) w.close();
      } catch {}
      window.focus();
      sync();
    }, WAIT_SECONDS * 1000);
  };

  const handleContinue = async () => {
    setBusy(true);
    try {
      const url = await getTelegramUrl();
      clear();
      window.location.href = url;
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => {
    clear();
    onClose();
  };

  // 👇 هذا الجزء الجديد: التحويل التلقائي بمجرد أن تصبح الحالة "ready"
  useEffect(() => {
    if (step === "ready" && !busy && open) {
      const autoRedirect = setTimeout(() => {
        handleContinue();
      }, 500); // نصف ثانية فقط ليتمكن المستخدم من رؤية الزر
      return () => clearTimeout(autoRedirect);
    }
  }, [step, busy, open]);

  if (!open) return null;

  return (
    <div style={styles.backdrop}>
      <div style={styles.modal}>
        
        {step === "intro" && (
          <button style={styles.primary} onClick={handleWatchAd}>
            الذهاب إلى تليجرام
          </button>
        )}

        {step === "waiting" && (
          <div style={styles.counter}>{left}</div>
        )}

        {step === "ready" && (
          <button style={styles.primary} onClick={handleContinue} disabled={busy}>
            {busy ? "جارٍ التحويل التلقائي..." : "متابعة إلى تليجرام"}
          </button>
        )}

        <button style={styles.link} onClick={handleCancel}>إلغاء</button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  backdrop: { position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 },
  modal: { background: "#1b1b2f", color: "#fff", padding: 24, borderRadius: 16, width: "min(90vw, 360px)", textAlign: "center", display: "grid", gap: 12 },
  counter: { fontSize: 48, fontWeight: 700, margin: '10px 0' },
  primary: { padding: "12px 16px", borderRadius: 10, border: 0, background: "#2aabee", color: "#fff", fontSize: 16, cursor: "pointer", fontWeight: 'bold' },
  link: { background: "none", border: 0, color: "#aaa", cursor: "pointer", marginTop: '5px' },
};