import type { Env } from "./env";
import { adminEmails, escapeHtml } from "./lib/util";

// Brand colours from the logo: purple HUM, pink DUM.
const PURPLE = "#7B3FE4";
const PINK = "#E83E8C";

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f6f3fb;font-family:Rubik,Segoe UI,Arial,sans-serif;color:#2a2340">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#fff;border-radius:20px;padding:32px">
<tr><td style="font-size:28px;font-weight:700;letter-spacing:1px"><span style="color:${PURPLE}">HUM</span><span style="color:${PINK}">DUM</span></td></tr>
<tr><td style="padding-top:20px;font-size:20px;font-weight:700">${escapeHtml(title)}</td></tr>
<tr><td style="padding-top:12px;font-size:15px;line-height:1.55">${bodyHtml}</td></tr>
</table>
<p style="font-size:12px;color:#8a83a0;max-width:480px">You got this because someone used this address on Humdum's invite-only test. If that wasn't you, ignore this email.</p>
</td></tr></table></body></html>`;
}

function button(url: string, label: string): string {
  return `<p style="padding:20px 0"><a href="${escapeHtml(url)}" style="background:linear-gradient(90deg,${PURPLE},${PINK});color:#fff;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:700;display:inline-block">${escapeHtml(label)}</a></p>
<p style="font-size:12px;color:#8a83a0;word-break:break-all">Or paste this link: ${escapeHtml(url)}</p>`;
}

async function send(env: Env, to: string, subject: string, html: string, text: string) {
  if (env.DEV_LOG_EMAIL === "1") {
    console.log(`[dev email] to=${to} subject=${subject}\n${text}`);
    return;
  }
  await env.EMAIL.send({
    from: { email: env.MAIL_FROM, name: env.MAIL_FROM_NAME },
    to,
    subject,
    html,
    text,
  });
}

export async function sendMagicLinkEmail(env: Env, to: string, url: string) {
  const html = layout(
    "Your sign-in link",
    `Tap the button to sign in to Humdum. The link works once and expires in 15 minutes.${button(url, "Sign in")}`,
  );
  const text = `Sign in to Humdum (works once, expires in 15 minutes):\n${url}`;
  await send(env, to, "Your Humdum sign-in link", html, text);
}

export async function sendPartnerInviteEmail(env: Env, to: string, inviterName: string, url: string) {
  const who = escapeHtml(inviterName);
  const html = layout(
    `${who} wants you on Humdum`,
    `${who} has started your shared space on Humdum and is waiting for you. The invite works once and expires in 7 days.${button(url, "Join " + inviterName)}`,
  );
  const text = `${inviterName} invited you to Humdum (works once, expires in 7 days):\n${url}`;
  await send(env, to, `${inviterName} invited you to Humdum`, html, text);
}

/** A plain note to whoever runs Humdum. Never put people's content in it. */
export async function sendAdminEmail(env: Env, subject: string, lines: string[]) {
  const url = `${env.APP_URL}/admin`;
  const html = layout(subject, lines.map((l) => `<p style="margin:0 0 10px">${escapeHtml(l)}</p>`).join("") + button(url, "Open the admin page"));
  for (const to of adminEmails(env.ADMIN_EMAILS)) await send(env, to, subject, html, `${lines.join("\n")}\n${url}`);
}
