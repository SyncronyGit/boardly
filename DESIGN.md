---
name: Boardly
description: A monochrome workspace for chapter practice, written answers and review.
colors:
  ink: '#151515'
  paper: '#fff'
  muted: '#616161'
  subtle: '#f4f4f4'
  rule: '#e5e5e5'
  edge: '#d6d6d6'
  field: '#858585'
  hover: '#333'
  canvas: '#f8f8f8'
  dot: '#dadada'
  mist: rgb(0 0 0 / 38%)
typography:
  heading:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: -0.04em
  prompt:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 1.875rem
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: -0.04em
  title:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: -0.032em
  body:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: -0.012em
  chapter:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 570
    lineHeight: 1.3
    letterSpacing: -0.018em
  button:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 0.875rem
    fontWeight: 530
    lineHeight: 1.35
  detail:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 0.8125rem
    fontWeight: 420
    lineHeight: 1.45
  primary:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 0.9375rem
    fontWeight: 530
    lineHeight: 1.35
  feedback:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: -0.032em
  score:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 3.75rem
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.04em
  score-total:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 1.2
  brand-stacked:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 1.3125rem
    fontWeight: 660
    lineHeight: 1.16
    letterSpacing: -0.04em
  brand-small:
    fontFamily: Geist, "Helvetica Neue", system-ui, sans-serif
    fontSize: 1.125rem
    fontWeight: 660
    lineHeight: 1.16
    letterSpacing: -0.04em
rounded:
  progress: 4px
  field: 8px
  segments: 10px
  popover: 12px
  dialog: 16px
  switch: 30px
spacing:
  icon: 8px
  tools: 10px
  section: 24px
  panel: 36px
components:
  button-primary:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.paper}'
    typography: '{typography.primary}'
    rounded: '{rounded.field}'
    padding: 9px 16px
  button-primary-hover:
    backgroundColor: '{colors.hover}'
  button-primary-disabled:
    backgroundColor: '{colors.subtle}'
    textColor: '{colors.muted}'
  button-secondary:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.field}'
    padding: 9px 16px
  button-quiet:
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.field}'
    padding: 9px 16px
  input:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    typography: '{typography.body}'
    rounded: '{rounded.field}'
    padding: 11px 14px
  subject:
    textColor: '{colors.muted}'
    padding: 9px 2px
  subject-selected:
    textColor: '{colors.ink}'
  segments:
    backgroundColor: '{colors.subtle}'
    rounded: '{rounded.segments}'
    padding: 3px
  chapter:
    textColor: '{colors.ink}'
    padding: 14px 0
  dialog:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.dialog}'
    padding: 28px
---

# Design System: Boardly

## Overview

Boardly shares Mapsy’s monochrome interface and uses a solid open book as its mark. A student should recognise the same chapter name on the dashboard, above the answer and beside the marks in review.

## Colors

Use the light tokens above. Follow the device preference unless the student overrides it. Map these roles onto the existing variables in src/style.css.

| Boardly variable | Role | Light | Dark |
| --- | --- | --- | --- |
| --paper, --surface | Page and writing surface | #fff | #151515 |
| --ink | Text, progress and primary fill | #151515 | #fafafa |
| --muted | Supporting text | #616161 | #afafaf |
| --line | Row dividers | #e5e5e5 | #303030 |
| --edge | Light control trim | #d6d6d6 | #404040 |
| --field | Input boundaries | #858585 | #858585 |
| --soft | Hover and segments | #f4f4f4 | #232323 |
| --track | Progress track | #e5e5e5 | #303030 |
| --hover | Primary hover | #333 | #dedede |

Use paper text on ink. Use the 17px dot grid behind the question preview. Leave the answer sheet plain.

## Typography

Use the local Geist variable font in src/geist.woff2. Use the same family for headings and body. Set marks, timers and progress in tabular figures. At 860px and below reduce headings to 1.875rem, prompts to 1.5rem and chapter names to 0.9375rem. Let long questions wrap and respect adjustable text.

## Layout

Place the subject tabs and tools in a 68px header. The desktop dashboard pairs a sticky question preview with a chapter column sized to clamp(438px, 40%, 700px). Below 861px move the subjects to a second row and stack the preview above the chapters. On study screens centre the writing column at up to 640px. Use 36px vertical padding and clamp(24px, 4vw, 76px) horizontally. At 860px stack the prompt, source material, answer and actions with 20px side margins. Reduce to 14px at 365px. Keep the current answer visible above the mobile keyboard.

## Components

- Dashboard and Chapters use one flat list with fine rules. Pair a line icon with the chapter name, question counts and a chevron. Show “Start practice” before the first attempt. Keep the goal ring and Bar tied to recorded activity.
- Underline the active subject with 2px of ink. Use inset segments for settings. Hover or keyboard focus previews a chapter temporarily. On touch screens use the chapter icon to select it.
- Practice and Paper keep marks beside the prompt. Use a 1px field outline and a visible label for writing. Keep draft status separate from submission. Use a solid primary action, outlined alternative and quiet Back control.
- Results pair numerical marks with a check for full marks, a cross for no marks or an information icon for partial marks or pending review. Show the deduction and a retry action together. Keep imported marks labelled “Unverified”.
- Reuse Modal in src/ui.tsx. Cap ordinary dialogs at 440px and reduce padding to 22px on narrow screens. Return focus to the trigger.

## Shapes and elevation

Use 8px field and button corners, 10px segments, 12px popovers and 16px dialogs. Keep touch targets at least 44px and primary buttons at least 46px tall. Use 18px rounded Lucide strokes. Draw a 2px ink focus outline with 3px offset. Keep rows flat. Selected segments use 0 2px 4px black at 5% opacity, dialogs 0 12px 36px at 15%. Raise these to 15% and 40% in dark mode.

## Motion and checks

Slide the subject underline over 290ms. On entry fade rows up 8px over 380ms ease-out, staggered by 70ms up to 280ms. Skip motion on refresh, while typing and for reduced motion. Keep focused content visible. Check keyboard navigation, forced colours, both themes, narrow phones and enlarged text before shipping.
