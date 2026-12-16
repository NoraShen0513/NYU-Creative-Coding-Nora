BETWEEN THE LINES / V04 — A PAGE THAT ANSWERS
p5.js 1.11.3 + Tone.js 15.1.22

QUICK START
Open the standalone Between_the_Lines_v04.html in a browser and click OPEN THE PAGE.
Or keep this Final folder together and serve Final.html using VS Code Live Server.
The single-file edition embeds exactly the same scripts and does not need a CDN.

1. Read the Chinese original inside the writing cells. EN shows a continuous English
   translation below the cells; 中文 keeps the original and translates the interface.
2. Drag on the manuscript. In the past, coloured ink is snapped to gutters and
   clipped away from cell interiors. Drawing does not skip the current passage.
3. Click + NEXT PASSAGE below the sheet, or focus the paper and press Enter.
   Four diary excerpts gradually add four canon parts. Waiting loops the current music.
4. + A VOICE FROM 2026 opens the present. Warm light travels from bottom to top;
   the grid loses its solidity and becomes scattered overprint fragments.
5. Each present-day block unlocks a real anonymous response to a drawing.
   Select a response card, then draw anywhere: ink ribbon, small flowers, light dust.
   Click + to continue the narrative. A selected card has a coloured border.
6. The three present-day passages retire sound layers: 4 -> 3 -> 2 -> 1.
   The last passage fades the sound to silence over six seconds.
   Brushes and response cards remain usable after the music stops.

CONTROLS
EN / 中文: translate interface, annotations and responses without resetting progress.
Pause/resume and volume: top bar. Hidden browser tabs pause; resume explicitly.
LET SOUND REST: fade audio at any point; the paper stays interactive.
START AGAIN: clear this page and return to the beginning.
Space while the paper is focused: make a small procedural mark.
ORIGINALS / TRANSLATIONS: inspect the current source, date and translation.
No camera, microphone, external audio, uploads, analytics or session storage.
The preview retains art only while its tab remains open.

EDITORIAL SOURCES
All Chinese text placed in cells is a direct continuous excerpt:
  2022-04-13: 想要 / desire
  2022-06-17: 安宁 / exam
  2021-11-03: 留下声音 / voice (shortened at a sentence boundary)
  2022-12-26: 某处的你 / audience (the second paragraph)
  2026-12-09: the author's own words in a private conversation
The seven blocks are organised by idea, not chronology. English is a new translation.
Bottom annotations are newly written retrospective narration, explicitly labelled.
The 2026 word “权力” is retained as typed in the original.
Replies are real comments on drawings, NOT replies to the diary. Two separate excerpts
come from the same comment; they are not presented as different people.
No specific IP, fandom account, artwork or full diary file is bundled.

WHERE TO EDIT
sketch1.js:
  ARCHIVE, PRESENT: source quotations and translations.
  STORY: selected continuous excerpts, order, and retrospective annotations.
  RESPONSES: real response excerpts, translated versions, brush types and colours.
  TEXT: bilingual interface strings.
  palette: four overprint colours in hexadecimal.
  CanonAudio: four reusable samplers, one shared delay/reverb, bounded sustain.
  drawPage / drawStroke / drawStamp: manuscript and brush rendering.
Final.html: layout, caption sizes, responsive controls and dependency loader.

VERIFICATION
JavaScript syntax checked. A deterministic simulation checked progression, source
selection, language-state preservation, reply brushes, ending and restart, and a fixed
four-sampler pool. Actual Canvas2D drawing was rendered at desktop and mobile sizes.
An image difference check found no constrained ink inside cell interiors.
The audio scheduler was stubbed for those checks. These are not a live browser listening
or device-performance test; please audition the preview on the presentation computer.

NOTE ON SCROLLING
Pressing + eases the existing sheet upward to reveal a new block. Text is not removed by
an unattended timer: you can finish reading before choosing to continue. The music loops
until the next choice. This deliberately separates writing from narrative progression.
