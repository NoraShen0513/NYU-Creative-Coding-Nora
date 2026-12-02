// Broken Choir / Launchpad
// p5.js + Tone.js; no audio files required.

const W = 960;
const H = 780;
const FONT = '"Press Start 2P", monospace';

const C = {
  bg: "#1a1a1a",
  panel: "#33265e",
  ink: "#211a3f",
  purple: "#806ff6",
  pale: "#efedff",
  muted: "#b2a9d5",
  rows: [
    "#806ff6",
    "#a28efc",
    "#d0b6ff",
    "#b7a4f3"
  ]
};

const PITCH_DROP = [0, -2, -4, -6, -9, -12];
const GHOST_LEVEL = [0, 0.06, 0.12, 0.20, 0.29, 0.40];

const KEYMAP = "1234QWERASDFZXCV";
const LABELS = ["DRUM", "BASS", "CHORD", "VOICE"];

const PADS = [
  // Row 1: percussion
  {
    name: "PULSE",
    type: "kick",
    pattern: [0, 4, 8, 12]
  },
  {
    name: "SNAP",
    type: "snare",
    pattern: [4, 12]
  },
  {
    name: "TICK",
    type: "hat",
    pattern: [2, 6, 10, 14]
  },
  {
    name: "SPARK",
    type: "click",
    pattern: [3, 7, 11, 15]
  },

  // Row 2: bass
  {
    name: "ROOT",
    type: "bass",
    notes: ["C2", "C2", "G2", "Bb1"],
    pattern: [0, 4, 8, 12]
  },
  {
    name: "DIVE",
    type: "bass",
    notes: ["G2", "Eb2", "C2", "Bb1"],
    pattern: [0, 3, 7, 11]
  },
  {
    name: "DRIFT",
    type: "bass",
    notes: ["Eb2", "G2", "Bb2", "G2"],
    pattern: [2, 6, 10, 14]
  },
  {
    name: "UNDERTOW",
    type: "bass",
    notes: ["Bb1", "C2", "Eb2", "C2"],
    pattern: [0, 6, 10, 15]
  },

  // Row 3: chords
  {
    name: "MINOR",
    type: "chord",
    notes: [
      ["C4", "Eb4", "G4"],
      ["G3", "C4", "Eb4"]
    ],
    pattern: [0, 8]
  },
  {
    name: "HOLLOW",
    type: "chord",
    notes: [
      ["Ab3", "C4", "Eb4"],
      ["Eb4", "Ab4", "C5"]
    ],
    pattern: [4, 12]
  },
  {
    name: "MIRROR",
    type: "chord",
    notes: [
      ["Eb4", "G4", "Bb4"],
      ["Bb3", "Eb4", "G4"]
    ],
    pattern: [0, 10]
  },
  {
    name: "OPEN",
    type: "chord",
    notes: [
      ["Bb3", "D4", "F4"],
      ["F3", "Bb3", "D4"]
    ],
    pattern: [6, 14]
  },

  // Row 4: synthetic voice notes
  {
    name: "I",
    type: "voice",
    note: "C4",
    pattern: [0, 8]
  },
  {
    name: "SEE",
    type: "voice",
    note: "Eb4",
    pattern: [4, 12]
  },
  {
    name: "YOU",
    type: "voice",
    note: "G4",
    pattern: [2, 10]
  },
  {
    name: "AGAIN",
    type: "voice",
    note: "Bb4",
    pattern: [6, 14]
  }
];

let pads = PADS.map((p, i) => ({
  ...p,
  i,
  active: false,
  cycle: 0,
  repeat: 0,
  flash: 0,
  x: 130 + (i % 4) * 198,
  y: 290 + Math.floor(i / 4) * 90,
  w: 182,
  h: 74
}));

let mode = "TRIGGER";
let pedalOn = false;
let soundReady = false;
let audioPromise = null;

let step = 0;
let shownStep = 0;
let phrase = [];
let lastVoice = -1;
let eyePulse = 0;

let statusText;
let modeButton;
let pedalButton;
let canvasElement;

let kick;
let snare;
let hat;
let clickSynth;
let bass;
let chords;
let voice;
let ghost;

let crusher;
let distortion;
let ghostGain;
let echo;
let echoSend;

function setup() {
  const canvas = createCanvas(W, H);
  canvas.parent("stage");
  canvasElement = canvas.elt;

  pixelDensity(1);
  frameRate(30);
  noSmooth();
  textFont(FONT);
  textAlign(CENTER, CENTER);

  statusText = document.getElementById("status");
  modeButton = document.getElementById("modeButton");
  pedalButton = document.getElementById("pedalButton");

  modeButton.addEventListener("click", () => {
    mode = mode === "TRIGGER"
      ? "LOOP"
      : "TRIGGER";

    modeButton.textContent = "MODE: " + mode;
    modeButton.setAttribute(
      "aria-pressed",
      String(mode === "LOOP")
    );

    statusText.textContent = mode === "LOOP"
      ? "CLICK PADS TO LAUNCH / CLICK AGAIN TO STOP"
      : "CLICK PADS TO PLAY / LOOPS KEEP RUNNING";
  });

  pedalButton.addEventListener("click", () => {
    pedalOn = !pedalOn;

    pedalButton.textContent = pedalOn
      ? "HOLD ECHO: ON"
      : "HOLD ECHO: OFF";

    pedalButton.setAttribute(
      "aria-pressed",
      String(pedalOn)
    );

    updateEcho();
  });

  document
    .getElementById("stopButton")
    .addEventListener("click", () => {
      pads.forEach((p) => {
        p.active = false;
      });

      statusText.textContent = "ALL LOOPS STOPPED";
    });

  document
    .getElementById("resetButton")
    .addEventListener("click", () => {
      phrase = [];
      lastVoice = -1;

      pads.forEach((p) => {
        p.repeat = 0;
      });

      statusText.textContent = "WORDS CLEARED";
    });
}

function draw() {
  background(C.bg);
  drawGrid();
  drawHeader();
  drawEye();
  drawSteps();

  for (const p of pads) {
    drawPad(p);
  }

  drawTranscript();
  eyePulse *= 0.91;
}

function drawGrid() {
  stroke(83, 68, 120, 37);
  strokeWeight(1);

  for (let x = 0; x < W; x += 20) {
    line(x, 0, x, H);
  }

  for (let y = 0; y < H; y += 20) {
    line(0, y, W, y);
  }
}

function drawHeader() {
  noStroke();
  fill(14, 12, 25, 230);
  rect(65, 22, 830, 70);

  fill(C.purple);
  textSize(9);
  text(
    "BROKEN CHOIR / SIXTEEN VOICES",
    W / 2,
    48
  );

  fill(C.muted);
  textSize(7);
  text(
    "BUILD A LOOP, THEN BREAK THE WORDS",
    W / 2,
    75
  );
}

function drawEye() {
  push();
  translate(W / 2, 173);

  const pulse = eyePulse * 10;

  pixelEye(
    232 + pulse,
    73 + pulse / 3,
    C.purple
  );

  pixelEye(
    225 + pulse,
    67 + pulse / 3,
    C.pale
  );

  pixelDisk(0, 0, 57, C.ink);
  pixelDisk(0, 0, 39, C.purple);
  pixelDisk(0, 0, 18, C.ink);

  pop();
}

function pixelEye(halfW, halfH, color) {
  noStroke();
  fill(color);

  for (let x = -halfW; x <= halfW; x += 8) {
    const h =
      halfH *
      (1 - pow(abs(x) / halfW, 1.55));

    rect(x, -h, 8, h * 2);
  }
}

function pixelDisk(cx, cy, radius, color) {
  noStroke();
  fill(color);

  for (let y = -radius; y <= radius; y += 8) {
    for (let x = -radius; x <= radius; x += 8) {
      if (
        x * x + y * y <=
        radius * radius
      ) {
        rect(
          cx + x,
          cy + y,
          8,
          8
        );
      }
    }
  }
}

function drawSteps() {
  noStroke();

  for (let s = 0; s < 16; s++) {
    fill(
      soundReady && s === shownStep
        ? C.pale
        : C.panel
    );

    rect(306 + s * 22, 267, 13, 6);
  }
}

function drawPad(p) {
  const row = floor(p.i / 4);
  const lit = millis() < p.flash;

  stroke(C.rows[row]);
  strokeWeight(p.active ? 3 : 2);

  fill(
    lit
      ? C.rows[row]
      : p.active
        ? "#4b3a83"
        : C.panel
  );

  rect(p.x, p.y, p.w, p.h);

  noStroke();
  fill(lit ? C.ink : C.pale);
  textSize(9);
  text(
    p.name,
    p.x + p.w / 2,
    p.y + 27
  );

  // 每格底部显示它在 16 步循环中的发声位置。
  for (let s = 0; s < 16; s++) {
    fill(
      p.pattern.includes(s)
        ? s === shownStep && soundReady
          ? C.pale
          : C.rows[row]
        : "#584a80"
    );

    rect(
      p.x + 14 + s * 9.7,
      p.y + 53,
      6,
      7
    );
  }

  fill(C.muted);
  textSize(6);
  text(KEYMAP[p.i], p.x + 13, p.y + 11);

  if (p.active) {
    text(
      "ON",
      p.x + p.w - 19,
      p.y + 11
    );
  }

  if (p.i % 4 === 0) {
    fill(C.rows[row]);
    textSize(7);
    text(
      LABELS[row],
      63,
      p.y + 38
    );
  }
}

function drawTranscript() {
  stroke(C.purple);
  strokeWeight(2);
  fill(C.panel);
  rect(80, 662, 800, 95);

  noStroke();
  textAlign(LEFT, CENTER);

  fill(C.purple);
  textSize(8);
  text("WORDS >", 102, 693);

  fill(C.pale);
  textSize(9);
  text(
    phrase.length
      ? phrase.slice(-7).join(" ")
      : "...",
    230,
    693
  );

  fill(C.muted);
  textSize(7);

  text(
    "16 STEPS / 96 BPM    MODE: " +
      mode +
      "    ACTIVE LOOPS: " +
      pads.filter((p) => p.active).length,
    102,
    728
  );

  textAlign(CENTER, CENTER);
}

function mousePressed(event) {
  if (event.target !== canvasElement) {
    return;
  }

  const p = pads.find(
    (q) =>
      mouseX >= q.x &&
      mouseX <= q.x + q.w &&
      mouseY >= q.y &&
      mouseY <= q.y + q.h
  );

  if (p) {
    pressPad(p);
    return false;
  }
}

function keyPressed() {
  const i = KEYMAP.indexOf(
    String(key).toUpperCase()
  );

  if (i >= 0) {
    pressPad(pads[i]);
    return false;
  }
}

async function initSound() {
  if (soundReady) {
    return true;
  }

  if (audioPromise) {
    return audioPromise;
  }

  audioPromise = (async () => {
    if (typeof Tone === "undefined") {
      throw new Error(
        "Tone.js did not load"
      );
    }

    await Tone.start();

    echo = new Tone.FeedbackDelay(
      0.375,
      0.32
    ).toDestination();

    echo.wet.value = 1;

    echoSend = new Tone.Gain(0.24)
      .connect(echo);

    kick = new Tone.MembraneSynth({
      pitchDecay: 0.07,
      octaves: 6,
      envelope: {
        attack: 0.001,
        decay: 0.32,
        sustain: 0,
        release: 0.1
      }
    }).toDestination();

    kick.volume.value = -11;

    snare = new Tone.NoiseSynth({
      noise: {
        type: "white"
      },
      envelope: {
        attack: 0.001,
        decay: 0.12,
        sustain: 0,
        release: 0.08
      }
    }).toDestination();

    snare.volume.value = -23;

    hat = new Tone.NoiseSynth({
      noise: {
        type: "white"
      },
      envelope: {
        attack: 0.001,
        decay: 0.035,
        sustain: 0,
        release: 0.03
      }
    }).toDestination();

    hat.volume.value = -28;

    clickSynth = new Tone.Synth({
      oscillator: {
        type: "square"
      },
      envelope: {
        attack: 0.002,
        decay: 0.04,
        sustain: 0,
        release: 0.025
      }
    }).toDestination();

    clickSynth.volume.value = -24;

    bass = new Tone.PolySynth(
      Tone.Synth,
      {
        oscillator: {
          type: "triangle"
        },
        envelope: {
          attack: 0.012,
          decay: 0.24,
          sustain: 0.2,
          release: 0.38
        }
      }
    ).toDestination();

    bass.volume.value = -12;
    bass.connect(echoSend);

    chords = new Tone.PolySynth(
      Tone.Synth,
      {
        oscillator: {
          type: "sine"
        },
        envelope: {
          attack: 0.09,
          decay: 0.42,
          sustain: 0.26,
          release: 1.3
        }
      }
    ).toDestination();

    chords.volume.value = -21;
    chords.connect(echoSend);

    voice = new Tone.PolySynth(
      Tone.FMSynth,
      {
        harmonicity: 1.01,
        modulationIndex: 1.5,
        oscillator: {
          type: "sine"
        },
        modulation: {
          type: "triangle"
        },
        envelope: {
          attack: 0.035,
          decay: 0.29,
          sustain: 0.28,
          release: 1.2
        },
        modulationEnvelope: {
          attack: 0.02,
          decay: 0.18,
          sustain: 0.17,
          release: 0.7
        }
      }
    ).toDestination();

    voice.volume.value = -12;
    voice.connect(echoSend);

    crusher = new Tone.BitCrusher(6);

    distortion = new Tone.Distortion(
      0.18
    );

    distortion.wet.value = 0.22;

    ghostGain = new Tone.Gain(0)
      .toDestination();

    crusher.connect(distortion);
    distortion.connect(ghostGain);
    ghostGain.connect(echoSend);

    ghost = new Tone.PolySynth(
      Tone.Synth,
      {
        oscillator: {
          type: "triangle"
        },
        envelope: {
          attack: 0.025,
          decay: 0.2,
          sustain: 0.18,
          release: 1.0
        }
      }
    ).connect(crusher);

    ghost.volume.value = -9;

    // 96 BPM，16 个十六分音符为一轮。
    Tone.Transport.bpm.value = 96;

    Tone.Transport.scheduleRepeat(
      (time) => {
        const current = step;

        for (const p of pads) {
          if (
            p.active &&
            p.pattern.includes(current)
          ) {
            playSound(p, time);
          }
        }

        Tone.Draw.schedule(() => {
          shownStep = current;
        }, time);

        step = (step + 1) % 16;
      },
      "16n"
    );

    Tone.Transport.start("+0.1");

    soundReady = true;
    updateEcho();
    return true;
  })();

  try {
    return await audioPromise;
  } catch (err) {
    audioPromise = null;

    statusText.textContent =
      "SOUND ERROR: " +
      err.message;

    console.error(err);
    return false;
  }
}

async function pressPad(p) {
  // 第一次加载声音时也立刻给予视觉反馈。
  p.flash = millis() + 260;
  eyePulse = 1;

  if (!(await initSound())) {
    return;
  }

  if (mode === "LOOP") {
    p.active = !p.active;

    if (!p.active) {
      statusText.textContent =
        p.name + " / LOOP OFF";
      return;
    }
  }

  if (p.type === "voice") {
    p.repeat =
      lastVoice === p.i
        ? min(p.repeat + 1, 5)
        : 0;

    lastVoice = p.i;
    phrase.push(p.name);

    if (phrase.length > 12) {
      phrase.shift();
    }

    statusText.textContent =
      p.name +
      " / PITCH " +
      PITCH_DROP[p.repeat] +
      (
        mode === "LOOP"
          ? " / LOOP ON"
          : " / TRIGGER"
      );
  } else {
    statusText.textContent =
      p.name +
      " / " +
      (
        mode === "LOOP"
          ? "LOOP ON"
          : "TRIGGER"
      );
  }

  playSound(
    p,
    Tone.now() + 0.02
  );
}

function playSound(p, time) {
  p.cycle++;

  Tone.Draw.schedule(() => {
    p.flash = millis() + 150;
    eyePulse = max(eyePulse, 0.45);
  }, time);

  switch (p.type) {
    case "kick":
      kick.triggerAttackRelease(
        "C1",
        "8n",
        time,
        0.78
      );
      break;

    case "snare":
      snare.triggerAttackRelease(
        "16n",
        time,
        0.38
      );
      break;

    case "hat":
      hat.triggerAttackRelease(
        "32n",
        time,
        0.23
      );
      break;

    case "click":
      clickSynth.triggerAttackRelease(
        p.cycle % 2
          ? "G5"
          : "Eb5",
        "32n",
        time,
        0.30
      );
      break;

    case "bass": {
      const note =
        p.notes[
          (p.cycle - 1) %
          p.notes.length
        ];

      bass.triggerAttackRelease(
        note,
        "8n",
        time,
        0.48
      );
      break;
    }

    case "chord": {
      const notes =
        p.notes[
          (p.cycle - 1) %
          p.notes.length
        ];

      chords.triggerAttackRelease(
        notes,
        "2n",
        time,
        0.23
      );
      break;
    }

    case "voice": {
      const note = Tone.Frequency(
        p.note
      )
        .transpose(
          PITCH_DROP[p.repeat]
        )
        .toNote();

      voice.triggerAttackRelease(
        note,
        "8n",
        time,
        0.48
      );

      // 同一词声重复后，才加入逐渐明显的失真影子。
      if (p.repeat > 0) {
        ghostGain.gain.rampTo(
          GHOST_LEVEL[p.repeat],
          0.1
        );

        distortion.wet.rampTo(
          0.22 +
            p.repeat * 0.09,
          0.1
        );

        const shadow =
          Tone.Frequency(note)
            .transpose(
              p.repeat >= 3
                ? -1
                : 0
            )
            .toNote();

        ghost.triggerAttackRelease(
          shadow,
          "8n",
          time + 0.16,
          0.34
        );
      }

      break;
    }
  }
}

function updateEcho() {
  if (!soundReady) {
    return;
  }

  echoSend.gain.rampTo(
    pedalOn ? 0.55 : 0.24,
    0.08
  );

  echo.feedback.rampTo(
    pedalOn ? 0.67 : 0.32,
    0.08
  );
}