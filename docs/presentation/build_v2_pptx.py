#!/usr/bin/env python3
"""
Semantra v2.0 — Standalone Warm Stone PowerPoint Generator

Parses the authoritative Markdown slide decks in this folder and exports:
  - docs/presentation/out/Semantra_v2_Track_A_User_Mechanism.pptx
  - docs/presentation/out/Semantra_v2_Track_B_Technical_Architecture.pptx

Speaker notes from SPEAKER_NOTES_AND_QA.md are automatically embedded per slide.
No credentials, API keys, or external network calls are required.

Usage:
    pip install python-pptx
    python docs/presentation/build_v2_pptx.py
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List

try:
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.enum.shapes import MSO_SHAPE
    from pptx.enum.text import PP_ALIGN
    from pptx.util import Inches, Pt
except ImportError as exc:
    raise SystemExit(
        "Missing dependency 'python-pptx'. Install it with:\n"
        "  pip install python-pptx"
    ) from exc

BASE_DIR = Path(__file__).resolve().parent
OUT_DIR = BASE_DIR / "out"

# Warm Stone Editorial Palette (matching Semantra v2.0 visual identity)
STONE_BG = RGBColor(0xF5, 0xF2, 0xEC)        # Warm off-white canvas
STONE_CARD = RGBColor(0xFF, 0xFD, 0xFA)      # Crisp paper card
STONE_BORDER = RGBColor(0xD6, 0xD3, 0xC9)    # Muted stone border
CHARCOAL = RGBColor(0x1C, 0x19, 0x17)        # Primary ink
MUTED_INK = RGBColor(0x57, 0x53, 0x4E)       # Secondary body ink
SLATE = RGBColor(0x33, 0x41, 0x55)           # Architecture / live server
EMERALD = RGBColor(0x04, 0x78, 0x57)         # Live / approved / canonical
EMERALD_BG = RGBColor(0xEC, 0xFD, 0xF5)
INDIGO = RGBColor(0x43, 0x38, 0xCA)          # Simulation lab / reverse eng.
INDIGO_BG = RGBColor(0xEE, 0xF2, 0xFF)
AMBER = RGBColor(0xB4, 0x53, 0x09)           # Reference blueprint / warning
AMBER_BG = RGBColor(0xFF, 0xFB, 0xEB)
DARK_CODE_BG = RGBColor(0x1E, 0x29, 0x3B)    # Code / ASCII diagram surface
LIGHT_CODE_INK = RGBColor(0xE2, 0xE8, 0xF0)

SLIDE_W = Inches(13.333)
SLIDE_H = Inches(7.5)

FONT_DISPLAY = "Calibri"
FONT_BODY = "Calibri"
FONT_MONO = "Consolas"


@dataclass
class SlideSpec:
    slide_id: str
    section: str
    title: str
    badge: str = ""
    bullets: List[str] = field(default_factory=list)
    code_blocks: List[str] = field(default_factory=list)
    table_rows: List[List[str]] = field(default_factory=list)
    notes: str = ""


def parse_speaker_notes(notes_path: Path) -> Dict[str, Dict[str, str]]:
    """Extracts per-slide notes for Track A and Track B."""
    text = notes_path.read_text(encoding="utf-8")
    result: Dict[str, Dict[str, str]] = {"A": {}, "B": {}}
    current_track = None
    for line in text.splitlines():
        if line.startswith("## Track A Speaker Notes"):
            current_track = "A"
            continue
        if line.startswith("## Track B Speaker Notes"):
            current_track = "B"
            continue
        if line.startswith("## Tough Q&A"):
            current_track = None
            continue
        if not current_track:
            continue
        match = re.match(r"^- \*\*(Slide\s+\d+|Appendix\s+[A-Z])\s*\([^)]*\):\*\*\s*(.+)$", line)
        if match:
            key = re.sub(r"\s+", " ", match.group(1)).strip()
            result[current_track][key] = match.group(2).strip()
    return result


def parse_slides_markdown(md_path: Path) -> List[SlideSpec]:
    """Parses `### Slide N — Title` / `### Appendix X — Title` blocks from markdown."""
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

        header_match = re.match(r"^###\s+(Slide\s+\d+|Appendix\s+[A-Z])\s+[—-]\s+(.+)$", line)
        if header_match:
            if current is not None:
                slides.append(current)
            slide_id = re.sub(r"\s+", " ", header_match.group(1)).strip()
            title = header_match.group(2).strip()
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

        bullet_match = re.match(r"^(\s*)(?:[-*]|\d+\.)\s+(.+)$", line)
        if bullet_match:
            indent = len(bullet_match.group(1))
            prefix = "    ◦ " if indent >= 2 else ""
            cleaned = clean_md(bullet_match.group(2))
            current.bullets.append(prefix + cleaned)

    if current is not None:
        slides.append(current)
    return slides


def clean_md(value: str) -> str:
    value = re.sub(r"\*\*([^*]+)\*\*", r"\1", value)
    value = re.sub(r"\*([^*]+)\*", r"\1", value)
    value = value.replace("`", "")
    return value.strip()


def badge_colors(badge_text: str):
    upper = badge_text.upper()
    if "SIMULATION" in upper and "LIVE" not in upper:
        return INDIGO, INDIGO_BG
    if "REFERENCE" in upper and "LIVE" not in upper:
        return AMBER, AMBER_BG
    return EMERALD, EMERALD_BG


def set_slide_bg(slide, color: RGBColor) -> None:
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_header(slide, spec: SlideSpec, track_label: str) -> None:
    # Subtle top accent bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), SLIDE_W, Inches(0.08))
    bar.fill.solid()
    bar.fill.fore_color.rgb = EMERALD if "Track A" in track_label else SLATE
    bar.line.fill.background()

    # Section kicker
    kicker_box = slide.shapes.add_textbox(Inches(0.65), Inches(0.28), Inches(8.6), Inches(0.32))
    ktf = kicker_box.text_frame
    ktf.word_wrap = True
    ktf.margin_left = ktf.margin_top = ktf.margin_right = ktf.margin_bottom = 0
    kp = ktf.paragraphs[0]
    kp.text = f"{track_label}  ·  {spec.section}  ·  {spec.slide_id}".upper()
    kp.font.name = FONT_MONO
    kp.font.size = Pt(9.5)
    kp.font.bold = True
    kp.font.color.rgb = MUTED_INK

    # Capability badge on top-right
    if spec.badge:
        fg, bg = badge_colors(spec.badge)
        short_badge = re.sub(r"[`\[\]]", "", spec.badge)
        if len(short_badge) > 46:
            short_badge = short_badge[:43].rstrip() + "…"
        chip = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(9.05), Inches(0.24), Inches(3.65), Inches(0.34))
        chip.fill.solid()
        chip.fill.fore_color.rgb = bg
        chip.line.color.rgb = fg
        chip.line.width = Pt(1)
        ctf = chip.text_frame
        ctf.margin_left = ctf.margin_right = Inches(0.08)
        ctf.margin_top = ctf.margin_bottom = Inches(0.02)
        cp = ctf.paragraphs[0]
        cp.alignment = PP_ALIGN.CENTER
        cp.text = short_badge
        cp.font.name = FONT_MONO
        cp.font.size = Pt(8)
        cp.font.bold = True
        cp.font.color.rgb = fg

    # Title
    title_box = slide.shapes.add_textbox(Inches(0.65), Inches(0.62), Inches(12.0), Inches(0.75))
    ttf = title_box.text_frame
    ttf.word_wrap = True
    ttf.margin_left = ttf.margin_top = ttf.margin_right = ttf.margin_bottom = 0
    tp = ttf.paragraphs[0]
    tp.text = clean_md(spec.title)
    tp.font.name = FONT_DISPLAY
    tp.font.size = Pt(24)
    tp.font.bold = True
    tp.font.color.rgb = CHARCOAL

    # Divider line
    rule = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.65), Inches(1.36), Inches(12.03), Inches(0.02))
    rule.fill.solid()
    rule.fill.fore_color.rgb = STONE_BORDER
    rule.line.fill.background()


def add_footer(slide, index: int, total: int) -> None:
    box = slide.shapes.add_textbox(Inches(0.65), Inches(7.05), Inches(12.03), Inches(0.3))
    tf = box.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT
    p.text = f"Semantra v2.0  ·  Warm Stone Presentation Package  ·  {index} / {total}"
    p.font.name = FONT_MONO
    p.font.size = Pt(8.5)
    p.font.color.rgb = MUTED_INK


def render_bullets(slide, bullets: List[str], left, top, width, height, font_pt=13.5) -> None:
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = STONE_CARD
    card.line.color.rgb = STONE_BORDER
    card.line.width = Pt(1)
    card.adjustments[0] = 0.02

    tb = slide.shapes.add_textbox(left + Inches(0.28), top + Inches(0.2), width - Inches(0.56), height - Inches(0.4))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0

    max_lines = 14
    shown = bullets[:max_lines]
    for i, item in enumerate(shown):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        is_sub = item.startswith("    ◦ ")
        p.text = item if is_sub else f"•  {item}"
        p.font.name = FONT_BODY
        p.font.size = Pt(font_pt - (1.2 if is_sub else 0))
        p.font.color.rgb = MUTED_INK if is_sub else CHARCOAL
        p.space_after = Pt(6 if is_sub else 9)


def render_code_block(slide, code: str, left, top, width, height) -> None:
    panel = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    panel.fill.solid()
    panel.fill.fore_color.rgb = DARK_CODE_BG
    panel.line.fill.background()
    panel.adjustments[0] = 0.02

    tb = slide.shapes.add_textbox(left + Inches(0.22), top + Inches(0.18), width - Inches(0.44), height - Inches(0.36))
    tf = tb.text_frame
    tf.word_wrap = False
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    lines = code.splitlines()[:22]
    p = tf.paragraphs[0]
    p.text = "\n".join(lines)
    p.font.name = FONT_MONO
    p.font.size = Pt(9.2)
    p.font.color.rgb = LIGHT_CODE_INK


def render_table(slide, rows: List[List[str]], left, top, width, height) -> None:
    n_rows = min(len(rows), 12)
    n_cols = max(len(r) for r in rows[:n_rows])
    table_shape = slide.shapes.add_table(n_rows, n_cols, left, top, width, height)
    table = table_shape.table
    font_size = Pt(9.5 if n_rows > 7 else 10.5)

    for r_idx in range(n_rows):
        for c_idx in range(n_cols):
            cell = table.cell(r_idx, c_idx)
            raw_val = rows[r_idx][c_idx] if c_idx < len(rows[r_idx]) else ""
            cell.text = clean_md(raw_val)
            cell.fill.solid()
            if r_idx == 0:
                cell.fill.fore_color.rgb = SLATE
            elif r_idx % 2 == 1:
                cell.fill.fore_color.rgb = STONE_CARD
            else:
                cell.fill.fore_color.rgb = RGBColor(0xEE, 0xEA, 0xE1)
            for p in cell.text_frame.paragraphs:
                p.font.name = FONT_BODY
                p.font.size = font_size
                p.font.bold = r_idx == 0 or c_idx == 0
                p.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF) if r_idx == 0 else CHARCOAL


def build_deck(md_file: str, out_file: str, track_label: str, subtitle: str, notes_map: Dict[str, str]) -> Path:
    specs = parse_slides_markdown(BASE_DIR / md_file)
    prs = Presentation()
    prs.slide_width = SLIDE_W
    prs.slide_height = SLIDE_H
    blank_layout = prs.slide_layouts[6]

    # Dedicated clean cover slide
    cover = prs.slides.add_slide(blank_layout)
    set_slide_bg(cover, CHARCOAL)
    accent = cover.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(0.28), SLIDE_H)
    accent.fill.solid()
    accent.fill.fore_color.rgb = EMERALD if "Track A" in track_label else INDIGO
    accent.line.fill.background()

    title_tb = cover.shapes.add_textbox(Inches(1.0), Inches(2.0), Inches(11.0), Inches(1.8))
    tf = title_tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = f"Semantra v2.0\n{track_label}"
    p.font.name = FONT_DISPLAY
    p.font.size = Pt(42)
    p.font.bold = True
    p.font.color.rgb = STONE_BG

    sub_tb = cover.shapes.add_textbox(Inches(1.0), Inches(4.0), Inches(10.5), Inches(1.2))
    stf = sub_tb.text_frame
    stf.word_wrap = True
    sp = stf.paragraphs[0]
    sp.text = subtitle
    sp.font.name = FONT_BODY
    sp.font.size = Pt(18)
    sp.font.color.rgb = RGBColor(0xD6, 0xD3, 0xC9)

    total_slides = len(specs) + 1
    add_footer(cover, 1, total_slides)

    for idx, spec in enumerate(specs, start=2):
        slide = prs.slides.add_slide(blank_layout)
        set_slide_bg(slide, STONE_BG)
        add_header(slide, spec, track_label)

        has_table = bool(spec.table_rows)
        has_code = bool(spec.code_blocks)
        has_bullets = bool(spec.bullets)

        top = Inches(1.62)
        left = Inches(0.65)
        full_w = Inches(12.03)
        full_h = Inches(5.22)

        if has_table and has_bullets:
            render_table(slide, spec.table_rows, left, top, full_w, Inches(3.25))
            render_bullets(slide, spec.bullets, left, Inches(5.05), full_w, Inches(1.78), font_pt=12)
        elif has_table:
            render_table(slide, spec.table_rows, left, top, full_w, full_h)
        elif has_code and has_bullets:
            render_code_block(slide, spec.code_blocks[0], left, top, full_w, Inches(3.1))
            render_bullets(slide, spec.bullets, left, Inches(4.92), full_w, Inches(1.92), font_pt=12)
        elif has_code:
            render_code_block(slide, spec.code_blocks[0], left, top, full_w, full_h)
        else:
            render_bullets(slide, spec.bullets, left, top, full_w, full_h, font_pt=14)

        note_text = notes_map.get(spec.slide_id, "")
        if note_text:
            slide.notes_slide.notes_text_frame.text = note_text

        add_footer(slide, idx, total_slides)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    target = OUT_DIR / out_file
    prs.save(str(target))
    return target


def main() -> None:
    notes = parse_speaker_notes(BASE_DIR / "SPEAKER_NOTES_AND_QA.md")
    out_a = build_deck(
        "TRACK_A_USER_MECHANISM_SLIDES.md",
        "Semantra_v2_Track_A_User_Mechanism.pptx",
        "Track A: User & Mechanism Walkthrough",
        "Deterministic-first semantic integration: scoring, Mode 1 Tabular & Schema, Mode 2 Reverse Engineering, Canonical/Knowledge/Overlay governance, Check-In & Audit.",
        notes["A"],
    )
    out_b = build_deck(
        "TRACK_B_TECHNICAL_ARCHITECTURE_SLIDES.md",
        "Semantra_v2_Track_B_Technical_Architecture.pptx",
        "Track B: Technical & Architecture Deep Dive",
        "Unified Express backend, fail-closed Auth/RBAC, HITL Destination Preview engine, Governed MCP Gateway, AI evals, Architecture Studios & deployment parity.",
        notes["B"],
    )
    print(f"Generated:\n  - {out_a}\n  - {out_b}")


if __name__ == "__main__":
    main()
