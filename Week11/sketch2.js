// ORBIT CANON — sketch2.html loads p5.js and Tone.js.
// A shared chord progression keeps every transformed voice in harmony.

const SIZE = 760;
const CENTER = SIZE / 2;

const TICKS_PER_BAR = 16;      // One tick = one sixteenth note
const TICKS_PER_ORBIT = 128;   // Eight bars

const RADII = [264, 204, 144];
const COLORS = ["#f5d79d", "#91d2ee", "#cbadf8"];

const PROGRESSIONS = {
  major: [
    { name: "C",  notes: ["C4", "E4", "G4", "C5"] },
    { name: "Am", notes: ["A3", "C4", "E4", "A4"] },
    { name: "F",  notes: ["F3", "A3", "C4", "F4"] },
    { name: "G",  notes: ["G3", "B3", "D4", "G4"] }
  ],

  minor: [
    { name: "Am", notes: ["A3", "C4", "E4", "A4"] },
    { name: "F",  notes: ["F3", "A3", "C4", "F4"] },
    { name: "Dm", notes: ["D3", "F3", "A3", "D4"] },
    { name: "E",  notes: ["E3", "G#3", "B3", "E4"] }
  ]
};

// Eight bars × eight notes.
// 0–3 select notes in the CURRENT chord. null is a rest.
const MOTIF = [
  [0, 1, 2, 1, 0, 1, 3, 1],
  [0, null, 1, 2, 3, null, 2, 1],
  [2, 1, 0, 1, 2, 3, 2, 1],
  [0, 1, null, 2, 1, 0, 1, null],

  [3, null, 2, 1, 0, null, 1, 2],
  [1, 2, 3, 2, 1, 0, 1, 2],
  [0, 2, 1, 3, 2, 1, 0, null],
  [1, 0, 1, 2, 3, 2, 1, null]
];

const voices = [
  {
    enabled: true,
    delayBars: 0,
    entryTick: 0,
    speed: 1,
    octave: 0,
    contour: "original",
    synth: null
  },
  {
    enabled: false,
    delayBars: 4,
    entryTick: 64,
    speed: 1,
    octave: 0,
    contour: "original",
    synth: null
  },
  {
    enabled: false,
    delayBars: 2,
    entryTick: 32,
    speed: 1,
    octave: -1,
    contour: "mirror",
    synth: null
  }
];

let chordSynth;
let transport;

let tickCounter = 0;
let visibleTick = -1;

let playing = false;
let starting = false;
let mode = "major";

let flashes = [];
let dragging = -1;

const playButton = document.querySelector("#play");
const resetButton = document.querySelector("#reset");
const modeSelect = document.querySelector("#mode");
const tempoSlider = document.querySelector("#tempo");
const tempoValue = document.querySelector("#tempo-value");
const status = document.querySelector("#status");

const cards = [
  ...document.querySelectorAll(".voice-card")
];

function setup() {
  createCanvas(SIZE, SIZE).parent("canvas-wrap");
  pixelDensity(1);
  textFont("monospace");

  if (typeof Tone === "undefined") {
    status.textContent =
      "Tone.js did not load. Check your internet connection.";
    playButton.disabled = true;
    return;
  }

  transport = Tone.getTransport();
  transport.bpm.value =
    Number(tempoSlider.value);

  chordSynth = new Tone.PolySynth(
    Tone.Synth,
    {
      oscillator: { type: "sine" },
      envelope: {
        attack: 0.16,
        decay: 0.2,
        sustain: 0.5,
        release: 0.7
      }
    }
  ).toDestination();

  chordSynth.volume.value = -27;

  voices.forEach((voice, i) => {
    voice.synth = new Tone.Synth({
      oscillator: {
        type: i === 2 ? "sine" : "triangle"
      },
      envelope: {
        attack: 0.015,
        decay: 0.13,
        sustain: 0.12,
        release: 0.17
      }
    }).toDestination();

    voice.synth.volume.value =
      [-15, -18, -19][i];
  });

  transport.scheduleRepeat(
    playTick,
    "16n",
    0
  );
}

function playTick(time) {
  const tick = tickCounter++;

  const chord =
    PROGRESSIONS[mode][
      Math.floor(tick / TICKS_PER_BAR) % 4
    ];

  // New chord at the start of each bar.
  if (tick % TICKS_PER_BAR === 0) {
    chordSynth.triggerAttackRelease(
      chord.notes.slice(0, 3),
      "2n.",
      time,
      0.32
    );
  }

  const played = [];

  for (let i = 0; i < voices.length; i++) {
    const voice = voices[i];

    if (!voice.enabled || tick < voice.entryTick) {
      continue;
    }

    const age = tick - voice.entryTick;

    // Original: one note every two ticks.
    // Double speed: one note every tick.
    const ticksPerNote = 2 / voice.speed;

    if (age % ticksPerNote !== 0) {
      continue;
    }

    const index = (age / ticksPerNote) % 64;

    let degree =
      MOTIF[Math.floor(index / 8)][index % 8];

    if (degree === null) {
      continue;
    }

    // Reverse the contour within the current chord.
    if (voice.contour === "mirror") {
      degree = 3 - degree;
    }

    let note = chord.notes[degree];

    // Move only by whole octaves.
    note = note.replace(
      /(\d+)$/,
      (_, octave) =>
        String(Number(octave) + voice.octave)
    );

    voice.synth.triggerAttackRelease(
      note,
      voice.speed === 0.5 ? "8n" : voice.speed === 2 ? "32n" : "16n",
      time,
      i === 0 ? 0.54 : 0.4
    );

    played.push({
      voice: i,
      position: index * 2
    });
  }

  // Make the visible response match the audio onset.
  Tone.Draw.schedule(() => {
    visibleTick = tick;

    played.forEach(event => {
      flashes.push({
        ...event,
        birth: millis()
      });
    });

    if (tick % TICKS_PER_BAR === 0) {
      status.textContent =
        chord.name +
        " / BAR " +
        (Math.floor(tick / 16) % 8 + 1) +
        " / " +
        voices.filter(v => v.enabled).length +
        " VOICES";
    }
  }, time);
}

playButton.addEventListener(
  "click",
  async () => {
    if (!transport) return;

    if (playing) {
      transport.pause();
      playing = false;
      playButton.textContent = "PLAY";
      status.textContent = "Paused.";
      return;
    }

    if (starting) return;

    starting = true;
    playButton.disabled = true;

    try {
      await Tone.start();

      transport.start();
      playing = true;
      playButton.textContent = "PAUSE";
    } catch (error) {
      status.textContent =
        "Audio could not start: " +
        error.message;
      console.error(error);
    } finally {
      starting = false;
      playButton.disabled = false;
    }
  }
);

function draftFor(i) {
  const card = cards[i - 1];

  return {
    delayBars: Number(
      card.querySelector(".delay").value
    ),
    speed: Number(
      card.querySelector(".speed").value
    ),
    octave: Number(
      card.querySelector(".octave").value
    ),
    contour:
      card.querySelector(".contour").value
  };
}

function markDraft(i) {
  cards[i - 1].classList.add("dirty");

  status.textContent =
    "Voice 0" +
    (i + 1) +
    " settings previewed. Press CONFIRM to apply.";
}

cards.forEach((card, position) => {
  const i = position + 1;

  card.querySelectorAll("select").forEach(
    select => {
      select.addEventListener(
        "change",
        () => markDraft(i)
      );
    }
  );

  card.querySelector(".confirm")
    .addEventListener(
      "click",
      () => commitVoice(i)
    );
});

function commitVoice(i) {
  if (!transport) return;

  if (i === 2 && !voices[1].enabled) {
    return;
  }

  const voice = voices[i];
  const draft = draftFor(i);

  Object.assign(voice, draft);
  voice.enabled = true;

  // If already playing or paused, queue it for a future bar.
  const base =
    tickCounter === 0
      ? 0
      : Math.ceil(
          (tickCounter + 1) / TICKS_PER_BAR
        ) * TICKS_PER_BAR;

  voice.entryTick =
    base + voice.delayBars * TICKS_PER_BAR;

  const card = cards[i - 1];

  card.classList.remove("dirty");

  card.querySelector(".confirm").textContent =
    "CONFIRM CHANGES TO VOICE 0" +
    (i + 1);

  if (i === 1) {
    cards[1].disabled = false;
  }

  const register =
    voice.octave < 0
      ? "LOWER OCTAVE"
      : voice.octave > 0
        ? "HIGHER OCTAVE"
        : "SAME OCTAVE";

  status.textContent =
    "VOICE 0" +
    (i + 1) +
    " CONFIRMED / " +
    voice.delayBars +
    "-BAR DELAY / " +
    voice.speed +
    "× SPEED / " +
    register;
}

resetButton.addEventListener(
  "click",
  () => {
    if (!transport) return;

    transport.stop();
    transport.position = 0;

    chordSynth.releaseAll();

    voices.forEach(v => {
      v.synth.triggerRelease();
    });

    tickCounter = 0;
    visibleTick = -1;
    playing = false;
    flashes = [];

    playButton.textContent = "PLAY";

    cards.forEach((card, position) => {
      const i = position + 1;

      card.querySelector(".delay").value =
        String(i === 1 ? 4 : 2);

      card.querySelector(".speed").value =
        "1";

      card.querySelector(".octave").value =
        String(i === 1 ? 0 : -1);

      card.querySelector(".contour").value =
        i === 1
          ? "original"
          : "mirror";

      card.querySelector(".confirm").textContent =
        "CONFIRM & INSERT VOICE 0" +
        (i + 1);

      card.classList.remove("dirty");
      card.disabled = i === 2;

      Object.assign(voices[i], {
        enabled: false,
        ...draftFor(i),
        entryTick:
          (i === 1 ? 4 : 2) * 16
      });
    });

    status.textContent =
      "Reset. Configure a voice, then confirm its entrance.";
  }
);

modeSelect.addEventListener(
  "change",
  () => {
    mode = modeSelect.value;

    status.textContent =
      mode === "major"
        ? "C MAJOR"
        : "A MINOR";
  }
);

tempoSlider.addEventListener(
  "input",
  () => {
    tempoValue.textContent =
      tempoSlider.value + " BPM";

    if (transport) {
      transport.bpm.rampTo(
        Number(tempoSlider.value),
        0.2
      );
    }
  }
);

function ringPoint(radius, position) {
  const angle =
    TWO_PI *
    position /
    TICKS_PER_ORBIT -
    HALF_PI;

  return {
    x: CENTER + radius * cos(angle),
    y: CENTER + radius * sin(angle)
  };
}

function outlineDot(
  x,
  y,
  diameter,
  c,
  weight = 2
) {
  noFill();
  stroke(c);
  strokeWeight(weight);
  circle(x, y, diameter);
}

function draw() {
  background("#10131f");

  stroke("#202b41");
  strokeWeight(1);

  for (let v = 60; v < SIZE; v += 40) {
    line(v, 0, v, SIZE);
    line(0, v, SIZE, v);
  }

  for (let i = 0; i < 3; i++) {
    if (!voices[i].enabled) {
      continue;
    }

    outlineDot(
      CENTER,
      CENTER,
      RADII[i] * 2,
      COLORS[i],
      1.4
    );

    // Bar markers: filled on the first voice,
    // hollow on the two added voices.
    for (let bar = 0; bar < 8; bar++) {
      const p = ringPoint(
        RADII[i],
        bar * 16
      );

      if (i === 0) {
        noStroke();
        fill(COLORS[i]);
        circle(p.x, p.y, 5);
      } else {
        outlineDot(
          p.x,
          p.y,
          7,
          COLORS[i],
          1.2
        );
      }
    }

    const selectedDelay =
      i
        ? draftFor(i).delayBars
        : 0;

    const handle = ringPoint(
      RADII[i],
      selectedDelay * 16
    );

    push();
    translate(handle.x, handle.y);
    rotate(PI / 4);
    rectMode(CENTER);
    noFill();
    stroke(COLORS[i]);
    strokeWeight(2);
    rect(
      0,
      0,
      i ? 16 : 11,
      i ? 16 : 11
    );
    pop();

    // Subtle mark for the currently confirmed delay
    // while another position is being previewed.
    if (
      i &&
      selectedDelay !== voices[i].delayBars
    ) {
      const committed = ringPoint(
        RADII[i],
        voices[i].delayBars * 16
      );

      outlineDot(
        committed.x,
        committed.y,
        12,
        "#6a7286",
        1
      );
    }

    if (
      visibleTick >= voices[i].entryTick
    ) {
      const age =
        visibleTick -
        voices[i].entryTick;

      const position =
        age *
        voices[i].speed %
        TICKS_PER_ORBIT;

      const p = ringPoint(
        RADII[i],
        position
      );

      if (i === 0) {
        noStroke();
        fill(COLORS[i]);
        circle(p.x, p.y, 15);
      } else {
        outlineDot(
          p.x,
          p.y,
          19,
          COLORS[i],
          3
        );
      }
    }
  }

  flashes = flashes.filter(
    f => millis() - f.birth < 600
  );

  flashes.forEach(f => {
    const p = ringPoint(
      RADII[f.voice],
      f.position
    );

    const fade =
      1 -
      (millis() - f.birth) / 600;

    const c =
      color(COLORS[f.voice]);

    c.setAlpha(135 * fade);

    stroke(c);
    strokeWeight(1);
    line(
      CENTER,
      CENTER,
      p.x,
      p.y
    );

    if (f.voice === 0) {
      noStroke();
      fill(c);
      circle(
        p.x,
        p.y,
        10 + 15 * (1 - fade)
      );
    } else {
      outlineDot(
        p.x,
        p.y,
        16 + 15 * (1 - fade),
        c,
        2
      );
    }
  });

  noStroke();
  textAlign(CENTER, CENTER);

  fill("#e9e7dd");
  textSize(16);

  text(
    "C A N O N",
    CENTER,
    CENTER - 19
  );

  fill("#aab6cc");
  textSize(12);

  text(
    mode === "major"
      ? "C · Am · F · G"
      : "Am · F · Dm · E",
    CENTER,
    CENTER + 11
  );

  text(
    "8 BARS / ONE ORBIT",
    CENTER,
    CENTER + 32
  );

  text("0", CENTER, 34);
  text("4 BARS", CENTER, SIZE - 25);
}

function findHandle(x, y) {
  for (let i = 2; i >= 1; i--) {
    if (!voices[i].enabled) {
      continue;
    }

    const p = ringPoint(
      RADII[i],
      draftFor(i).delayBars * 16
    );

    if (
      dist(x, y, p.x, p.y) < 30
    ) {
      return i;
    }
  }

  return -1;
}

function dragHandle(x, y) {
  if (dragging < 0) return;

  const angle =
    (
      atan2(
        y - CENTER,
        x - CENTER
      ) +
      HALF_PI +
      TWO_PI
    ) % TWO_PI;

  const bars =
    Math.round(
      angle * 8 / TWO_PI
    ) % 8;

  const select =
    cards[dragging - 1]
      .querySelector(".delay");

  if (
    select.value !== String(bars)
  ) {
    select.value = String(bars);
    markDraft(dragging);
  }
}

function mousePressed() {
  dragging = findHandle(
    mouseX,
    mouseY
  );

  if (dragging >= 0) {
    return false;
  }
}

function mouseDragged() {
  if (dragging >= 0) {
    dragHandle(
      mouseX,
      mouseY
    );
    return false;
  }
}

function mouseReleased() {
  dragging = -1;
}

function touchStarted() {
  if (touches.length) {
    dragging = findHandle(
      touches[0].x,
      touches[0].y
    );

    if (dragging >= 0) {
      return false;
    }
  }
}

function touchMoved() {
  if (
    dragging >= 0 &&
    touches.length
  ) {
    dragHandle(
      touches[0].x,
      touches[0].y
    );
    return false;
  }
}

function touchEnded() {
  dragging = -1;
}