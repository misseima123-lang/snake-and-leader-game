import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const boardB64 = fs.readFileSync(path.join(root, 'src/assets/board.png')).toString('base64');
const titleB64 = fs.readFileSync(path.join(root, 'src/assets/title.png')).toString('base64');
const avatarB64 = fs.readFileSync(path.join(root, 'src/assets/avatar.png')).toString('base64');

const cssRaw = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8')
  .replace('@import "tailwindcss";', '')
  .trim();

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Snakes and Ladder</title>
<style>
${cssRaw}
</style>
</head>
<body data-state="title">
<div class="app-shell">
  <header class="game-header">
    <div class="title-lockup">
      <img id="titleImg" class="title-img" alt="Snakes and Ladder" src="data:image/png;base64,${titleB64}">
    </div>
    <button id="soundBtn" type="button" class="sound-btn" aria-pressed="true" aria-label="Sound on. Click to mute sound.">🔊 Sound on</button>
  </header>

  <div id="liveAssertive" class="sr-only" role="alert" aria-live="assertive"></div>

  <main>
    <section id="settingsScreen" class="settings-card" aria-labelledby="settings-heading">
      <h1 id="settings-heading" class="settings-heading">Set up your game</h1>
      <p class="settings-subtitle">Choose how to play, save the player names, and add your learning questions.</p>

      <div class="mode-grid" role="group" aria-label="Play modes">
        <button id="modeCpuBtn" type="button" class="mode-card" aria-pressed="true">
          <span class="mode-card-title">🤖 Versus computer</span>
          <span class="mode-card-desc">One human player and one automatic CPU.</span>
        </button>
        <button id="modeLocalBtn" type="button" class="mode-card" aria-pressed="false">
          <span class="mode-card-title">👥 Various players</span>
          <span class="mode-card-desc">2 to 5 local players sharing one device.</span>
        </button>
      </div>

      <div id="countRow" class="count-row" role="group" aria-label="Number of local players" hidden>
        <span class="count-label">Players:</span>
        <button type="button" class="count-btn" data-count="2" aria-pressed="true" aria-label="2 players">2</button>
        <button type="button" class="count-btn" data-count="3" aria-pressed="false" aria-label="3 players">3</button>
        <button type="button" class="count-btn" data-count="4" aria-pressed="false" aria-label="4 players">4</button>
        <button type="button" class="count-btn" data-count="5" aria-pressed="false" aria-label="5 players">5</button>
      </div>

      <div class="names-section">
        <h2 class="section-heading">Player names (optional)</h2>
        <div id="namesGrid" class="names-grid"></div>
        <div class="names-actions">
          <button id="saveNamesBtn" type="button" class="btn-3d btn-green">Save player names</button>
          <span id="namesStatus" class="save-status" role="status" aria-live="polite">Names are optional.</span>
        </div>
      </div>

      <details class="editor-details">
        <summary class="editor-summary">
          <span id="editorSummaryText">Add or edit my questions (0/20 saved)</span>
        </summary>
        <div class="editor-body">
          <div class="bulk-grid">
            <div class="name-field">
              <label for="bulkQuestions">Questions, one per line</label>
              <textarea id="bulkQuestions" class="text-area" placeholder="What is 2 + 2?&#10;What is the capital of France?"></textarea>
            </div>
            <div class="name-field">
              <label for="bulkAnswers">Answers, one per line</label>
              <textarea id="bulkAnswers" class="text-area" placeholder="4&#10;Paris"></textarea>
            </div>
          </div>
          <div class="names-actions">
            <button id="saveBulkBtn" type="button" class="btn-3d btn-blue">Save bulk questions</button>
          </div>
          <div class="single-editor">
            <h3 class="section-heading">Single-square editor (squares 1–20)</h3>
            <div class="single-grid">
              <div class="name-field">
                <label for="singleSquareSelect">Square</label>
                <select id="singleSquareSelect" class="select-input"></select>
              </div>
              <div class="name-field">
                <label for="singleQInput">Question</label>
                <input id="singleQInput" type="text" class="text-input" placeholder="Question for square 1">
              </div>
              <div class="name-field">
                <label for="singleAInput">Exact answer</label>
                <input id="singleAInput" type="text" class="text-input" placeholder="Exact answer for square 1">
              </div>
            </div>
            <div class="names-actions">
              <button id="saveSingleBtn" type="button" class="btn-3d btn-green">Save this square</button>
              <button id="clearSingleBtn" type="button" class="btn-3d btn-slate">Clear this square</button>
            </div>
          </div>
          <div id="qStatus" class="save-status" role="status" aria-live="polite"></div>
        </div>
      </details>

      <button id="startBtn" type="button" class="btn-3d btn-green btn-start" data-start="true">Start the game ▶</button>
    </section>

    <section id="gameScreen" class="game-layout" hidden>
      <div class="board-column">
        <div class="board-toolbar">
          <button id="backBtn" type="button" class="btn-3d btn-blue">← Back to settings</button>
          <button id="restartBtn" type="button" class="btn-3d btn-slate">↻ Restart game</button>
        </div>

        <div id="boardPlayZone" class="board-play-zone">
          <div class="board-frame-outer">
            <div class="board-stage" role="region" aria-label="Snakes and Ladder game board, 5 by 4 serpentine grid from square 1 to square 20">
              <img id="boardImg" class="board-art-img" alt="" src="data:image/png;base64,${boardB64}">
              <div id="boardGrid" class="board-grid"></div>
              <div id="snakeCry" class="snake-cry-overlay" aria-hidden="true" hidden>😭</div>
            </div>
          </div>
          <div class="starting-dock" aria-label="Starting dock for player tokens">
            <span class="dock-label">Starting Dock</span>
            <div id="dockSlots" class="dock-slots"></div>
          </div>
          <div id="tokensLayer" class="tokens-layer" aria-hidden="true"></div>
        </div>
      </div>

      <div class="panel-column">
        <aside class="control-panel" aria-label="Game controls and scores">
          <div class="turn-banner">
            <div class="turn-kicker">CURRENT TURN</div>
            <div id="turnName" class="turn-player-name">—</div>
          </div>
          <div id="statusBox" class="status-box" role="status" aria-live="polite">Click the dice to roll.</div>
          <div class="dice-stage">
            <div class="avatar-wrap">
              <div class="avatar-q-marks" aria-hidden="true">
                <span class="floating-q">?</span>
                <span class="floating-q">?</span>
                <span class="floating-q">?</span>
              </div>
              <div class="avatar-box">
                <img id="avatarImg" class="avatar-img" alt="Friendly snake mascot beside the dice" src="data:image/png;base64,${avatarB64}">
              </div>
            </div>
            <button id="diceBtn" type="button" class="dice-btn" aria-label="Roll the 3D dice. Currently showing 1.">
              <span id="diceCube" class="dice-cube" style="transform: rotateX(-12deg) rotateY(16deg);" aria-hidden="true"></span>
            </button>
          </div>
          <button id="moveBtn" type="button" class="btn-3d btn-green move-cta" hidden>Move</button>
          <ul id="playerList" class="player-list" aria-label="Player scores and trophies"></ul>
        </aside>
        <footer class="signature-footer">
          <p class="sig-name">Dr.Abir Wafa</p>
          <p class="sig-title">Head of EdTech at Edulixa</p>
        </footer>
      </div>
    </section>
  </main>
</div>

<div id="qModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="qModalTitle" hidden>
  <div class="modal-card">
    <h2 id="qModalTitle" class="modal-title">Square question</h2>
    <p id="qModalQuestion" class="modal-question"></p>
    <form id="qModalForm">
      <div class="name-field">
        <label for="qModalInput">Your answer</label>
        <input id="qModalInput" type="text" class="text-input" placeholder="Type your answer" autocomplete="off">
      </div>
      <div id="qModalFeedback" class="modal-feedback" role="status" aria-live="polite"></div>
      <div class="modal-actions">
        <button id="qModalClose" type="button" class="btn-3d btn-slate">Close</button>
        <button type="submit" class="btn-3d btn-green">Check my answer</button>
      </div>
    </form>
  </div>
</div>

<div id="victoryOverlay" class="victory-overlay" role="dialog" aria-modal="true" aria-labelledby="victoryHeading" hidden>
  <div id="confettiLayer" class="confetti-layer" aria-hidden="true"></div>
  <div class="victory-card">
    <div class="victory-trophy" aria-hidden="true">🏆</div>
    <h2 id="victoryHeading" class="victory-heading">Victory!</h2>
    <p id="victoryDetail" class="victory-detail"></p>
    <button id="playAgainBtn" type="button" class="btn-3d btn-green btn-start">Play again</button>
  </div>
</div>

<script>
(function() {
  "use strict";
  const STORAGE_NAMES = "snakeTrailNames";
  const STORAGE_QUESTIONS = "snakeTrailQuestions";
  const PLAYER_COLORS = ["#ff5d66", "#1878ee", "#18a75b", "#8a4de1", "#ef8b20"];
  const COL_COLORS = ["#18a75b", "#1878ee", "#8a4de1", "#ff5d66", "#ef8b20"];
  const BOARD_ROWS = [
    [20, 19, 18, 17, 16],
    [11, 12, 13, 14, 15],
    [10, 9, 8, 7, 6],
    [1, 2, 3, 4, 5]
  ];
  const LADDERS = { 2: 9, 7: 14, 12: 19 };
  const SNAKES = { 11: 10, 13: 8, 15: 6 };
  const DICE_PIPS = {
    1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
  };
  const DICE_ROT = {
    1: { x: -12, y: 16 }, 2: { x: -12, y: -164 }, 3: { x: -12, y: -74 },
    4: { x: -12, y: 106 }, 5: { x: -102, y: 16 }, 6: { x: 78, y: 16 }
  };
  const CONFETTI_COLORS = ["#ffe175", "#ff5d66", "#40e8ff", "#18a75b", "#a855f7", "#fb923c"];

  const esc = (s) => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const sanitizeName = (v) => typeof v === "string" ? v.trim().slice(0, 22) : "";
  const normAns = (v) => String(v).trim().replace(/\\s+/g, " ").toLowerCase();

  function safeLoadNames() {
    const def = ["", "", "", "", ""];
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_NAMES) || "null");
      if (!Array.isArray(p)) return def;
      return def.map((_, i) => sanitizeName(p[i]));
    } catch { return def; }
  }
  function safeLoadQuestions() {
    const def = Array.from({ length: 20 }, () => ({ q: "", a: "" }));
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_QUESTIONS) || "null");
      if (!Array.isArray(p)) return def;
      return def.map((_, i) => {
        const it = p[i];
        if (!it || typeof it !== "object") return { q: "", a: "" };
        return { q: typeof it.q === "string" ? it.q.trim() : "", a: typeof it.a === "string" ? it.a.trim() : "" };
      });
    } catch { return def; }
  }

  let audioCtx = null;
  function tone(freq, off, dur, type, vol, endFreq) {
    if (!state.soundOn) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      if (!audioCtx) audioCtx = new Ctor();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime + off;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    } catch {}
  }
  function sfx(name) {
    if (!state.soundOn) return;
    if (name === "save") { tone(523.25,0,0.1,"triangle",0.13); tone(659.25,0.08,0.14,"triangle",0.14); }
    else if (name === "roll") { for (let i=0;i<6;i++) tone(220+(i%3)*110+i*28,i*0.085,0.06,"square",0.06,160); }
    else if (name === "step") tone(420,0,0.09,"sine",0.12,620);
    else if (name === "blocked") { tone(240,0,0.14,"sawtooth",0.09,175); tone(185,0.12,0.16,"sawtooth",0.08,130); }
    else if (name === "ladder") [392,494,587,659,784,988].forEach((f,i)=>tone(f,i*0.065,0.14,"triangle",0.13));
    else if (name === "snake") [620,520,415,320,235,170].forEach((f,i)=>tone(f,i*0.07,0.13,"sawtooth",0.085,f*0.85));
    else if (name === "wrong") { tone(260,0,0.15,"square",0.07,210); tone(196,0.14,0.22,"square",0.07,150); }
    else if (name === "correct") { tone(523,0,0.12,"triangle",0.14); tone(659,0.09,0.12,"triangle",0.14); tone(784,0.18,0.22,"triangle",0.15); }
    else if (name === "trophy") [587,784,988,1175].forEach((f,i)=>tone(f,i*0.08,0.22,"sine",0.14));
    else if (name === "victory") [[523,0,0.14],[659,0.13,0.14],[784,0.26,0.14],[1046,0.4,0.28],[784,0.65,0.12],[1046,0.78,0.5]].forEach(([f,t,d])=>{ tone(f,t,d,"triangle",0.16); tone(f*0.5,t,d,"sine",0.08); });
  }

  const initialNames = safeLoadNames();
  const state = {
    mode: "cpu",
    playerCount: 2,
    savedNames: [...initialNames],
    draftNames: [...initialNames],
    namesDirty: false,
    players: [],
    activeIndex: 0,
    rolledValue: null,
    awaitingMove: false,
    busy: false,
    soundOn: true,
    questions: safeLoadQuestions(),
    openSquare: null,
    gameOver: false,
    spinTurn: 0,
    diceVal: 1,
    timers: [],
    runId: 0
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    soundBtn: $("soundBtn"),
    live: $("liveAssertive"),
    settings: $("settingsScreen"),
    game: $("gameScreen"),
    modeCpu: $("modeCpuBtn"),
    modeLocal: $("modeLocalBtn"),
    countRow: $("countRow"),
    namesGrid: $("namesGrid"),
    saveNamesBtn: $("saveNamesBtn"),
    namesStatus: $("namesStatus"),
    editorSummary: $("editorSummaryText"),
    bulkQ: $("bulkQuestions"),
    bulkA: $("bulkAnswers"),
    saveBulkBtn: $("saveBulkBtn"),
    sqSelect: $("singleSquareSelect"),
    sqQ: $("singleQInput"),
    sqA: $("singleAInput"),
    saveSingleBtn: $("saveSingleBtn"),
    clearSingleBtn: $("clearSingleBtn"),
    qStatus: $("qStatus"),
    startBtn: $("startBtn"),
    backBtn: $("backBtn"),
    restartBtn: $("restartBtn"),
    boardZone: $("boardPlayZone"),
    boardGrid: $("boardGrid"),
    dockSlots: $("dockSlots"),
    tokensLayer: $("tokensLayer"),
    snakeCry: $("snakeCry"),
    turnName: $("turnName"),
    statusBox: $("statusBox"),
    diceBtn: $("diceBtn"),
    diceCube: $("diceCube"),
    moveBtn: $("moveBtn"),
    playerList: $("playerList"),
    qModal: $("qModal"),
    qModalTitle: $("qModalTitle"),
    qModalQuestion: $("qModalQuestion"),
    qModalForm: $("qModalForm"),
    qModalInput: $("qModalInput"),
    qModalFeedback: $("qModalFeedback"),
    qModalClose: $("qModalClose"),
    victoryOverlay: $("victoryOverlay"),
    confettiLayer: $("confettiLayer"),
    victoryDetail: $("victoryDetail"),
    playAgainBtn: $("playAgainBtn")
  };

  const announce = (msg) => { el.live.textContent = ""; setTimeout(() => { el.live.textContent = msg; }, 10); };
  function clearTimers() {
    state.runId += 1;
    state.timers.forEach((id) => clearTimeout(id));
    state.timers = [];
  }
  function schedule(fn, ms, rid) {
    const id = setTimeout(() => { if (state.runId === rid) fn(); }, ms);
    state.timers.push(id);
  }
  function setStatus(msg) { el.statusBox.textContent = msg; }
  function savedNamesCount(arr) { return arr.slice(0,5).filter((n) => sanitizeName(n).length > 0).length; }
  function hasQ(sq) { const r = state.questions[sq - 1]; return !!(r && r.q.trim() && r.a.trim()); }

  function buildDiceFaces() {
    let html = "";
    for (let f = 1; f <= 6; f++) {
      const pips = DICE_PIPS[f];
      html += '<span class="dice-face face-' + f + '">';
      for (let i = 0; i < 9; i++) {
        html += '<span class="dice-pip-slot">' + (pips.includes(i) ? '<span class="dice-pip"></span>' : '') + '</span>';
      }
      html += '</span>';
    }
    el.diceCube.innerHTML = html;
  }

  function buildSquareSelect() {
    el.sqSelect.innerHTML = Array.from({ length: 20 }, (_, i) => '<option value="' + (i + 1) + '">Square ' + (i + 1) + '</option>').join("");
    loadSingleEditor(1);
  }
  function loadSingleEditor(sq) {
    const r = state.questions[sq - 1] || { q: "", a: "" };
    el.sqQ.value = r.q;
    el.sqA.value = r.a;
    el.sqQ.placeholder = "Question for square " + sq;
    el.sqA.placeholder = "Exact answer for square " + sq;
  }
  function updateEditorCount() {
    const c = state.questions.filter((r) => r.q.trim() && r.a.trim()).length;
    el.editorSummary.textContent = "Add or edit my questions (" + c + "/20 saved)";
  }

  function renderNameInputs() {
    const n = state.mode === "cpu" ? 1 : state.playerCount;
    let html = "";
    for (let i = 0; i < n; i++) {
      const label = state.mode === "cpu" ? "Player 1 name" : "Player " + (i + 1) + " name";
      html += '<div class="name-field"><label for="pn-' + i + '"><span class="color-dot" style="background:' + PLAYER_COLORS[i] + '" aria-hidden="true"></span>' + label + '</label>' +
              '<input id="pn-' + i + '" class="text-input" type="text" maxlength="22" placeholder="P' + (i + 1) + '" value="' + esc(state.draftNames[i] || "") + '" data-idx="' + i + '"></div>';
    }
    if (state.mode === "cpu") {
      html += '<div class="name-field"><label for="pn-cpu"><span class="color-dot" style="background:' + PLAYER_COLORS[1] + '" aria-hidden="true"></span>Opponent</label>' +
              '<input id="pn-cpu" class="text-input" type="text" value="CPU" readonly aria-readonly="true"></div>';
    }
    el.namesGrid.innerHTML = html;
    el.namesGrid.querySelectorAll("input[data-idx]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.idx);
        state.draftNames[idx] = inp.value.slice(0, 22);
        state.namesDirty = true;
        el.namesStatus.textContent = "Unsaved changes";
        el.namesStatus.classList.add("dirty");
      });
    });
  }

  function buildPlayers() {
    const src = state.namesDirty ? state.draftNames : state.savedNames;
    if (state.mode === "cpu") {
      return [
        { id: 0, label: "1", name: sanitizeName(src[0]) || "P1", color: PLAYER_COLORS[0], isCpu: false, pos: 0, trophies: 0, earned: new Set() },
        { id: 1, label: "CPU", name: "CPU", color: PLAYER_COLORS[1], isCpu: true, pos: 0, trophies: 0, earned: new Set() }
      ];
    }
    return Array.from({ length: state.playerCount }, (_, i) => ({
      id: i, label: String(i + 1), name: sanitizeName(src[i]) || ("P" + (i + 1)), color: PLAYER_COLORS[i], isCpu: false, pos: 0, trophies: 0, earned: new Set()
    }));
  }

  function buildBoard() {
    el.boardGrid.innerHTML = "";
    BOARD_ROWS.forEach((row) => {
      row.forEach((sq, colIdx) => {
        const cell = document.createElement("div");
        cell.className = "board-cell";
        cell.dataset.square = String(sq);
        cell.setAttribute("aria-label", "Square " + sq);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "q-btn" + (sq === 10 ? " square-10" : "") + (hasQ(sq) ? " has-question" : "");
        btn.style.backgroundColor = COL_COLORS[colIdx];
        btn.setAttribute("aria-label", "Open question for square " + sq);
        btn.innerHTML = '<span aria-hidden="true">?</span>';
        btn.addEventListener("click", () => openQuestion(sq));
        cell.appendChild(btn);
        el.boardGrid.appendChild(cell);
      });
    });
  }

  function refreshQuestionButtons() {
    const active = state.players[state.activeIndex];
    const allow = !!(active && !active.isCpu && !state.busy && !state.gameOver);
    el.boardGrid.querySelectorAll(".board-cell").forEach((cell) => {
      const sq = Number(cell.dataset.square);
      const btn = cell.querySelector(".q-btn");
      if (!btn) return;
      btn.classList.toggle("has-question", hasQ(sq));
      btn.disabled = !allow;
    });
  }

  function buildDockAndTokens() {
    el.dockSlots.innerHTML = state.players.map((p) => '<div class="dock-slot" data-slot="' + p.id + '" aria-hidden="true"></div>').join("");
    el.tokensLayer.innerHTML = state.players.map((p) =>
      '<div class="player-token' + (p.isCpu ? ' cpu-token' : '') + '" data-token="' + p.id + '" style="background:radial-gradient(circle at 30% 25%, rgba(255,255,255,0.45) 0%, ' + p.color + ' 46%, rgba(0,0,0,0.35) 100%)">' + esc(p.label) + '</div>'
    ).join("");
  }

  function clusterOffset(n, idx, size) {
    if (n <= 1) return { dx: 0, dy: 0 };
    const s = Math.round(size * 0.54);
    if (n === 2) return idx === 0 ? { dx: -s * 0.72, dy: 0 } : { dx: s * 0.72, dy: 0 };
    if (n === 3) return [{ dx: -s*0.72, dy: -s*0.56 }, { dx: s*0.72, dy: -s*0.56 }, { dx: 0, dy: s*0.62 }][idx] || { dx: 0, dy: 0 };
    if (n === 4) return [{ dx: -s*0.7, dy: -s*0.62 }, { dx: s*0.7, dy: -s*0.62 }, { dx: -s*0.7, dy: s*0.62 }, { dx: s*0.7, dy: s*0.62 }][idx] || { dx: 0, dy: 0 };
    return [{ dx: -s*0.85, dy: -s*0.76 }, { dx: s*0.85, dy: -s*0.76 }, { dx: -s*0.85, dy: s*0.76 }, { dx: s*0.85, dy: s*0.76 }, { dx: 0, dy: 0 }][idx] || { dx: 0, dy: 0 };
  }

  function positionTokens(hopId) {
    const zRect = el.boardZone.getBoundingClientRect();
    const size = Math.max(24, Math.min(42, window.innerWidth * 0.04));
    const half = size / 2;
    const groups = new Map();
    state.players.forEach((p) => {
      if (!groups.has(p.pos)) groups.set(p.pos, []);
      groups.get(p.pos).push(p);
    });
    const active = state.players[state.activeIndex];
    state.players.forEach((p) => {
      const tok = el.tokensLayer.querySelector('[data-token="' + p.id + '"]');
      if (!tok) return;
      tok.style.width = size + "px";
      tok.style.height = size + "px";
      tok.classList.toggle("active-token", active && active.id === p.id);
      let x = -999, y = -999;
      if (p.pos === 0) {
        const slot = el.dockSlots.querySelector('[data-slot="' + p.id + '"]');
        if (slot) { const r = slot.getBoundingClientRect(); x = r.left - zRect.left + r.width / 2; y = r.top - zRect.top + r.height / 2; }
      } else {
        const cell = el.boardGrid.querySelector('[data-square="' + p.pos + '"]');
        if (cell) {
          const r = cell.getBoundingClientRect();
          const grp = groups.get(p.pos) || [p];
          const off = clusterOffset(grp.length, grp.indexOf(p), size);
          x = r.left - zRect.left + r.width / 2 + off.dx;
          y = r.top - zRect.top + r.height / 2 + off.dy;
        }
      }
      tok.style.transform = "translate3d(" + (x - half) + "px, " + (y - half) + "px, 0)";
      if (hopId === p.id) {
        tok.classList.remove("hopping");
        void tok.offsetWidth;
        tok.classList.add("hopping");
      }
    });
  }

  function renderPanel() {
    const active = state.players[state.activeIndex];
    el.turnName.textContent = active ? active.name : "—";
    el.diceBtn.disabled = !active || active.isCpu || state.busy || state.awaitingMove || state.gameOver;
    el.diceBtn.setAttribute("aria-label", "Roll the 3D dice. Currently showing " + state.diceVal + ".");
    if (state.awaitingMove && state.rolledValue !== null && active && !active.isCpu && !state.gameOver) {
      el.moveBtn.hidden = false;
      el.moveBtn.textContent = "Move " + state.rolledValue + " " + (state.rolledValue === 1 ? "space" : "spaces");
    } else {
      el.moveBtn.hidden = true;
    }
    el.playerList.innerHTML = state.players.map((p, idx) => {
      const act = idx === state.activeIndex;
      return '<li class="player-row' + (act ? ' active' : '') + '"' + (act ? ' style="border-color:' + p.color + '" aria-current="true"' : '') + '>' +
             '<span class="player-row-left"><span class="color-dot" style="background:' + p.color + '" aria-hidden="true"></span>' +
             '<span class="player-row-name">' + esc(p.name) + '</span></span>' +
             '<span class="player-row-trophy">🏆 ' + p.trophies + '/5</span></li>';
    }).join("");
    refreshQuestionButtons();
  }

  function declareVictory(name, reason, moveTo20, winId) {
    clearTimers();
    if (moveTo20 && winId !== undefined) {
      const p = state.players.find((pl) => pl.id === winId);
      if (p) { p.pos = 20; positionTokens(); }
    }
    state.gameOver = true; state.busy = false; state.awaitingMove = false;
    document.body.dataset.state = "gameover";
    el.qModal.hidden = true; state.openSquare = null;
    sfx("victory");
    el.victoryDetail.textContent = name + " " + reason;
    let conf = "";
    for (let i = 0; i < 90; i++) {
      conf += '<span class="confetti-piece" style="left:' + ((i * 11.3) % 100) + '%;background:' + CONFETTI_COLORS[i % CONFETTI_COLORS.length] + ';animation-delay:' + ((i * 0.17) % 3.2) + 's;animation-duration:' + (2.6 + (i % 5) * 0.45) + 's;width:' + (8 + (i % 4) * 3) + 'px;height:' + (12 + (i % 3) * 5) + 'px;"></span>';
    }
    el.confettiLayer.innerHTML = conf;
    el.victoryOverlay.hidden = false;
    announce("Victory! " + name + " " + reason);
    renderPanel();
  }

  function nextTurn() {
    state.busy = false;
    state.activeIndex = (state.activeIndex + 1) % state.players.length;
    const p = state.players[state.activeIndex];
    setStatus(p && p.isCpu ? p.name + " is getting ready to roll..." : "Click the dice to roll.");
    renderPanel();
    positionTokens();
    maybeCpuTurn();
  }

  function executeMove(playerId, roll) {
    const p = state.players.find((pl) => pl.id === playerId);
    if (!p || state.gameOver) return;
    const rid = state.runId;
    const target = p.pos + roll;
    if (target > 20) {
      state.busy = true; state.awaitingMove = false; state.rolledValue = null;
      const msg = p.name + " needs an exact roll. The token stays put.";
      setStatus(msg); announce(msg); sfx("blocked"); renderPanel();
      schedule(nextTurn, 1050, rid);
      return;
    }
    state.busy = true; state.awaitingMove = false; state.rolledValue = null;
    setStatus(p.name + " moves " + roll + " " + (roll === 1 ? "space" : "spaces") + "...");
    renderPanel();
    const steps = [];
    for (let s = p.pos + 1; s <= target; s++) steps.push(s);
    steps.forEach((sq, idx) => {
      schedule(() => { p.pos = sq; sfx("step"); positionTokens(p.id); }, idx * 360, rid);
    });
    schedule(() => {
      if (Object.prototype.hasOwnProperty.call(LADDERS, target)) {
        const dest = LADDERS[target];
        const msg = "Ladder! " + p.name + " climbs to square " + dest + ".";
        setStatus(msg); announce(msg); sfx("ladder");
        p.pos = dest; positionTokens(p.id);
        schedule(() => dest === 20 ? declareVictory(p.name, "reached square 20!", false) : nextTurn(), 850, rid);
      } else if (Object.prototype.hasOwnProperty.call(SNAKES, target)) {
        const dest = SNAKES[target];
        const msg = "Oh no! A snake bites " + p.name + " and slides the token down to square " + dest + ".";
        setStatus(msg); announce(msg); sfx("snake");
        el.snakeCry.hidden = false;
        schedule(() => { p.pos = dest; positionTokens(p.id); }, 260, rid);
        schedule(() => { el.snakeCry.hidden = true; nextTurn(); }, 1150, rid);
      } else if (target === 20) {
        declareVictory(p.name, "reached square 20!", false);
      } else {
        nextTurn();
      }
    }, steps.length * 360 + 140, rid);
  }

  function rollDice(autoCpu) {
    const active = state.players[state.activeIndex];
    if (!active || state.busy || state.awaitingMove || state.gameOver) return;
    if (active.isCpu && !autoCpu) return;
    const rid = state.runId;
    const val = Math.floor(Math.random() * 6) + 1;
    state.diceVal = val;
    state.spinTurn += 1;
    const r = DICE_ROT[val];
    state.busy = true;
    el.diceCube.style.transform = "rotateX(" + (r.x + state.spinTurn * 720) + "deg) rotateY(" + (r.y + state.spinTurn * 720) + "deg)";
    setStatus(active.name + " is rolling the dice...");
    sfx("roll");
    renderPanel();
    schedule(() => {
      state.busy = false;
      state.rolledValue = val;
      if (active.isCpu) {
        setStatus(active.name + " rolled a " + val + "!");
        announce(active.name + " rolled a " + val + ".");
        renderPanel();
        schedule(() => executeMove(active.id, val), 650, rid);
      } else {
        state.awaitingMove = true;
        setStatus(active.name + " rolled a " + val + ". Click the green button to move.");
        announce(active.name + " rolled a " + val + ". Ready to move.");
        renderPanel();
      }
    }, 1020, rid);
  }

  function maybeCpuTurn() {
    if (state.gameOver || state.busy || state.awaitingMove || el.game.hidden) return;
    const active = state.players[state.activeIndex];
    if (!active || !active.isCpu) return;
    const rid = state.runId;
    schedule(() => rollDice(true), 700, rid);
  }

  function openQuestion(sq) {
    const active = state.players[state.activeIndex];
    if (!active || active.isCpu || state.busy || state.gameOver) return;
    if (!hasQ(sq)) {
      const msg = "No question is saved for square " + sq + " yet. Add it in settings.";
      setStatus(msg); announce(msg); return;
    }
    state.openSquare = sq;
    el.qModalTitle.textContent = "Square " + sq + " question";
    el.qModalQuestion.textContent = state.questions[sq - 1].q;
    el.qModalInput.value = "";
    el.qModalFeedback.textContent = "";
    el.qModalFeedback.className = "modal-feedback";
    el.qModal.hidden = false;
    setTimeout(() => el.qModalInput.focus(), 10);
  }

  function startGame() {
    clearTimers();
    el.snakeCry.hidden = true;
    el.victoryOverlay.hidden = true;
    el.qModal.hidden = true;
    state.players = buildPlayers();
    state.activeIndex = 0; state.rolledValue = null; state.awaitingMove = false;
    state.busy = false; state.gameOver = false; state.openSquare = null;
    document.body.dataset.state = "playing";
    el.settings.hidden = true; el.game.hidden = false;
    setStatus("Click the dice to roll.");
    buildBoard(); buildDockAndTokens(); renderPanel();
    requestAnimationFrame(() => positionTokens());
    window.scrollTo(0, 0);
    announce("Game started. Click the dice to roll.");
  }

  el.soundBtn.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    el.soundBtn.setAttribute("aria-pressed", String(state.soundOn));
    el.soundBtn.textContent = state.soundOn ? "🔊 Sound on" : "🔇 Sound off";
    el.soundBtn.setAttribute("aria-label", state.soundOn ? "Sound on. Click to mute sound." : "Sound off. Click to turn sound on.");
  });
  el.modeCpu.addEventListener("click", () => {
    state.mode = "cpu";
    el.modeCpu.setAttribute("aria-pressed", "true");
    el.modeLocal.setAttribute("aria-pressed", "false");
    el.countRow.hidden = true; renderNameInputs();
  });
  el.modeLocal.addEventListener("click", () => {
    state.mode = "local";
    el.modeCpu.setAttribute("aria-pressed", "false");
    el.modeLocal.setAttribute("aria-pressed", "true");
    el.countRow.hidden = false; renderNameInputs();
  });
  el.countRow.querySelectorAll(".count-btn").forEach((b) => {
    b.addEventListener("click", () => {
      state.playerCount = Number(b.dataset.count);
      el.countRow.querySelectorAll(".count-btn").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderNameInputs();
    });
  });
  el.saveNamesBtn.addEventListener("click", () => {
    const cleaned = state.draftNames.map(sanitizeName);
    state.savedNames = [...cleaned]; state.draftNames = [...cleaned]; state.namesDirty = false;
    try { localStorage.setItem(STORAGE_NAMES, JSON.stringify(cleaned)); } catch {}
    const c = savedNamesCount(cleaned);
    el.namesStatus.textContent = "✓ " + c + " names saved";
    el.namesStatus.classList.remove("dirty");
    sfx("save");
  });
  el.saveBulkBtn.addEventListener("click", () => {
    const ql = el.bulkQ.value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
    const al = el.bulkA.value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
    if (ql.length === 0 && al.length === 0) {
      el.qStatus.textContent = "Please enter at least 1 question and 1 matching answer.";
      el.qStatus.className = "save-status error"; return;
    }
    if (ql.length !== al.length) {
      el.qStatus.textContent = "Please match line counts: " + ql.length + " question lines and " + al.length + " answer lines.";
      el.qStatus.className = "save-status error"; return;
    }
    if (ql.length > 20) {
      el.qStatus.textContent = "You can import at most 20 questions (one for each square).";
      el.qStatus.className = "save-status error"; return;
    }
    for (let i = 0; i < ql.length; i++) state.questions[i] = { q: ql[i], a: al[i] };
    try { localStorage.setItem(STORAGE_QUESTIONS, JSON.stringify(state.questions)); } catch {}
    el.qStatus.textContent = "✓ Saved " + ql.length + " question" + (ql.length === 1 ? "" : "s") + " (squares 1–" + ql.length + ").";
    el.qStatus.className = "save-status";
    loadSingleEditor(Number(el.sqSelect.value)); updateEditorCount(); sfx("save");
  });
  el.sqSelect.addEventListener("change", () => loadSingleEditor(Number(el.sqSelect.value)));
  el.saveSingleBtn.addEventListener("click", () => {
    const sq = Number(el.sqSelect.value);
    const q = el.sqQ.value.trim(), a = el.sqA.value.trim();
    if (!q || !a) {
      el.qStatus.textContent = "Please enter both a question and an exact answer for square " + sq + ".";
      el.qStatus.className = "save-status error"; return;
    }
    state.questions[sq - 1] = { q, a };
    try { localStorage.setItem(STORAGE_QUESTIONS, JSON.stringify(state.questions)); } catch {}
    el.qStatus.textContent = "✓ Saved question for square " + sq + ".";
    el.qStatus.className = "save-status"; updateEditorCount(); sfx("save");
  });
  el.clearSingleBtn.addEventListener("click", () => {
    const sq = Number(el.sqSelect.value);
    state.questions[sq - 1] = { q: "", a: "" };
    el.sqQ.value = ""; el.sqA.value = "";
    try { localStorage.setItem(STORAGE_QUESTIONS, JSON.stringify(state.questions)); } catch {}
    el.qStatus.textContent = "Cleared question for square " + sq + ".";
    el.qStatus.className = "save-status"; updateEditorCount(); sfx("save");
  });

  el.startBtn.addEventListener("click", startGame);
  el.restartBtn.addEventListener("click", startGame);
  el.playAgainBtn.addEventListener("click", startGame);
  el.backBtn.addEventListener("click", () => {
    clearTimers();
    el.snakeCry.hidden = true; el.qModal.hidden = true; el.victoryOverlay.hidden = true;
    state.busy = false; state.awaitingMove = false; state.gameOver = false; state.openSquare = null;
    document.body.dataset.state = "title";
    el.game.hidden = true; el.settings.hidden = false;
    window.scrollTo(0, 0);
    updateEditorCount();
  });
  el.diceBtn.addEventListener("click", () => rollDice(false));
  el.moveBtn.addEventListener("click", () => {
    const active = state.players[state.activeIndex];
    if (!active || active.isCpu || state.rolledValue === null || state.busy || state.gameOver) return;
    executeMove(active.id, state.rolledValue);
  });
  el.qModalClose.addEventListener("click", () => { el.qModal.hidden = true; state.openSquare = null; });
  el.qModal.addEventListener("click", (e) => { if (e.target === el.qModal) { el.qModal.hidden = true; state.openSquare = null; } });
  el.qModalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const sq = state.openSquare;
    const active = state.players[state.activeIndex];
    if (sq === null || !active) return;
    const expected = state.questions[sq - 1].a;
    if (normAns(el.qModalInput.value) !== normAns(expected)) {
      el.qModalFeedback.textContent = "Not quite—try again. Check spelling and spacing.";
      el.qModalFeedback.className = "modal-feedback err";
      sfx("wrong"); announce(el.qModalFeedback.textContent); return;
    }
    if (active.earned.has(sq)) {
      el.qModalFeedback.textContent = "Correct! You already earned the trophy for this square.";
      el.qModalFeedback.className = "modal-feedback ok";
      sfx("correct"); announce(el.qModalFeedback.textContent); return;
    }
    active.earned.add(sq); active.trophies += 1;
    const msg = "Correct! Trophy earned! ✨🏆";
    el.qModalFeedback.textContent = msg;
    el.qModalFeedback.className = "modal-feedback ok";
    setStatus(msg); sfx("trophy"); renderPanel();
    if (active.trophies >= 5) declareVictory(active.name, "collected five trophies!", true, active.id);
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.qModal.hidden) { el.qModal.hidden = true; state.openSquare = null; }
  });
  window.addEventListener("resize", () => { if (!el.game.hidden) positionTokens(); });

  buildDiceFaces(); buildSquareSelect(); updateEditorCount(); renderNameInputs();
  const c0 = savedNamesCount(initialNames);
  if (c0 > 0) el.namesStatus.textContent = "✓ " + c0 + " names saved";
})();
</script>
</body>
</html>
`;

const outPath = path.join(root, 'snake-learning-game-latest-edition.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Generated ${outPath} (${(Buffer.byteLength(html, 'utf8') / 1024 / 1024).toFixed(2)} MB)`);
