import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { MailCheck } from "lucide-react";
import { api, ApiError } from "../lib/api.ts";
import { Card, Button, Alert } from "../components/ui.tsx";

const MESSAGES: Record<string, string> = {
  invalid_code: "Código incorrecto.",
  code_expired: "El código expiró. Pide uno nuevo.",
  too_many_attempts: "Demasiados intentos. Pide un código nuevo.",
  user_not_found: "No encontramos esa cuenta.",
  invalid_request: "El código debe tener 7 dígitos.",
  rate_limited: "Demasiados intentos. Espera un minuto.",
};

const LENGTH = 7;

export function VerifyEmail({ email, onVerified, onBack }: { email: string; onVerified: () => void; onBack: () => void }) {
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const code = digits.join("");

  async function verify(value: string) {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await api.post("/auth/verify-email", { email, code: value });
      onVerified();
    } catch (err) {
      setError(MESSAGES[err instanceof ApiError ? err.code : ""] ?? "Error inesperado.");
      setDigits(Array(LENGTH).fill(""));
      refs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  function setAt(i: number, v: string) {
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < LENGTH - 1) refs.current[i + 1]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  }

  function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  }

  function onPaste(e: ClipboardEvent) {
    const v = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (v.length !== LENGTH) return;
    e.preventDefault();
    setDigits(v.split(""));
    void verify(v);
  }

  async function resend() {
    setError("");
    try {
      await api.post("/auth/resend-code", { email });
      setInfo("Te enviamos un código nuevo.");
    } catch {
      setError("Espera un momento antes de pedir otro código.");
    }
  }

  return (
    <Card>
      <div className="w-12 h-12 mb-4 rounded-2xl flex items-center justify-center bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
        <MailCheck size={24} />
      </div>
      <h2 className="font-display text-2xl font-bold">Revisa tu email</h2>
      <p className="mt-1 mb-6 text-sm text-[var(--color-muted)]">
        Enviamos un código de 7 dígitos a <span className="text-[var(--color-text)] font-medium">{email}</span>.
      </p>
      {error && <Alert kind="error">{error}</Alert>}
      {info && <Alert kind="success">{info}</Alert>}
      <div className="flex justify-between gap-1.5 mb-6" onPaste={onPaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            onChange={(e) => setAt(i, e.target.value.replace(/\D/g, "").slice(-1))}
            onKeyDown={(e) => onKey(i, e)}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Dígito ${i + 1}`}
            autoFocus={i === 0}
            className="w-full aspect-[4/5] max-w-12 text-center font-display text-2xl font-bold rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] outline-none focus:border-[var(--color-accent)] focus:ring-4 focus:ring-[var(--color-accent-soft)] transition"
          />
        ))}
      </div>
      <Button disabled={loading || code.length !== LENGTH} onClick={() => void verify(code)}>
        {loading ? "Verificando…" : "Verificar"}
      </Button>
      <div className="mt-5 flex items-center justify-between text-sm">
        <button onClick={onBack} className="text-[var(--color-muted)] hover:text-[var(--color-text)]">Volver</button>
        <button onClick={() => void resend()} className="font-semibold text-[var(--color-purple)] hover:underline">Reenviar código</button>
      </div>
    </Card>
  );
}
