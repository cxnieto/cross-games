import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { api, ApiError } from "../lib/api.ts";
import { Card, Field, Button, Alert } from "../components/ui.tsx";

const MESSAGES: Record<string, string> = {
  underage: "Cross-Games es solo para mayores de 18 años.",
  email_taken: "Ese email ya está registrado.",
  nickname_taken: "Ese nickname ya está en uso.",
  invalid_request: "Revisa los datos: nickname de 3 a 32 caracteres y contraseña de 8 o más.",
  rate_limited: "Demasiados intentos. Espera un minuto.",
};

const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 80 }, (_, i) => THIS_YEAR - 18 - i);

export function Register({ onRegistered, onGoLogin }: { onRegistered: (email: string) => void; onGoLogin: () => void }) {
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/register", { nickname, email, password, birthYear: Number(birthYear) });
      onRegistered(email);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "error";
      setError(MESSAGES[code] ?? "Error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  const strength = Math.min(4, [/.{8,}/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length);
  const strengthColor = ["var(--color-surface-3)", "var(--color-red)", "var(--color-orange)", "var(--color-yellow)", "var(--color-green)"][strength];

  return (
    <Card>
      <h2 className="font-display text-2xl font-bold">Crea tu cuenta</h2>
      <p className="mt-1 mb-6 text-sm text-[var(--color-muted)]">Gratis. Te enviaremos un código de 7 dígitos a tu email.</p>
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={submit}>
        <Field label="Nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} minLength={3} maxLength={32} autoComplete="username" required />
        <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <Field label="Contraseña" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete="new-password" required />
        <div className="-mt-2 mb-4 flex gap-1" aria-hidden>
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className="h-1 flex-1 rounded-full transition-colors" style={{ background: i <= strength ? strengthColor : "var(--color-surface-3)" }} />
          ))}
        </div>
        <label className="block mb-4">
          <span className="block mb-1.5 text-sm font-medium text-[var(--color-muted)]">Año de nacimiento</span>
          <select
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] outline-none focus:border-[var(--color-purple)]"
          >
            <option value="" disabled>Selecciona</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="flex items-start gap-2 mb-5 text-sm text-[var(--color-muted)]">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 accent-[var(--color-accent)]" required />
          <span>Confirmo que tengo 18 años o más y acepto las normas de la comunidad.</span>
        </label>
        <Button type="submit" disabled={loading || !accepted}>
          <UserPlus size={18} /> {loading ? "Creando…" : "Crear cuenta"}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-[var(--color-muted)]">
        ¿Ya tienes cuenta?{" "}
        <button onClick={onGoLogin} className="font-semibold text-[var(--color-purple)] hover:underline">Inicia sesión</button>
      </p>
    </Card>
  );
}
