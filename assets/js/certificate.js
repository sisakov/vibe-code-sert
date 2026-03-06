/**
 * certificate.js
 * Populates certificate fields from URL query parameters and
 * generates a QR code linking back to this certificate URL.
 *
 * Supported parameters:
 *   ?name=Alice%20Smith
 *   ?course=Advanced%20Vibe%20Coding
 *   ?date=2026-03-05          (YYYY-MM-DD)
 *   ?signer=Stas%20Isakov
 *
 * Both scripts are loaded with `defer`, so the DOM is fully parsed
 * by the time this code runs. The QR code is generated on the
 * `window.load` event to ensure qrcode.js (also deferred) has
 * executed first.
 */

// ── 1. Parse query string ──────────────────────────────────────
const params = new URLSearchParams(window.location.search);

const name   = params.get('name')   || '[Recipient Name]';
const course = params.get('course') || 'Vibe Coding Fundamentals';
const date   = params.get('date')   || new Date().toISOString().slice(0, 10);
const signer = params.get('signer') || 'Stas Isakov';

// ── 2. Populate DOM fields ─────────────────────────────────────
document.getElementById('recipient').textContent = name;
document.getElementById('course').textContent    = course;
document.getElementById('sig-name').textContent  = signer;

// ── 3. Format date (avoid UTC midnight off-by-one bug) ─────────
//
// `new Date('2026-03-05')` is parsed as UTC midnight, which can
// resolve to the previous day in negative UTC-offset timezones.
// Splitting into parts and using the local-time constructor avoids this.
const parts = date.split('-').map(Number);
const [y, m, d] = parts;
const formatted = new Date(y, m - 1, d)
  .toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

const timeEl = document.getElementById('date');
timeEl.textContent = formatted;
timeEl.setAttribute('datetime', date);

// ── 4. Update page title ───────────────────────────────────────
document.title = `Certificate — ${name} — ${course}`;

// ── 5. Generate QR code ────────────────────────────────────────
//
// Uses qrcode.js (loaded via CDN before this script in source order,
// both deferred). The QR encodes the full canonical URL of this
// certificate so a printed QR code links back to the live version.
//
// Falls back to a styled placeholder div if the CDN fails to load.
window.addEventListener('load', function generateQR() {
  const container = document.getElementById('qr-container');

  if (typeof QRCode === 'undefined') {
    // CDN unavailable — render a graceful placeholder
    const placeholder = document.createElement('div');
    placeholder.className = 'qr-placeholder';
    placeholder.setAttribute('aria-label', 'QR code unavailable offline');
    container.prepend(placeholder);
    return;
  }

  // The QR encodes the full URL including all query params
  const shareURL = window.location.href;

  new QRCode(container, {
    text:         shareURL,
    width:        80,
    height:       80,
    colorDark:    '#3b2a1a',   // --parchment-ink (sepia)
    colorLight:   '#f5e6c8',   // --parchment-bg  (cream)
    correctLevel: QRCode.CorrectLevel.M
  });

  // qrcode.js appends the canvas/img *after* existing children.
  // Move it before the label so the visual order is: QR → label.
  const qrEl = container.querySelector('canvas, img');
  if (qrEl) container.prepend(qrEl);
});
