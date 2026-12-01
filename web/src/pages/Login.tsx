import { useState, type FormEvent } from "react";
import { LogIn, Sparkles } from "lucide-react";
import { ApiError } from "../lib/api.ts";
import { useAuth } from "../auth/AuthContext.tsx";
import { Card, Field, Button, Alert } from "../components/ui.tsx";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Usuario o contraseña incorrectos.",
  email_not_verified: "Verifica tu email antes de iniciar sesión.",
  invalid_request: "Revisa los datos del formulario.",
  rate_limited: "Demasiados intentos. Espera un minuto.",
};

const DEMO_ENABLED = import.meta.env.VITE_DEMO_LOGIN !== "false";

export function Login({
  onGoRegister,
  onGoForgot,
  onNeedsVerify,
}: {
  onGoRegister: () => void;
  onGoForgot: () => void;
  onNeedsVerify: (email: string) => void;
}) {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function attempt(id: string, pass: string) {
    setError("");
    setLoading(true);
    try {
      await login(id, pass);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "error";
      if (code === "email_not_verified" && id.includes("@")) {
        onNeedsVerify(id);
        return;
      }
      setError(MESSAGES[code] ?? "Error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void attempt(identifier, password);
  }

  return (
    <Card>
      <h2 className="font-display text-2xl font-bold">Bienvenido de vuelta</h2>
      <p className="mt-1 mb-6 text-sm text-[var(--color-muted)]">Entra para seguir donde lo dejaste.</p>
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={submit}>
        <Field label="Nickname o email" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
        <Field label="Contraseña" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        <Button type="submit" disabled={loading}>
          <LogIn size={18} /> {loading ? "Entrando…" : "Entrar"}
        </Button>
      </form>
      {DEMO_ENABLED && (
        <Button variant="soft" className="mt-3" disabled={loading} onClick={() => void attempt("demo", "demo12345")}>
          <Sparkles size={16} className="text-[var(--color-yellow)]" /> Probar con la cuenta demo
        </Button>
      )}
      <div className="mt-5 flex items-center justify-between text-sm">
        <button onClick={onGoForgot} className="text-[var(--color-muted)] hover:text-[var(--color-text)]">
          ¿Olvidaste tu contraseña?
        </button>
        <button onClick={onGoRegister} className="font-semibold text-[var(--color-purple)] hover:underline">
          Crear cuenta
        </button>
      </div>
    </Card>
  );
}
