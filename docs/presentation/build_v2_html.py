#!/usr/bin/env python3
"""
Semantra v2.0 — Standalone Interactive HTML Presentation Generator

Zero external dependencies (Python standard library only).
Parses:
  - TRACK_A_USER_MECHANISM_SLIDES.md
  - TRACK_B_TECHNICAL_ARCHITECTURE_SLIDES.md
  - SPEAKER_NOTES_AND_QA.md

Outputs self-contained, offline-ready Warm Stone interactive slide decks:
  - docs/presentation/out/Semantra_v2_Track_A_User_Mechanism.html
  - docs/presentation/out/Semantra_v2_Track_B_Technical_Architecture.html
  - docs/presentation/out/index.html (launcher)

Features inside each deck:
  - 16:9 Warm Stone editorial canvas with crisp dark surround
  - Keyboard navigation (Arrow keys / Space / Home / End)
  - Embedded Speaker Notes drawer (N)
  - Embedded Tough Q&A Defense modal (Q)
  - Slide Overview Grid (G)
  - Fullscreen toggle (F)
  - Print / Export to 16:9 PDF (@media print)
  - Custom visuals (Confidence Gauge on Track A S4, 10-Signal Bar Chart on Track A S5)

Usage:
    python3 docs/presentation/build_v2_html.py
"""

from __future__ import annotations

import html
import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Tuple

BASE_DIR = Path(__file__).resolve().parent
OUT_DIR = BASE_DIR / "out"


@dataclass
class SlideSpec:
    slide_id: str
    section: str
    title: str
    badge: str = ""
    bullets: List[Tuple[int, str]] = field(default_factory=list)
    code_blocks: List[str] = field(default_factory=list)
    table_rows: List[List[str]] = field(default_factory=list)
    notes: str = ""


def format_inline_md(raw: str) -> str:
    """Safely escapes HTML first, then applies minimal inline markdown formatting."""
    s = html.escape(raw.strip(), quote=True)
    # Inline code
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    # Bold
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    # Italic
    s = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", s)
    return s


def parse_speaker_notes_and_qa(notes_path: Path) -> Tuple[Dict[str, Dict[str, str]], List[Tuple[str, str]]]:
    text = notes_path.read_text(encoding="utf-8")
    notes: Dict[str, Dict[str, str]] = {"A": {}, "B": {}}
    qa_items: List[Tuple[str, str]] = []
    mode = None

    for line in text.splitlines():
        if line.startswith("## Track A Speaker Notes"):
            mode = "A"
            continue
        if line.startswith("## Track B Speaker Notes"):
            mode = "B"
            continue
        if line.startswith("## Tough Q&A"):
            mode = "QA"
            continue
        if mode in ("A", "B"):
            m = re.match(r"^- \*\*(Slide\s+\d+|Appendix\s+[A-Z])\s*\([^)]*\):\*\*\s*(.+)$", line)
            if m:
                key = re.sub(r"\s+", " ", m.group(1)).strip()
                notes[mode][key] = m.group(2).strip()
        elif mode == "QA" and line.startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 2 and cells[0] != "Likely Question" and not all(set(c) <= {"-", ":", " "} for c in cells):
                qa_items.append((cells[0], cells[1]))

    return notes, qa_items


def parse_slides_markdown(md_path: Path) -> List[SlideSpec]:
    text = md_path.read_text(encoding="utf-8")
    slides: List[SlideSpec] = []
    current_section = ""
    current: SlideSpec | None = None
    in_code = False
    code_buf: List[str] = []

    for raw_line in text.splitlines():
        line = raw_line.rstrip()

        if line.startswith("```"):
            if in_code:
                if current is not None:
                    current.code_blocks.append("\n".join(code_buf))
                code_buf = []
                in_code = False
            else:
                in_code = True
            continue

        if in_code:
            code_buf.append(line)
            continue

        if line.startswith("## "):
            current_section = re.sub(r"\s*\([^)]*min\)\s*$", "", line[3:].strip())
            continue

        hm = re.match(r"^###\s+(Slide\s+\d+|Appendix\s+[A-Z])\s+[—-]\s+(.+)$", line)
        if hm:
            if current is not None:
                slides.append(current)
            slide_id = re.sub(r"\s+", " ", hm.group(1)).strip()
            title = hm.group(2).strip()
            current = SlideSpec(slide_id=slide_id, section=current_section, title=title)
            continue

        if current is None or line.strip() == "---":
            continue

        if line.startswith("- **Tier Badge:**"):
            current.badge = line.split("**Tier Badge:**", 1)[1].strip()
            continue

        if line.startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if all(set(c) <= {"-", ":", " "} for c in cells):
                continue
            current.table_rows.append(cells)
            continue

        bm = re.match(r"^(\s*)(?:[-*]|\d+\.)\s+(.+)$", line)
        if bm:
            indent = len(bm.group(1))
            level = 1 if indent >= 2 else 0
            current.bullets.append((level, bm.group(2).strip()))

    if current is not None:
        slides.append(current)
    return slides


def badge_html(badge_text: str) -> str:
    if not badge_text:
        return ""
    clean = re.sub(r"[`\[\]]", "", badge_text).strip()
    upper = clean.upper()
    chips = []
    for part in re.split(r"\s*[+·/]\s*", clean):
        p = part.strip()
        if not p:
            continue
        pu = p.upper()
        if "SIMULATION" in pu:
            cls = "badge badge-sim"
        elif "REFERENCE" in pu or "BLUEPRINT" in pu or "CONCEPTUAL" in pu:
            cls = "badge badge-ref"
        else:
            cls = "badge badge-live"
        chips.append(f'<span class="{cls}">{html.escape(p)}</span>')
    if not chips:
        return f'<span class="badge badge-live">{html.escape(upper)}</span>'
    return '<div class="badge-group">' + "".join(chips) + "</div>"


def render_confidence_gauge() -> str:
    return """
    <div class="visual-card gauge-card">
      <div class="visual-label">HEURISTIC CONFIDENCE BANDS (0.00 – 1.00)</div>
      <div class="gauge-bar">
        <div class="gauge-seg gauge-low">
          <span class="seg-range">&lt; 0.60</span>
          <span class="seg-title">Low</span>
          <span class="seg-desc">Manual decision or Canonical Gap</span>
        </div>
        <div class="gauge-seg gauge-med">
          <span class="seg-range">0.60 – 0.84</span>
          <span class="seg-title">Medium</span>
          <span class="seg-desc">Inspect signals &amp; sample values</span>
        </div>
        <div class="gauge-seg gauge-high">
          <span class="seg-range">&gt;= 0.85</span>
          <span class="seg-title">High</span>
          <span class="seg-desc">Fast-track review / auto-accept policy</span>
        </div>
      </div>
      <div class="gauge-axis">
        <span>0.00</span><span>0.60</span><span>0.85</span><span>1.00</span>
      </div>
    </div>
    """


def render_signal_chart() -> str:
    signals = [
        ("name (Lexical)", 0.20, "#047857"),
        ("pattern (Regex/Format)", 0.20, "#047857"),
        ("statistical (Distributions)", 0.15, "#334155"),
        ("semantic (Tokens)", 0.12, "#0f766e"),
        ("embedding (Vector)", 0.12, "#0f766e"),
        ("knowledge (Aliases)", 0.10, "#4338ca"),
        ("overlap (Value Set)", 0.10, "#334155"),
        ("correction (Human Prior)", 0.10, "#b45309"),
        ("canonical (Glossary Lock)", 0.05, "#059669"),
        ("llm (Bounded Tie-Break)", 0.05, "#64748b"),
    ]
    rows = []
    for label, weight, color in signals:
        pct = int((weight / 0.25) * 100)
        rows.append(
            f'<div class="sig-row">'
            f'  <span class="sig-name">{html.escape(label)}</span>'
            f'  <div class="sig-track"><div class="sig-fill" style="width:{pct}%;background:{color};"></div></div>'
            f'  <span class="sig-val">{weight:.2f}</span>'
            f'</div>'
        )
    return (
        '<div class="visual-card chart-card">'
        '  <div class="visual-label">BALANCED PROFILE WEIGHTS (LLM = 0.00 IN ALL 4 OTHER PROFILES)</div>'
        + "".join(rows)
        + '</div>'
    )


def render_table(rows: List[List[str]]) -> str:
    if not rows:
        return ""
    header = rows[0]
    body = rows[1:]
    th = "".join(f"<th>{format_inline_md(c)}</th>" for c in header)
    trs = []
    for row in body:
        tds = "".join(f"<td>{format_inline_md(c)}</td>" for c in row)
        trs.append(f"<tr>{tds}</tr>")
    dense = " table-dense" if len(body) >= 7 else ""
    return f'<div class="table-wrap"><table class="deck-table{dense}"><thead><tr>{th}</tr></thead><tbody>{"".join(trs)}</tbody></table></div>'


def render_bullets(bullets: List[Tuple[int, str]], compact: bool = False) -> str:
    if not bullets:
        return ""
    cls = "bullet-card bullet-compact" if compact else "bullet-card"
    items = []
    for level, text in bullets:
        lcls = "b-sub" if level >= 1 else "b-main"
        items.append(f'<li class="{lcls}">{format_inline_md(text)}</li>')
    return f'<div class="{cls}"><ul>{"".join(items)}</ul></div>'


def render_code(code: str) -> str:
    return f'<div class="diagram-card"><pre>{html.escape(code)}</pre></div>'


def render_slide_body(spec: SlideSpec, track_key: str) -> str:
    # Custom signature visuals on Track A Slides 4 and 5
    if track_key == "A" and spec.slide_id == "Slide 4":
        return f'<div class="layout-stack">{render_confidence_gauge()}{render_bullets(spec.bullets, compact=True)}</div>'
    if track_key == "A" and spec.slide_id == "Slide 5":
        return f'<div class="layout-split">{render_signal_chart()}{render_table(spec.table_rows)}</div>'

    has_table = bool(spec.table_rows)
    has_code = bool(spec.code_blocks)
    has_bullets = bool(spec.bullets)

    if has_table and has_bullets:
        return f'<div class="layout-stack">{render_table(spec.table_rows)}{render_bullets(spec.bullets, compact=True)}</div>'
    if has_table:
        return f'<div class="layout-single">{render_table(spec.table_rows)}</div>'
    if has_code and has_bullets:
        return f'<div class="layout-stack">{render_code(spec.code_blocks[0])}{render_bullets(spec.bullets, compact=True)}</div>'
    if has_code:
        return f'<div class="layout-single">{render_code(spec.code_blocks[0])}</div>'
    return f'<div class="layout-single">{render_bullets(spec.bullets, compact=False)}</div>'


CSS = """
:root {
  --stone-bg: #F5F2EC;
  --stone-card: #FFFDFA;
  --stone-alt: #EFECE4;
  --stone-border: #D6D3C9;
  --ink: #1C1917;
  --ink-muted: #57534E;
  --slate: #334155;
  --emerald: #047857;
  --emerald-bg: #ECFDF5;
  --indigo: #4338CA;
  --indigo-bg: #EEF2FF;
  --amber: #B45309;
  --amber-bg: #FFFBEB;
  --dark-panel: #1E293B;
  --surround: #23201D;
  --font-sans: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Code", "Consolas", ui-monospace, monospace;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  height: 100%;
  background: var(--surround);
  color: var(--ink);
  font-family: var(--font-sans);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

.app-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
}

.stage-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px 24px 10px;
  min-height: 0;
  overflow: hidden;
}

.slide-deck {
  position: relative;
  width: min(100%, calc((100vh - 96px) * 16 / 9));
  aspect-ratio: 16 / 9;
  max-height: calc(100vh - 96px);
  box-shadow: 0 28px 64px rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  overflow: hidden;
  background: var(--stone-bg);
}

.slide {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  background: var(--stone-bg);
  padding: 28px 44px 36px;
}

.slide.active { display: flex; }

.slide-accent {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 6px;
  background: var(--track-accent);
}

/* Cover slide */
.slide-cover {
  background: linear-gradient(135deg, #1C1917 0%, #292524 62%, #1E293B 100%);
  color: #F5F2EC;
  justify-content: center;
  padding: 64px 72px;
}

.slide-cover .cover-stripe {
  position: absolute;
  top: 0; bottom: 0; left: 0;
  width: 14px;
  background: var(--track-accent);
}

.cover-kicker {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #A8A29E;
  margin-bottom: 18px;
}

.cover-title {
  font-size: clamp(34px, 4.2vw, 56px);
  line-height: 1.08;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: #FFFDFA;
  margin-bottom: 20px;
}

.cover-sub {
  font-size: clamp(15px, 1.55vw, 20px);
  line-height: 1.48;
  color: #D6D3C9;
  max-width: 820px;
  margin-bottom: 34px;
}

.cover-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.cover-chip {
  font-family: var(--font-mono);
  font-size: 11px;
  padding: 7px 13px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #E7E5E4;
}

/* Header */
.slide-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
}

.slide-kicker {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.badge-group { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }

.badge {
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  padding: 3px 9px;
  border-radius: 5px;
  border: 1px solid transparent;
  white-space: nowrap;
}

.badge-live { color: var(--emerald); background: var(--emerald-bg); border-color: #6EE7B7; }
.badge-sim { color: var(--indigo); background: var(--indigo-bg); border-color: #A5B4FC; }
.badge-ref { color: var(--amber); background: var(--amber-bg); border-color: #FCD34D; }

.slide-title {
  font-size: clamp(20px, 2.2vw, 29px);
  line-height: 1.18;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
  padding-bottom: 12px;
  border-bottom: 1.5px solid var(--stone-border);
  margin-bottom: 16px;
}

.slide-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.layout-single {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.layout-stack {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
}

.layout-split {
  flex: 1;
  display: grid;
  grid-template-columns: 0.92fr 1.08fr;
  gap: 16px;
  min-height: 0;
  align-items: stretch;
}

/* Cards */
.bullet-card {
  background: var(--stone-card);
  border: 1px solid var(--stone-border);
  border-radius: 10px;
  padding: 20px 26px;
  overflow-y: auto;
  flex: 1;
}

.bullet-compact {
  padding: 13px 22px;
  flex: 0 1 auto;
}

.bullet-card ul { list-style: none; }

.bullet-card li {
  position: relative;
  padding-left: 18px;
  font-size: clamp(12.5px, 1.18vw, 15.5px);
  line-height: 1.46;
  color: var(--ink);
  margin-bottom: 9px;
}

.bullet-compact li {
  font-size: clamp(11.2px, 0.98vw, 13px);
  line-height: 1.4;
  margin-bottom: 5px;
}

.bullet-card li::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0.56em;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--track-accent);
}

.bullet-card li.b-sub {
  margin-left: 22px;
  font-size: clamp(11.2px, 1vw, 13.5px);
  color: var(--ink-muted);
  margin-bottom: 6px;
}

.bullet-card li.b-sub::before {
  background: transparent;
  border: 1.5px solid var(--slate);
  width: 5px;
  height: 5px;
}

.bullet-card code, .deck-table code, .qa-item code {
  font-family: var(--font-mono);
  font-size: 0.88em;
  background: #ECE8DF;
  color: #1E293B;
  padding: 1px 5px;
  border-radius: 4px;
}

/* Diagrams */
.diagram-card {
  background: var(--dark-panel);
  border-radius: 10px;
  padding: 18px 22px;
  overflow: auto;
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.diagram-card pre {
  font-family: var(--font-mono);
  font-size: clamp(9px, 0.88vw, 12px);
  line-height: 1.38;
  color: #E2E8F0;
  white-space: pre;
}

/* Tables */
.table-wrap {
  background: var(--stone-card);
  border: 1px solid var(--stone-border);
  border-radius: 10px;
  overflow: auto;
  flex: 1 1 auto;
}

.deck-table {
  width: 100%;
  border-collapse: collapse;
  font-size: clamp(10.5px, 0.96vw, 12.8px);
}

.deck-table.table-dense {
  font-size: clamp(9.5px, 0.84vw, 11.4px);
}

.deck-table th {
  background: var(--slate);
  color: #FFFFFF;
  font-weight: 700;
  text-align: left;
  padding: 9px 12px;
  position: sticky;
  top: 0;
  letter-spacing: 0.02em;
}

.deck-table td {
  padding: 7.5px 12px;
  border-bottom: 1px solid #E7E3DA;
  line-height: 1.36;
  vertical-align: top;
}

.deck-table tr:nth-child(even) td { background: var(--stone-alt); }
.deck-table td:first-child { font-weight: 600; color: var(--ink); }

/* Custom Visuals */
.visual-card {
  background: var(--stone-card);
  border: 1px solid var(--stone-border);
  border-radius: 10px;
  padding: 16px 20px;
}

.visual-label {
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.09em;
  color: var(--ink-muted);
  margin-bottom: 12px;
}

.gauge-bar {
  display: grid;
  grid-template-columns: 60fr 25fr 15fr;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--stone-border);
}

.gauge-seg {
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.gauge-low { background: #FFF1F2; color: #9F1239; border-right: 2px dashed #E11D48; }
.gauge-med { background: #FFFBEB; color: #92400E; border-right: 2px dashed #D97706; }
.gauge-high { background: #ECFDF5; color: #065F46; }

.seg-range { font-family: var(--font-mono); font-size: 11px; font-weight: 700; }
.seg-title { font-size: 14px; font-weight: 800; }
.seg-desc { font-size: 10.5px; opacity: 0.9; }

.gauge-axis {
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--ink-muted);
  margin-top: 6px;
}

.chart-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}

.sig-row {
  display: grid;
  grid-template-columns: 160px 1fr 38px;
  align-items: center;
  gap: 8px;
  font-size: 10.8px;
}

.sig-name { font-family: var(--font-mono); color: var(--ink); font-weight: 600; white-space: nowrap; }
.sig-track { height: 11px; background: #EAE6DC; border-radius: 99px; overflow: hidden; }
.sig-fill { height: 100%; border-radius: 99px; }
.sig-val { font-family: var(--font-mono); font-weight: 700; color: var(--slate); text-align: right; }

/* Slide footer */
.slide-footer {
  position: absolute;
  bottom: 11px; left: 44px; right: 44px;
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 9.5px;
  color: var(--ink-muted);
}

.slide-cover .slide-footer { color: #A8A29E; left: 72px; right: 44px; }

/* Bottom Presenter Bar */
.toolbar {
  height: 58px;
  background: #171412;
  border-top: 1px solid #332E2A;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px;
  color: #E7E5E4;
  gap: 12px;
  flex-shrink: 0;
}

.progress-line {
  position: fixed;
  top: 0; left: 0;
  height: 3px;
  background: var(--track-accent);
  transition: width 0.2s ease;
  z-index: 40;
}

.tb-group { display: flex; align-items: center; gap: 8px; }

.tb-btn {
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 600;
  color: #E7E5E4;
  background: #292524;
  border: 1px solid #44403C;
  border-radius: 6px;
  padding: 7px 12px;
  cursor: pointer;
  transition: all 0.15s ease;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tb-btn:hover { background: #3A3531; border-color: #78716C; color: #FFFFFF; }
.tb-btn.active { background: var(--track-accent); border-color: var(--track-accent); color: #FFFFFF; }
.tb-counter { font-family: var(--font-mono); font-size: 12px; color: #A8A29E; min-width: 72px; text-align: center; }

/* Notes drawer */
.notes-drawer {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: 66px;
  width: min(920px, calc(100vw - 40px));
  max-height: 220px;
  overflow-y: auto;
  background: rgba(28, 25, 23, 0.96);
  color: #F5F2EC;
  border: 1px solid #57534E;
  border-radius: 10px;
  padding: 16px 20px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  display: none;
  z-index: 50;
}

.notes-drawer.open { display: block; }
.notes-label { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.1em; color: #A8A29E; text-transform: uppercase; margin-bottom: 6px; }
.notes-text { font-size: 13.5px; line-height: 1.55; color: #F5F2EC; }

/* Modals (Grid & Q&A) */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(12, 10, 9, 0.84);
  display: none;
  align-items: center;
  justify-content: center;
  padding: 28px;
  z-index: 60;
}

.modal-backdrop.open { display: flex; }

.modal-box {
  width: min(1100px, 100%);
  max-height: 86vh;
  background: var(--stone-bg);
  color: var(--ink);
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.5);
}

.modal-head {
  padding: 16px 22px;
  background: var(--ink);
  color: #F5F2EC;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.modal-head h3 { font-size: 15px; font-weight: 700; }

.modal-body {
  padding: 20px 22px;
  overflow-y: auto;
}

.grid-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.grid-tile {
  background: var(--stone-card);
  border: 1.5px solid var(--stone-border);
  border-radius: 8px;
  padding: 12px 14px;
  cursor: pointer;
  text-align: left;
  transition: all 0.14s ease;
}

.grid-tile:hover { border-color: var(--track-accent); transform: translateY(-1px); }
.grid-tile.current { border-color: var(--track-accent); background: #FFFFFF; box-shadow: 0 0 0 2px rgba(4, 120, 87, 0.16); }
.gt-num { font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: var(--ink-muted); margin-bottom: 4px; }
.gt-title { font-size: 12.5px; font-weight: 700; color: var(--ink); line-height: 1.3; }

.qa-item {
  background: var(--stone-card);
  border: 1px solid var(--stone-border);
  border-radius: 8px;
  padding: 13px 16px;
  margin-bottom: 10px;
}
.qa-q { font-size: 13.5px; font-weight: 700; color: var(--ink); margin-bottom: 5px; }
.qa-a { font-size: 12.5px; line-height: 1.5; color: var(--ink-muted); }

/* Print / Export to 16:9 PDF */
@media print {
  @page { size: 13.333in 7.5in; margin: 0; }
  html, body { height: auto; overflow: visible; background: var(--stone-bg); }
  .toolbar, .notes-drawer, .modal-backdrop, .progress-line { display: none !important; }
  .stage-wrap { display: block; padding: 0; }
  .slide-deck { width: 100%; max-height: none; aspect-ratio: auto; box-shadow: none; border-radius: 0; }
  .slide {
    position: relative !important;
    display: flex !important;
    width: 13.333in;
    height: 7.5in;
    page-break-after: always;
    break-after: page;
  }
}
"""

JS = """
(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const counter = document.getElementById('counter');
  const progress = document.getElementById('progress');
  const notesDrawer = document.getElementById('notesDrawer');
  const notesText = document.getElementById('notesText');
  const notesBtn = document.getElementById('btnNotes');
  const gridModal = document.getElementById('gridModal');
  const qaModal = document.getElementById('qaModal');
  const tiles = Array.from(document.querySelectorAll('.grid-tile'));
  let idx = 0;

  function render() {
    slides.forEach((s, i) => s.classList.toggle('active', i === idx));
    tiles.forEach((t, i) => t.classList.toggle('current', i === idx));
    counter.textContent = `${idx + 1} / ${slides.length}`;
    progress.style.width = `${((idx + 1) / slides.length) * 100}%`;
    const note = slides[idx].dataset.note || 'No speaker notes for this slide.';
    notesText.textContent = note;
    history.replaceState(null, '', `#${idx + 1}`);
  }

  function go(n) {
    idx = Math.max(0, Math.min(slides.length - 1, n));
    render();
  }

  function toggleNotes() {
    const open = notesDrawer.classList.toggle('open');
    notesBtn.classList.toggle('active', open);
  }

  function toggleGrid(force) {
    const open = typeof force === 'boolean' ? force : !gridModal.classList.contains('open');
    gridModal.classList.toggle('open', open);
    if (open) qaModal.classList.remove('open');
  }

  function toggleQA(force) {
    const open = typeof force === 'boolean' ? force : !qaModal.classList.contains('open');
    qaModal.classList.toggle('open', open);
    if (open) gridModal.classList.remove('open');
  }

  function toggleFS() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  document.getElementById('btnPrev').addEventListener('click', () => go(idx - 1));
  document.getElementById('btnNext').addEventListener('click', () => go(idx + 1));
  notesBtn.addEventListener('click', toggleNotes);
  document.getElementById('btnGrid').addEventListener('click', () => toggleGrid());
  document.getElementById('btnQA').addEventListener('click', () => toggleQA());
  document.getElementById('btnFS').addEventListener('click', toggleFS);
  document.getElementById('btnPrint').addEventListener('click', () => window.print());
  document.getElementById('closeGrid').addEventListener('click', () => toggleGrid(false));
  document.getElementById('closeQA').addEventListener('click', () => toggleQA(false));
  gridModal.addEventListener('click', (e) => { if (e.target === gridModal) toggleGrid(false); });
  qaModal.addEventListener('click', (e) => { if (e.target === qaModal) toggleQA(false); });

  tiles.forEach((t, i) => t.addEventListener('click', () => { go(i); toggleGrid(false); }));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { toggleGrid(false); toggleQA(false); notesDrawer.classList.remove('open'); notesBtn.classList.remove('active'); return; }
    if (gridModal.classList.contains('open') || qaModal.classList.contains('open')) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(idx + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(idx - 1); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(slides.length - 1);
    else if (e.key.toLowerCase() === 'n') toggleNotes();
    else if (e.key.toLowerCase() === 'g') toggleGrid();
    else if (e.key.toLowerCase() === 'q') toggleQA();
    else if (e.key.toLowerCase() === 'f') toggleFS();
  });

  const hashNum = parseInt(location.hash.replace('#', ''), 10);
  if (!Number.isNaN(hashNum) && hashNum >= 1 && hashNum <= slides.length) idx = hashNum - 1;
  render();
})();
"""


def build_html_deck(
    md_file: str,
    out_file: str,
    track_key: str,
    track_label: str,
    subtitle: str,
    duration_label: str,
    accent_hex: str,
    other_href: str,
    other_label: str,
    notes_map: Dict[str, str],
    qa_items: List[Tuple[str, str]],
) -> Path:
    specs = parse_slides_markdown(BASE_DIR / md_file)
    total = len(specs) + 1
    slides_html: List[str] = []
    grid_tiles: List[str] = []

    # Slide 1: Cover
    cover_note = "Welcome the audience, frame the duration and session focus, and mention that slides alternate concise visuals with live Semantra v2.0 screens."
    slides_html.append(
        f'<section class="slide slide-cover active" data-note="{html.escape(cover_note, quote=True)}">'
        f'  <div class="cover-stripe"></div>'
        f'  <div class="cover-kicker">SEMANTRA v2.0 · ENTERPRISE SEMANTIC INTEGRATION WORKBENCH</div>'
        f'  <h1 class="cover-title">{html.escape(track_label)}</h1>'
        f'  <p class="cover-sub">{html.escape(subtitle)}</p>'
        f'  <div class="cover-meta">'
        f'    <span class="cover-chip">{html.escape(duration_label)}</span>'
        f'    <span class="cover-chip">{len(specs)} Content Slides + Embedded Notes</span>'
        f'    <span class="cover-chip">Shortcuts: ←/→ · N Notes · G Grid · Q Q&amp;A · F Fullscreen</span>'
        f'  </div>'
        f'  <div class="slide-footer"><span>Semantra v2.0 · Warm Stone Edition</span><span>1 / {total}</span></div>'
        f'</section>'
    )
    grid_tiles.append(
        f'<button type="button" class="grid-tile"><div class="gt-num">01 · COVER</div><div class="gt-title">{html.escape(track_label)}</div></button>'
    )

    for i, spec in enumerate(specs, start=2):
        note_text = notes_map.get(spec.slide_id, "")
        body = render_slide_body(spec, track_key)
        slides_html.append(
            f'<section class="slide" data-note="{html.escape(note_text, quote=True)}">'
            f'  <div class="slide-accent"></div>'
            f'  <div class="slide-header">'
            f'    <span class="slide-kicker">{html.escape(spec.section)} · {html.escape(spec.slide_id)}</span>'
            f'    {badge_html(spec.badge)}'
            f'  </div>'
            f'  <h2 class="slide-title">{format_inline_md(spec.title)}</h2>'
            f'  <div class="slide-body">{body}</div>'
            f'  <div class="slide-footer"><span>Semantra v2.0 · {html.escape(track_label)}</span><span>{i} / {total}</span></div>'
            f'</section>'
        )
        grid_tiles.append(
            f'<button type="button" class="grid-tile"><div class="gt-num">{i:02d} · {html.escape(spec.slide_id)}</div><div class="gt-title">{html.escape(re.sub(r"[`*]", "", spec.title))}</div></button>'
        )

    qa_html = "".join(
        f'<div class="qa-item"><div class="qa-q">{format_inline_md(q)}</div><div class="qa-a">{format_inline_md(a)}</div></div>'
        for q, a in qa_items
    )

    doc = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Semantra v2.0 — {html.escape(track_label)}</title>
  <style>:root {{ --track-accent: {accent_hex}; }}{CSS}</style>
</head>
<body>
  <div id="progress" class="progress-line"></div>
  <div class="app-shell">
    <main class="stage-wrap">
      <div class="slide-deck">{"".join(slides_html)}</div>
    </main>
    <footer class="toolbar">
      <div class="tb-group">
        <button id="btnPrev" class="tb-btn" type="button">← Prev</button>
        <span id="counter" class="tb-counter">1 / {total}</span>
        <button id="btnNext" class="tb-btn" type="button">Next →</button>
      </div>
      <div class="tb-group">
        <button id="btnNotes" class="tb-btn" type="button">Notes (N)</button>
        <button id="btnGrid" class="tb-btn" type="button">Grid (G)</button>
        <button id="btnQA" class="tb-btn" type="button">Q&amp;A (Q)</button>
        <button id="btnFS" class="tb-btn" type="button">Fullscreen (F)</button>
        <button id="btnPrint" class="tb-btn" type="button">PDF / Print</button>
        <a class="tb-btn" href="{html.escape(other_href)}">{html.escape(other_label)}</a>
      </div>
    </footer>
  </div>

  <aside id="notesDrawer" class="notes-drawer" aria-live="polite">
    <div class="notes-label">Speaker Notes (press N or Esc to close)</div>
    <div id="notesText" class="notes-text"></div>
  </aside>

  <div id="gridModal" class="modal-backdrop">
    <div class="modal-box">
      <div class="modal-head"><h3>Slide Overview ({total} Slides)</h3><button id="closeGrid" class="tb-btn" type="button">Close</button></div>
      <div class="modal-body"><div class="grid-tiles">{"".join(grid_tiles)}</div></div>
    </div>
  </div>

  <div id="qaModal" class="modal-backdrop">
    <div class="modal-box">
      <div class="modal-head"><h3>Tough Q&amp;A Defense Sheet</h3><button id="closeQA" class="tb-btn" type="button">Close</button></div>
      <div class="modal-body">{qa_html}</div>
    </div>
  </div>

  <script>{JS}</script>
</body>
</html>
"""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    target = OUT_DIR / out_file
    target.write_text(doc, encoding="utf-8")
    return target


def build_launcher() -> Path:
    doc = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Semantra v2.0 — Presentations</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: #F5F2EC;
      color: #1C1917;
      font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px;
    }
    .wrap { max-width: 960px; width: 100%; }
    .kicker { font-family: ui-monospace, Consolas, monospace; font-size: 11px; letter-spacing: 0.14em; color: #57534E; text-transform: uppercase; margin-bottom: 10px; }
    h1 { font-size: 36px; font-weight: 800; letter-spacing: -0.025em; margin-bottom: 10px; }
    .lead { font-size: 16px; color: #57534E; margin-bottom: 28px; line-height: 1.5; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; }
    .card {
      background: #FFFDFA;
      border: 1.5px solid #D6D3C9;
      border-radius: 12px;
      padding: 26px;
      text-decoration: none;
      color: inherit;
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: all 0.16s ease;
    }
    .card:hover { transform: translateY(-2px); box-shadow: 0 14px 32px rgba(28, 25, 23, 0.08); }
    .card-a:hover { border-color: #047857; }
    .card-b:hover { border-color: #4338CA; }
    .tag {
      font-family: ui-monospace, Consolas, monospace;
      font-size: 10px; font-weight: 700; width: fit-content;
      padding: 4px 10px; border-radius: 5px;
    }
    .tag-a { background: #ECFDF5; color: #047857; border: 1px solid #6EE7B7; }
    .tag-b { background: #EEF2FF; color: #4338CA; border: 1px solid #A5B4FC; }
    .card h2 { font-size: 20px; font-weight: 800; }
    .card p { font-size: 14px; line-height: 1.5; color: #57534E; flex: 1; }
    .cta { font-family: ui-monospace, Consolas, monospace; font-size: 12px; font-weight: 700; margin-top: 6px; }
    .card-a .cta { color: #047857; }
    .card-b .cta { color: #4338CA; }
    .foot { margin-top: 22px; font-family: ui-monospace, Consolas, monospace; font-size: 11px; color: #78716C; }
  </style>
</head>
<body>
  <main class="wrap">
    <div class="kicker">Semantra v2.0 · Warm Stone Presentation Suite</div>
    <h1>Choose a Presentation Deck</h1>
    <p class="lead">Self-contained, offline-ready HTML presentations with keyboard navigation, embedded Speaker Notes (<code>N</code>), Q&amp;A Defense Sheet (<code>Q</code>), Slide Overview Grid (<code>G</code>), Fullscreen (<code>F</code>), and clean 16:9 PDF printing.</p>
    <div class="grid">
      <a class="card card-a" href="Semantra_v2_Track_A_User_Mechanism.html">
        <span class="tag tag-a">TRACK A · 30–40 MIN · 24 + COVER</span>
        <h2>User &amp; Mechanism Walkthrough</h2>
        <p>Background, deterministic-first model, 10-signal scoring &amp; confidence bands, Mode 1 Tabular &amp; DB Schema, Mode 2 Contract Reverse Engineering, all 6 Core Workbench sections, Canonical/Knowledge/Overlays, Check-In &amp; 3-Way Merge, and Audit Trail.</p>
        <span class="cta">Open Track A Deck →</span>
      </a>
      <a class="card card-b" href="Semantra_v2_Track_B_Technical_Architecture.html">
        <span class="tag tag-b">TRACK B · 30–45 MIN · 18 + 3 APP.</span>
        <h2>Technical &amp; Architecture Deep Dive</h2>
        <p>Unified Express backend, dual-header Auth/RBAC (<code>scrypt</code> + HMAC), Users &amp; Roles matrix, HITL Destination Preview validator, JSON-RPC 2.0 MCP Gateway, AI evals &amp; Circuit Breaker, Architecture Studios (P0–P2), and deployment parity.</p>
        <span class="cta">Open Track B Deck →</span>
      </a>
    </div>
    <p class="foot">Need native PowerPoint (.pptx)? Run locally: <code>pip install python-pptx &amp;&amp; python docs/presentation/build_v2_pptx.py</code></p>
  </main>
</body>
</html>
"""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    target = OUT_DIR / "index.html"
    target.write_text(doc, encoding="utf-8")
    return target


def main() -> None:
    notes, qa_items = parse_speaker_notes_and_qa(BASE_DIR / "SPEAKER_NOTES_AND_QA.md")
    out_a = build_html_deck(
        "TRACK_A_USER_MECHANISM_SLIDES.md",
        "Semantra_v2_Track_A_User_Mechanism.html",
        "A",
        "Track A: User & Mechanism Walkthrough",
        "How Semantra works: deterministic-first philosophy, 10-signal scoring, Mode 1 Tabular & Schema, Mode 2 Contract Reverse Engineering, all 6 Core sections, Canonical/Knowledge/Overlay hierarchy, Check-In / 3-Way Merge, and Audit Trail.",
        "30–40 min · Stewards & Analysts",
        "#047857",
        "Semantra_v2_Track_B_Technical_Architecture.html",
        "Track B →",
        notes["A"],
        qa_items,
    )
    out_b = build_html_deck(
        "TRACK_B_TECHNICAL_ARCHITECTURE_SLIDES.md",
        "Semantra_v2_Track_B_Technical_Architecture.html",
        "B",
        "Track B: Technical & Architecture Deep Dive",
        "Unified Express backend (34 routes), dual-header Auth/RBAC (scrypt + HMAC), HITL Destination Preview validator, Streamable HTTP MCP Gateway, AI evals & Circuit Breaker, Architecture Studios, and deployment parity.",
        "30–45 min · Architects & Engineers",
        "#4338CA",
        "Semantra_v2_Track_A_User_Mechanism.html",
        "← Track A",
        notes["B"],
        qa_items,
    )
    idx = build_launcher()
    print(f"Generated:\n  - {out_a} ({out_a.stat().st_size} bytes)\n  - {out_b} ({out_b.stat().st_size} bytes)\n  - {idx} ({idx.stat().st_size} bytes)")
    print(f"Speaker notes matched: Track A={len(notes['A'])}, Track B={len(notes['B'])}, Q&A={len(qa_items)}")


if __name__ == "__main__":
    main()
