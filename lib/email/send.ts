import "server-only";
import type { EmailContent } from "./templates";

type Message = EmailContent & {
  fromName: string;
  to: string[];
  replyTo?: string;
};

// sends one email through Resend's HTTP API; throws with a short reason on failure
export async function sendEmail(message: Message): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) throw new Error("Email is not set up");
  if (message.to.length === 0) throw new Error("No address to send to");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${message.fromName.replace(/[<>"\r\n]/g, "")} <${from}>`,
      to: message.to,
      reply_to: message.replyTo,
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    throw new Error(`Resend answered ${response.status}: ${detail}`);
  }
}
