import { useState } from "react";
import { MotionConfig } from "motion/react";
import { AuthProvider, useAuth } from "./auth/AuthContext.tsx";
import { Register } from "./pages/Register.tsx";
import { VerifyEmail } from "./pages/VerifyEmail.tsx";
import { Login } from "./pages/Login.tsx";
import { ForgotPassword } from "./pages/ForgotPassword.tsx";
import { ResetPassword } from "./pages/ResetPassword.tsx";
import { Landing } from "./pages/Landing.tsx";
import { AppShell } from "./components/AppShell.tsx";
import { RealtimeProvider } from "./chat/RealtimeContext.tsx";
import { Logo } from "./components/Logo.tsx";
import { Alert } from "./components/ui.tsx";

type View = "login" | "register" | "verify" | "forgot" | "reset";

function Gate() {
  const { user, loading } = useAuth();
  const [view, setView] = useState<View>("login");
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-pulse">
          <Logo size={56} />
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <RealtimeProvider>
        <AppShell />
      </RealtimeProvider>
    );
  }

  const go = (v: View) => {
    setNotice("");
    setView(v);
  };

  let panel;
  if (view === "register") {
    panel = <Register onRegistered={(e) => { setEmail(e); go("verify"); }} onGoLogin={() => go("login")} />;
  } else if (view === "verify") {
    panel = (
      <VerifyEmail
        email={email}
        onVerified={() => { setView("login"); setNotice("Email verificado. Ya puedes iniciar sesión."); }}
        onBack={() => go("login")}
      />
    );
  } else if (view === "forgot") {
    panel = <ForgotPassword onSent={(e) => { setEmail(e); go("reset"); }} onBack={() => go("login")} />;
  } else if (view === "reset") {
    panel = <ResetPassword email={email} onReset={() => { setView("login"); setNotice("Contraseña actualizada."); }} />;
  } else {
    panel = (
      <Login
        onGoRegister={() => go("register")}
        onGoForgot={() => go("forgot")}
        onNeedsVerify={(e) => { setEmail(e); go("verify"); }}
      />
    );
  }

  return (
    <Landing>
      {notice && <div className="max-w-md mx-auto"><Alert kind="success">{notice}</Alert></div>}
      {panel}
    </Landing>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </MotionConfig>
  );
}
