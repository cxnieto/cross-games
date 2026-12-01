import { Resend } from "resend";
import nodemailer from "nodemailer";
import { env } from "../config/env.ts";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
const smtp = !resend && env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;

function html(code: string): string {
  const digits = code.split("").map((d) => `<td style="width:40px;height:52px;background:#21222c;border:1px solid #44475a;border-radius:8px;text-align:center;font:700 26px monospace;color:#f8f8f2">${d}</td>`).join('<td style="width:6px"></td>');
  return `<div style="background:#191a21;padding:32px;font-family:Segoe UI,Arial,sans-serif;color:#f8f8f2">
<div style="max-width:440px;margin:auto;background:#282a36;border-radius:16px;padding:32px;border-top:4px solid #ff5555">
<h1 style="margin:0 0 8px;font-size:22px">Cross-Games</h1>
<p style="color:#bfc3d9;margin:0 0 24px">Tu código de verificación. Expira en 15 minutos.</p>
<table role="presentation" style="border-collapse:separate;margin:auto"><tr>${digits}</tr></table>
<p style="color:#8a90b0;font-size:12px;margin:24px 0 0">Si no fuiste tú, ignora este correo.</p></div></div>`;
}

export async function sendVerificationCode(to: string, code: string): Promise<void> {
  const subject = "Tu código de Cross-Games";
  const text = `Tu código es ${code}. Expira en 15 minutos.`;
  if (resend) {
    await resend.emails.send({ from: env.EMAIL_FROM, to, subject, text, html: html(code) });
  } else if (smtp) {
    await smtp.sendMail({ from: env.EMAIL_FROM, to, subject, text, html: html(code) });
  } else {
    console.log(`[email:dev] ${to} -> código ${code}`);
  }
}
