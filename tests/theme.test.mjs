import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test, { describe } from "node:test";

const ROOT = process.cwd();
const BASE_URL = process.env.MEETMIND_TEST_URL || "http://127.0.0.1:5173";

function readRel(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function collectFrontendFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "server" || entry.name === "node_modules") continue;
      collectFrontendFiles(full, out);
    } else if (/\.(ts|tsx|css|svg|html)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("MeetMind AI — Dual Global Theme System (White & Sky Blue + Black & White) & Zero-Gold Verification", () => {
  test("enforces White & Sky Blue as default theme, Black & White as alternative, and maps legacy preferences safely", () => {
    const src = readRel("src/lib/theme.ts");
    assert.match(src, /export const DEFAULT_THEME:\s*ThemeId\s*=\s*"sky-blue"/);
    assert.match(src, /id:\s*"sky-blue"/);
    assert.match(src, /id:\s*"black-white"/);
    assert.match(src, /label:\s*"White & Sky Blue"/);
    assert.match(src, /label:\s*"Black & White"/);
    assert.doesNotMatch(src, /label:\s*"Black & Gold"/);
    assert.doesNotMatch(src, /#D4AF37|#F5D77F|#FFD700/i);
    assert.match(src, /export function normalizeTheme/);
  });

  test("defines exact White & Sky Blue (#57AED1) and Black & White (#090B0E) CSS tokens with zero gold", () => {
    const css = readRel("src/styles.css");
    // White & Sky Blue tokens
    assert.match(css, /--bg-primary:\s*#ffffff/i);
    assert.match(css, /--bg-secondary:\s*#f5fafc/i);
    assert.match(css, /--surface:\s*#ffffff/i);
    assert.match(css, /--primary:\s*#57aed1/i);
    assert.match(css, /--primary-hover:\s*#439bc0/i);
    assert.match(css, /--primary-active:\s*#368bb0/i);
    assert.match(css, /--sky-soft:\s*#e5f3f9/i);
    assert.match(css, /--sky-light:\s*#d5ecf6/i);
    assert.match(css, /--sky-border:\s*#b9ddec/i);
    assert.match(css, /--text-primary:\s*#17212b/i);
    assert.match(css, /--text-secondary:\s*#637783/i);
    assert.match(css, /--text-muted:\s*#8999a4/i);
    assert.match(css, /--border:\s*#dcebf1/i);

    // Black & White tokens
    assert.match(css, /html\[data-theme="black-white"\]/);
    assert.match(css, /--bg-primary:\s*#090b0e/i);
    assert.match(css, /--bg-secondary:\s*#11151a/i);
    assert.match(css, /--surface:\s*#171d23/i);
    assert.match(css, /--surface-elevated:\s*#202830/i);
    assert.match(css, /--text-secondary:\s*#c4cdd5/i);
    assert.match(css, /--text-muted:\s*#8995a0/i);
    assert.match(css, /--border:\s*#303b45/i);

    // Atomic orbital keyframes & reduced motion
    assert.match(css, /@keyframes mm-orbit-spin/);
    assert.match(css, /prefers-reduced-motion:\s*reduce/);

    assert.doesNotMatch(css, /data-theme="black-gold"/);
    assert.doesNotMatch(css, /#d4af37|#b8952b|#e6c869|#c9a227|#f1c40f|#ffd700|#daa520|#cfb53b/i);
  });

  test("contains ZERO gold, yellow, amber, orange, purple, or pink decorative colors anywhere in frontend code or favicon", () => {
    const files = [
      ...collectFrontendFiles(path.join(ROOT, "src")),
      path.join(ROOT, "public", "favicon.svg"),
    ];
    const forbiddenPattern =
      /#(?:D4AF37|B8952B|E6C869|C9A227|F1C40F|FFD700|DAA520|CFB53B|F5D77F|F59E0B|FBBF24|FEF08A|B8860B|FFE58F|FDE68A|FFF3B0|D97706|B45309)\b|\b(?:amber|yellow|orange|purple|violet|pink)-\d{2,3}\b|rgba\(\s*212\s*,\s*175\s*,\s*55/i;

    const offenders = [];
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      const match = text.match(forbiddenPattern);
      if (match) {
        offenders.push(`${path.relative(ROOT, file)} matched "${match[0]}"`);
      }
    }
    assert.deepEqual(
      offenders,
      [],
      `Forbidden gold/off-brand colors found:\n${offenders.join("\n")}`,
    );
  });

  test("serves synchronous zero-FOUC dual-theme init script in SSR HTML", async () => {
    const res = await fetch(`${BASE_URL}/login`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /meetmind-theme-v4/);
    assert.match(html, /sky-blue/);
    assert.match(html, /black-white/);
    assert.match(html, /dataset\.theme/);
    assert.match(html, /theme-color" content="#FFFFFF"/i);
  });

  test("exposes accessible Theme Selector (White & Sky Blue, Black & White) in Navbar, Settings, and Command Palette", () => {
    const switcher = readRel("src/components/topbar/theme-toggle.tsx");
    assert.match(switcher, /role="menu"/);
    assert.match(switcher, /role="menuitemradio"/);
    assert.match(switcher, /aria-checked/);
    assert.match(switcher, /THEME_OPTIONS/);
    assert.doesNotMatch(switcher, /amber-|Black & Gold/);

    const settings = readRel("src/views/settings-view.tsx");
    assert.match(settings, /THEME_OPTIONS/);
    assert.match(settings, /data-settings-theme/);
    assert.match(settings, /aria-pressed/);

    const cmd = readRel("src/components/command/command-palette.tsx");
    assert.match(cmd, /White &amp; Sky Blue/);
    assert.match(cmd, /Black &amp; White/);
    assert.doesNotMatch(cmd, /Black &amp; Gold|#D4AF37/i);

    const micCore = readRel("src/components/dashboard/central-mic-core.tsx");
    assert.match(micCore, /mm-speech-core/);
    assert.match(micCore, /mm-orbit-rotor/);
    assert.match(micCore, /--speech-core-bg/);
  });
});
