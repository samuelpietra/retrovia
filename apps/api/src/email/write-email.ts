import { brand, type Locale } from '@retrovia/shared';
import type { Email } from './email.service.js';

export interface EmailTexts {
  subject: string;
  body: string;
  action: string;
  note: string;
}

/** Email apps don't load our stylesheet, so the colors of DESIGN.md are repeated here. */
const STYLE = `
  :root { color-scheme: light dark; }
  body { margin: 0; padding: 32px 16px; background: #eef1f0; color: #14191a; font: 17px/1.45 Overpass, Helvetica, Arial, sans-serif; }
  .card { max-width: 480px; margin: auto; padding: 28px 24px; border-radius: 8px; background: #ffffff; }
  .brand { display: inline-block; padding: 7px 12px; border-radius: 6px; background: #00704f; color: #ffffff; font-weight: 800; box-shadow: inset 0 0 0 3px #00704f, inset 0 0 0 4px #ffffff; }
  .action { display: block; margin: 24px 0; padding: 15px; border-radius: 6px; background: #f2b61f; color: #14191a; font-size: 19px; font-weight: 800; text-align: center; text-decoration: none; }
  .note { margin: 0; color: #55605c; font-size: 15px; }
  @media (prefers-color-scheme: dark) {
    body { background: #111618; color: #f1f4f2; }
    .card { background: #1d2426; }
    .note { color: #a5b0ac; }
  }
`;

function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');
}

export function writeEmail(
  locale: Locale,
  { subject, body, action, note }: EmailTexts,
  link: URL,
): Email {
  return {
    subject,
    text: `${body}\n\n${action}: ${link.href}\n\n${note}\n`,
    html: `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(subject)}</title>
<style>${STYLE}</style>
</head>
<body>
<div class="card">
<span class="brand">${brand.name}</span>
<p>${escapeHtml(body)}</p>
<a class="action" href="${escapeHtml(link.href)}">${escapeHtml(action)}</a>
<p class="note">${escapeHtml(note)}</p>
</div>
</body>
</html>
`,
  };
}
