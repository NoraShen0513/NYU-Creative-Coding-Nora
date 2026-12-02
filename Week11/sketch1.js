// 这里只包含选摘，不会读取整份日记。
// tags 是为原型人工整理的关联词。
const RECORDS = [
  {date:"2020.06.15",text:"让自己生活在现实世界的方法：",tags:["现实","梦"]},
  {date:"2020.06.21",text:"我想要幸福，而自由是幸福的前提",tags:["自由","幸福","选择"]},
  {date:"2020.06.21",text:"自由不在于外界的束缚，而是能够凭借自己的意志行动",tags:["自由","选择","现实"]},
  {date:"2020.07.07",text:"我想用脚尖点过人潮上方彩色的雨伞",tags:["雨","自由","光"]},
  {date:"2020.07.13",text:"融化的棉花糖般的雨",tags:["雨","梦"]},
  {date:"2020.11.01",text:"我越来越少地听见她的声音，直至消失。某时我惊慌抬头，却是一片寂静，没有预料中的责难，我才真正感到了自由。",tags:["声音","自由","害怕"]},
  {date:"2021.03.26",text:"霎那间纷杂的回忆涌上心头，恍若彩色风暴席卷漫天花雨",tags:["雨","记忆","时间"]},
  {date:"2021.03.31",text:"那些虚幻的，并不存在的事物，以音乐、记忆得以感触，以文字、图画得以显形。",tags:["记忆","声音","梦"]},
  {date:"2021.04.04",text:"我望着窗上的影，对楼一盏孤独的暖色灯光，恰巧穿透我的心脏",tags:["窗","光","夜晚"]},
  {date:"2021.04.10",text:"我最最害怕的，是当我实现了原本想要的一切，却发现自己并不喜欢",tags:["害怕","选择","梦"]},
  {date:"2021.05.05",text:"咖啡的苦味弥散在记忆深处，将无数个夜晚相连。",tags:["记忆","夜晚"]},
  {date:"2021.05.18",text:"满电的小夜灯指示灯停留在蓝色，纤弱似无意闯过窗栏的月光；脑海深处渐渐浮现出旋律",tags:["窗","光","声音","夜晚"]},
  {date:"2021.07.18",text:"记忆是情感的载体。",tags:["记忆","情感"]},
  {date:"2021.09.16",text:"教学楼的一面被玻璃覆盖，像一座巨大的透明橱窗，陈列着许许多多的青春年少。",tags:["窗","现实","记忆"]},
  {date:"2022.03.12",text:"我们总有一天会相分离，但那些珍贵之物绝不能被遗忘。",tags:["记忆","遗忘","情感"]}
];

const stage = document.getElementById("stage");
const status = document.getElementById("status");
const query = document.getElementById("query");
const counter = document.getElementById("counter");

const nodes = new Map();
const traces = [];
const searches = [];
const links = [];
const refusalUsed = new Set();

let actionCount = 0;
let topZ = 4;
let audioCtx = null;
let visualTime = 0;

function audio(f = 240, seconds = .22) {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(60, f * .68), now + seconds
    );

    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.05, now + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, now + seconds);

    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + seconds + .02);
  } catch (e) {
    console.warn("Audio unavailable", e);
  }
}

function updateStatus(message) {
  status.textContent = message;
  counter.textContent =
    `VISIBLE ${String(nodes.size).padStart(2,"0")} · ` +
    `TRACES ${String(traces.length + searches.length).padStart(2,"0")}`;
}

function locate(parent, index) {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  const card = w < 700 ? 210 : 260;
  const base = parent ? parent.x + parent.el.offsetWidth / 2 : w / 2;
  const by = parent ? parent.y + 72 : 105;
  const angle = actionCount * 2.399 + index * 1.7;

  return {
    x: Math.max(
      8,
      Math.min(
        w - card - 8,
        base + Math.cos(angle) * (parent ? 210 : 235) - card / 2
      )
    ),
    y: Math.max(
      48,
      Math.min(h - 195, by + 90 + Math.sin(angle) * 110)
    )
  };
}

function openRecord(id, parent = null) {
  const old = nodes.get(id);

  if (old) {
    old.el.style.zIndex = ++topZ;
    old.el.animate(
      [{filter:"brightness(1.6)"},{filter:"brightness(1)"}],
      {duration:400}
    );
    return false;
  }

  const record = RECORDS[id];
  const point = locate(parent, id);
  const el = document.createElement("article");

  el.className = "window";
  el.style.left = point.x + "px";
  el.style.top = point.y + "px";
  el.style.zIndex = ++topZ;

  el.innerHTML = `
    <div class="bar">
      <span>FRAGMENT ${String(id + 1).padStart(3,"0")} / ${record.date}</span>
      <button class="close" aria-label="关闭窗口">×</button>
    </div>
    <div class="body">
      <div class="date">SOURCE / 素记 · 选摘</div>
      <div class="quote"></div>
      <div class="tags"></div>
      <button class="expand">↳ 展开关联</button>
    </div>`;

  el.querySelector(".quote").textContent = record.text;

  const node = {
    id,
    x:point.x,
    y:point.y,
    el,
    parent:parent?.id ?? null
  };

  el.querySelector(".close").onclick = () => closeRecord(node);

  const tags = el.querySelector(".tags");

  for (const tag of record.tags) {
    const b = document.createElement("button");
    b.textContent = tag;
    b.onclick = () => expand(node, tag);
    tags.appendChild(b);
  }

  el.querySelector(".expand").onclick = () => expand(node);
  drag(el.querySelector(".bar"), node);

  stage.appendChild(el);
  nodes.set(id, node);
  actionCount++;

  if (parent) {
    links.push({from:parent, to:node});
  }

  audio(190 + id * 19, .27);
  updateStatus(`打开 / ${record.tags[0]} · 继续展开词的关联`);
  return true;
}

function closeRecord(node) {
  if (!nodes.has(node.id)) return;

  const x = node.x + node.el.offsetWidth / 2;
  const y = node.y + 80;

  node.lastCenter = {
    x,
    y:node.y + node.el.offsetHeight / 2
  };
  node.closedAt = performance.now();

  traces.push({
    x,
    y,
    landing:Math.max(
      20,
      Math.min(
        stage.clientWidth - 20,
        x + (traces.length % 5 - 2) * 27
      )
    ),
    at:performance.now(),
    id:node.id
  });

  node.el.remove();
  nodes.delete(node.id);
  actionCount++;

  audio(150 + node.id * 7, .7);
  updateStatus("窗口已关闭 / 连接仍然留在下方");
}

function expand(node, tag = null) {
  const origin = RECORDS[node.id];
  const motifs = tag ? [tag] : origin.tags;

  const ranked = RECORDS.map((r, i) => ({
    i,
    score:
      r.tags.filter(t => motifs.includes(t)).length +
      (tag && r.text.includes(tag) ? .3 : 0)
  }))
    .filter(v => v.i !== node.id && v.score > 0 && !nodes.has(v.i))
    .sort((a, b) => b.score - a.score || a.i - b.i);

  if (!ranked.length) {
    updateStatus("这条路径暂时没有新的关联。试试其他词。");
    audio(120, .4);
    return;
  }

  // 预设的叙事反馈，并非系统真的产生意识。
  if (
    actionCount >= 8 &&
    motifs.some(t => ["记忆","害怕","遗忘"].includes(t)) &&
    !refusalUsed.has(node.id)
  ) {
    refusalUsed.add(node.id);
    node.el.classList.add("resist");
    updateStatus("索引迟疑 / 这些关联似乎不愿意立刻展开……");
    audio(100, .8);

    setTimeout(() => {
      if (!nodes.has(node.id)) return;
      node.el.classList.remove("resist");
      expand(node, tag);
    }, 1100);

    return;
  }

  let added = 0;

  for (const result of ranked) {
    if (added >= 3) break;
    if (openRecord(result.i, node)) added++;
  }

  updateStatus(
    `关联已展开 / ${tag || origin.tags.join(" · ")} · +${added}`
  );
}

function drag(bar, node) {
  let start = null;

  bar.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;

    start = {
      px:e.clientX,
      py:e.clientY,
      x:node.x,
      y:node.y
    };

    bar.setPointerCapture(e.pointerId);
    node.el.style.zIndex = ++topZ;
  });

  bar.addEventListener("pointermove", e => {
    if (!start) return;

    node.x = Math.max(
      2,
      Math.min(
        stage.clientWidth - node.el.offsetWidth - 2,
        start.x + e.clientX - start.px
      )
    );

    node.y = Math.max(
      32,
      Math.min(
        stage.clientHeight - node.el.offsetHeight - 18,
        start.y + e.clientY - start.py
      )
    );

    node.el.style.left = node.x + "px";
    node.el.style.top = node.y + "px";
  });

  bar.addEventListener("pointerup", () => start = null);
  bar.addEventListener("pointercancel", () => start = null);
}

function searchWord(word) {
  word = word.trim();
  if (!word) return;

  const matches = RECORDS.map((r, i) => ({
    i,
    score:
      (r.tags.includes(word) ? 4 : 0) +
      (r.text.includes(word) ? 2 : 0) +
      (r.tags.some(t => t.includes(word) || word.includes(t)) ? 1 : 0)
  }))
    .filter(v => v.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i);

  if (!matches.length) {
    updateStatus(
      `没有找到“${word}”。试试：记忆 / 雨 / 自由 / 声音 / 窗`
    );
    audio(110, .45);
    return;
  }

  searches.push({
    x:stage.clientWidth * .5 + (searches.length % 7 - 3) * 13,
    at:performance.now(),
    word
  });

  let count = 0;

  for (const match of matches) {
    if (count >= 3) break;
    if (openRecord(match.i)) count++;
  }

  audio(300, .18);
  updateStatus(
    `检索“${word}” / ${matches.length} 条相关选摘 · ${count} 个新窗口`
  );
}

document.getElementById("search").addEventListener("submit", e => {
  e.preventDefault();
  searchWord(query.value);
});

document.querySelectorAll("[data-q]").forEach(b => {
  b.addEventListener("click", () => {
    query.value = b.dataset.q;
    searchWord(query.value);
  });
});

stage.addEventListener("click", e => {
  if (e.target !== stage) return;

  const x = e.offsetX;
  const y = e.offsetY;

  if (y < stage.clientHeight - 92) return;

  const t = traces.findLast(
    t => Math.abs(t.landing - x) < 18
  );

  if (t) {
    audio(160 + t.id * 23, 1.15);
    updateStatus("残响 / 被关闭的片段仍能发声");
  }
});

function setup() {
  const c = createCanvas(stage.clientWidth, stage.clientHeight);
  c.parent(stage);
  pixelDensity(1);
}

function windowResized() {
  resizeCanvas(stage.clientWidth, stage.clientHeight);
}

function draw() {
  clear();
  visualTime += .02;

  const h = height;

  noStroke();
  fill(27, 42, 83, 80);

  for (let x = 24; x < width; x += 24) {
    for (let y = 54; y < h - 80; y += 24) {
      circle(x, y, 1.5);
    }
  }

  stroke(70, 99, 170, 120);
  line(0, h - 76, width, h - 76);

  // 窗口之间的红线。关闭窗口后，它仍会留下并下坠。
  for (const link of links) {
    const a = link.from;
    const b = link.to;

    const ax = a.lastCenter?.x ?? a.x + a.el.offsetWidth / 2;
    const ay = a.lastCenter?.y ?? a.y + a.el.offsetHeight / 2;
    const bx = b.lastCenter?.x ?? b.x + b.el.offsetWidth / 2;
    const by = b.lastCenter?.y ?? b.y + b.el.offsetHeight / 2;

    const closed = a.closedAt || b.closedAt;
    const fall = closed
      ? Math.min(
          1,
          (
            performance.now() -
            Math.min(a.closedAt || Infinity, b.closedAt || Infinity)
          ) / 1400
        )
      : 0;

    noFill();
    stroke(255, 82, 105, closed ? 100 : 145);
    strokeWeight(1.15);

    bezier(
      ax, ay,
      ax + (bx - ax) * .3, ay + 50 + fall * 120,
      bx - (bx - ax) * .3, by + fall * 300,
      bx, by + fall * (h - 35 - by)
    );
  }

  // 关闭窗口产生的线落进底部的痕迹区。
  for (let i = 0; i < traces.length; i++) {
    const t = traces[i];
    const progress = Math.min(
      1,
      (performance.now() - t.at) / 1250
    );
    const endY = t.y + (h - 38 - t.y) * progress;

    noFill();
    stroke(
      255, 70, 97,
      progress * (110 + (i % 4) * 22)
    );
    strokeWeight(i % 5 === 0 ? 1.8 : 1);

    const sway = Math.sin(visualTime * 1.4 + i * .7) * 5;

    bezier(
      t.x, t.y,
      t.x + sway, t.y + 70,
      t.landing - sway, endY - 45,
      t.landing, endY
    );

    noStroke();
    fill(255, 95, 115, progress * 160);
    circle(t.landing, endY, 3);
  }

  // 每次检索也会留下一条记录。
  for (let i = 0; i < searches.length; i++) {
    const t = searches[i];
    const drift = Math.sin(visualTime + i) * 10;

    stroke(255, 83, 111, 70);
    strokeWeight(1);

    bezier(
      t.x, 0,
      t.x + drift, 140,
      t.x - drift, h - 180,
      t.x, h - 35
    );
  }

  noStroke();
  fill(184, 133, 154, 150);
  textFont("Courier New");
  textSize(10);
  text("TRACE FIELD / CLOSED ≠ ERASED", 18, h - 14);
}