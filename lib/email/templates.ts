export type EmailContent = { subject: string; html: string; text: string };

export type LeadEmailData = {
  dealerName: string;
  typeLabel: string;
  name: string;
  fields: Array<[label: string, value: string]>;
  adminUrl: string;
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// email subjects are one line; this stops a header from being injected
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

// the email the dealer gets for a new lead: every field and a link to it in admin
export function dealerLeadEmail(data: LeadEmailData): EmailContent {
  const rows = data.fields
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#555;vertical-align:top">${escapeHtml(label)}</td><td style="padding:4px 0;white-space:pre-line">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  return {
    subject: oneLine(`New ${data.typeLabel} lead: ${data.name}`),
    html: `<h2>New ${escapeHtml(data.typeLabel)} lead</h2><table>${rows}</table><p><a href="${escapeHtml(data.adminUrl)}">Open this lead in your admin</a></p>`,
    text: [
      `New ${data.typeLabel} lead`,
      ...data.fields.map(([label, value]) => `${label}: ${value}`),
      `Open this lead: ${data.adminUrl}`,
    ].join("\n"),
  };
}

// the short confirmation the shopper gets
export function shopperConfirmationEmail(
  dealerName: string,
  shopperName: string,
  dealerPhone: string | null,
): EmailContent {
  const call = dealerPhone
    ? ` If it is urgent, call us at ${dealerPhone}.`
    : "";
  const body = `Thank you for contacting ${dealerName}. We received your request and will get back to you soon.${call}`;
  return {
    subject: oneLine(`We received your request | ${dealerName}`),
    html: `<p>Hi ${escapeHtml(shopperName)},</p><p>${escapeHtml(body)}</p><p>${escapeHtml(dealerName)}</p>`,
    text: `Hi ${shopperName},\n\n${body}\n\n${dealerName}`,
  };
}

// the email an invited team member gets: one link, and how long it works
export function inviteEmail(
  dealerName: string,
  link: string,
  days: number,
): EmailContent {
  const intro = `You were invited to manage the website of ${dealerName}.`;
  const rest = `Open the link to choose your password. It works once, for ${days} days. If you did not expect this, you can ignore this email.`;
  return {
    subject: oneLine(`You are invited to ${dealerName}`),
    html: `<p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(link)}">Accept the invitation</a></p><p>${escapeHtml(rest)}</p>`,
    text: [intro, `Accept the invitation: ${link}`, rest].join("\n\n"),
  };
}
