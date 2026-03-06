/**
 * certificate.js
 *
 * Flow:
 *  1. If ?name= is already in the URL → skip prompt, reveal certificate immediately.
 *  2. If ?name= is absent → show prompt overlay, wait for form submission.
 *  3. On submission → update URL silently, populate name, reveal certificate, generate QR.
 *
 * Other supported query params:
 *   ?course=   ?date=YYYY-MM-DD   ?signer=
 */

// ── Parse query string ─────────────────────────────────────────
const params = new URLSearchParams(window.location.search);

const course = params.get('course') || 'Vibe Coding Fundamentals';
const date   = params.get('date')   || new Date().toISOString().slice(0, 10);
const signer = params.get('signer') || 'Stas Isakov';

// ── Populate non-name fields immediately (no prompt needed) ────
document.getElementById('course').textContent   = course;
document.getElementById('sig-name').textContent = signer;

// Format date — split manually to avoid UTC midnight off-by-one bug
const [y, m, d] = date.split('-').map(Number);
const formatted = new Date(y, m - 1, d)
  .toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const timeEl = document.getElementById('date');
timeEl.textContent = formatted;
timeEl.setAttribute('datetime', date);

// ── Prompt vs. direct reveal ───────────────────────────────────
const existingName = params.get('name');
const overlay      = document.getElementById('name-prompt');

if (existingName) {
  // Name already in URL — remove overlay and show certificate
  overlay.remove();
  revealCertificate(existingName);
  window.addEventListener('load', generateQR, { once: true });
} else {
  // Show prompt — wait for form submission
  const form  = document.getElementById('name-form');
  const input = document.getElementById('name-input');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const enteredName = input.value.trim() || 'Valued Graduate';

    // Update URL silently so the link becomes shareable
    const updated = new URLSearchParams(window.location.search);
    updated.set('name', enteredName);
    history.replaceState(null, '', '?' + updated.toString());

    // Dismiss overlay (CSS transition handles the fade)
    overlay.classList.add('dismissed');
    setTimeout(() => overlay.remove(), 480);

    // Reveal the certificate
    revealCertificate(enteredName);
    generateQR();
  });
}

// ── Reveal certificate ─────────────────────────────────────────
function revealCertificate(recipientName) {
  document.getElementById('recipient').textContent = recipientName;
  document.title = `Certificate — ${recipientName} — ${course}`;
  // Trigger the fade-in animation (class defined in CSS)
  document.querySelector('.certificate').classList.add('animate-in');
}

// ── QR code generation ─────────────────────────────────────────
// Called either on window.load (when name was pre-supplied) or
// directly after form submission (qrcode.js is guaranteed loaded by then).
function generateQR() {
  const container = document.getElementById('qr-container');

  // Clear any previously rendered QR or placeholder
  const prev = container.querySelector('canvas, img, .qr-placeholder');
  if (prev) prev.remove();

  if (typeof QRCode === 'undefined') {
    // CDN unavailable — render a styled placeholder
    const ph = document.createElement('div');
    ph.className = 'qr-placeholder';
    ph.setAttribute('aria-label', 'QR code unavailable offline');
    container.prepend(ph);
    return;
  }

  new QRCode(container, {
    text:         window.location.href,  // encodes the full shareable URL
    width:        80,
    height:       80,
    colorDark:    '#3b2a1a',             // --parchment-ink
    colorLight:   '#f5e6c8',             // --parchment-bg
    correctLevel: QRCode.CorrectLevel.M
  });

  // qrcode.js appends the canvas after existing children; move it before the label
  const qrEl = container.querySelector('canvas, img');
  if (qrEl) container.prepend(qrEl);
}
