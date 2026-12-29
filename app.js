const CONFIG = {
  apiKey: "AIzaSyCJMHN8N6F0RUQCQZD7XbycEcKn0361sos",
  authDomain: "cashless-monopoly.firebaseapp.com",
  databaseURL:
    "https://cashless-monopoly-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "cashless-monopoly",
};
// Cards: [text, type, amount, hotelAmount]
// g: from bank, p: to bank, e: from each player, a: to each player, r: repairs
const CARDS = {
  c: [
    ["Advance to Boardwalk"],
    ["Go to Reading Railroad. Collect $200 if you pass GO"],
    ["Building loan matures", "g", 150],
    ["Advance to Illinois Ave. Collect $200 if you pass GO"],
    ["Next utility: buy it, or pay the owner 10× your roll"],
    ["Go to jail"],
    ["Advance to GO", "g", 200],
    ["Bank dividend", "g", 50],
    ["Repairs: $25 per house, $100 per hotel", "r", 25, 100],
    ["Keep: Get Out of Jail Free"],
    ["Advance to St. Charles Place. Collect $200 if you pass GO"],
    ["Elected chairperson", "a", 50],
    ["Go back 3 spaces"],
    ["Speeding fine", "p", 15],
    ["Next railroad: buy it, or pay double rent"],
    ["Next railroad: buy it, or pay double rent"],
  ],
  x: [
    ["Keep: Get Out of Jail Free"],
    ["Animal shelter donation", "p", 50],
    ["Playground build", "g", 100],
    ["Time with a neighbor", "g", 100],
    ["Bake sale cookies", "p", 50],
    ["Grocery help", "g", 20],
    ["Car wash mishap", "p", 100],
    ["Loud music: go to jail"],
    ["Organized a bake sale", "g", 25],
    ["Block party", "e", 10],
    ["Children’s hospital visit", "g", 100],
    ["Path cleanup", "g", 50],
    ["Blood drive", "g", 10],
    ["Home repairs: $40 per house, $115 per hotel", "r", 40, 115],
    ["Charity race: advance to GO", "g", 200],
    ["Yard cleanup", "g", 200],
  ],
};
const COLORS = [
  "#c8102e",
  "#2451b5",
  "#e0a800",
  "#14764a",
  "#d94f9c",
  "#f08a24",
  "#7a4fb5",
  "#2a9ec4",
];
const TOKENS = ["🎩", "🚗", "🐶", "🚢", "🐱", "👟", "🦖", "🐧"];
const IDLE = 12 * 3600 * 1000;

let S = null,
  ref = null,
  db,
  me = -1,
  code = "";
let tab = "money",
  sec = "money",
  undo = [],
  armed = false,
  askId = "",
  hidden = "";
let seenPop = null,
  seenToast = null,
  toastTimer,
  audio,
  muted = false;
let last = {};

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
const say = (t) => ($("msg").textContent = t);
const num = (id) => Math.floor(+$(id).value);
const name = (i) => (i < 0 ? "Bank" : S.pl[i].n);
const banker = () => S.pl[me].n === S.banker;
const others = () =>
  S.pl.map((p, i) => i).filter((i) => i !== me && !S.pl[i].out);
const options = (list) =>
  list.map((i) => `<option value="${i}">${esc(S.pl[i].n)}</option>`).join("");
const expired = (r) => r && r.at && Date.now() - r.at > IDLE;
const fix = (s) => ((s.log = s.log || []), (s.reqs = s.reqs || {}), s);
const note = (h, b) => (S.note = { id: Date.now(), h, b });
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || d;
  } catch (e) {
    return d;
  }
};
const store = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};
const remember = (n, c, drop) => {
  const list = load("recent", []).filter((r) => r.code !== c);
  if (!drop) list.unshift({ n, code: c });
  store("recent", list.slice(0, 3));
};
muted = load("muted", false);

function move(from, to, amt, why) {
  if (!(amt > 0)) return say("Enter an amount above 0."), false;
  if (from >= 0 && S.pl[from].m < amt)
    return say(name(from) + " only has $" + S.pl[from].m + "."), false;
  if (from >= 0) S.pl[from].m -= amt;
  if (to >= 0) S.pl[to].m += amt;
  S.log.unshift(`${name(from)} → ${name(to)}: $${amt} (${why})`);
  say("");
  return true;
}

const card = (p, i) =>
  `<div class="c r pl ${i === me ? "me" : ""} ${last[i] !== undefined && last[i] !== p.m ? "bump" : ""}" style="border-left-color:${COLORS[i]}"><b><span class="token" style="background:${COLORS[i]}">${TOKENS[i]}</span> ${esc(p.n)}${p.n === S.banker ? " <small>Banker</small>" : ""}</b><b>${p.out ? "Bankrupt" : "$" + p.m}</b></div>`;
const fold = (id, title, body) =>
  `<div class="c"><button class="fold" data-a="sec" data-t="${id}">${title} ${sec === id ? "−" : "+"}</button><div ${sec === id ? "" : "hidden"}>${body}</div></div>`;

const VIEWS = {
  money: () =>
    card(S.pl[me], me) +
    `<div class="grid">${S.pl.map((p, i) => (i === me ? "" : card(p, i))).join("")}</div>` +
    (S.pl[me].out
      ? ""
      : `<div class="c"><div class="g"><select id="t" aria-label="Player">${options(others())}<option value="-1">Bank</option></select><input id="am" type="number" inputmode="numeric" placeholder="Amount"></div><div class="g"><button class="p" data-a="send">Send</button><button data-a="request">Request</button></div></div>`),
  banker: () =>
    `<label>Selected player<select id="bp">${options(S.pl.map((p, i) => i).filter((i) => !S.pl[i].out))}</select></label>` +
    fold(
      "money",
      "Money",
      `<button class="p" data-a="go">Give $200 for GO</button><input id="ba" type="number" placeholder="Other amount"><div class="g"><button data-a="give">Give</button><button data-a="take">Collect</button></div>`,
    ) +
    fold(
      "card",
      "Chance and Community Chest",
      `<div class="g"><select id="dk"><option value="c">Chance</option><option value="x">Community Chest</option></select><input id="cr" type="number" inputmode="numeric" placeholder="3 to 18"></div><p id="cv"></p><div class="g"><input id="ho" type="number" placeholder="Houses (repairs)"><input id="hl" type="number" placeholder="Hotels (repairs)"></div><button class="p" data-a="card">Apply card</button>`,
    ) +
    fold(
      "auction",
      "Auction",
      `<input id="au" placeholder="Property name" maxlength="30"><button class="p" data-a="astart">Start auction</button>`,
    ) +
    fold(
      "room",
      "Room",
      `<button data-a="end">End game and show ranking</button><button data-a="bust">Declare selected player bankrupt</button><button class="danger" data-a="close">${armed ? "Tap again to close for everyone" : "Close room"}</button>`,
    ),
  history: () =>
    `<div class="c log">${S.log.slice(0, 40).map(esc).join("<br>") || "No transactions yet."}</div><div class="g"><button data-a="undo">Undo</button><button data-a="leave">Leave room</button></div>`,
};

function draw() {
  if (S && me < 0) return;
  overlays();
  if (!S) {
    const recent = load("recent", []);
    $("app").innerHTML =
      `<div class="hero"><span>🎲</span><span>🏠</span><span>🎲</span><p>Cashless game night</p></div><div class="c"><input id="nm" placeholder="Your name" maxlength="16"><button class="p" data-a="create">Host a game</button><div class="g"><input id="cd" placeholder="Room code" maxlength="5"><button data-a="join">Join</button></div></div>` +
      (recent.length
        ? `<div class="c"><b>Recent rooms</b>${recent.map((r) => `<button data-a="rejoin" data-c="${esc(r.code)}" data-n="${esc(r.n)}">${esc(r.code)} as ${esc(r.n)}</button>`).join("")}</div>`
        : "");
    return;
  }
  const keep = {};
  document
    .querySelectorAll("#app select,#app input")
    .forEach((e) => (keep[e.id] = e.value));
  const tabs = {
    money: "💵 Money",
    ...(banker() ? { banker: "🏦 Banker" } : {}),
    history: "📜 History",
  };
  $("app").innerHTML =
    `<p class="room">Room <b>${code}</b></p>` +
    VIEWS[tab]() +
    `<nav>${Object.entries(tabs)
      .map(
        ([k, v]) =>
          `<button class="${k === tab ? "on" : ""}" data-a="tab" data-t="${k}">${v}</button>`,
      )
      .join("")}</nav>`;
  for (const k in keep) {
    const e = $(k);
    if (
      e &&
      (e.tagName !== "SELECT" ||
        [...e.options].some((o) => o.value === keep[k]))
    )
      e.value = keep[k];
  }
  S.pl.forEach((p, i) => (last[i] = p.m));
  preview();
}

function preview() {
  if (!$("cr")) return;
  const c = CARDS[$("dk").value][num("cr") - 3];
  $("cv").textContent = c ? c[0] : "";
}

// Bankrupt players rank by when they went out: first out is last place.
function ranking() {
  return [...S.pl].sort((a, b) =>
    a.out && b.out ? b.out - a.out : !!a.out - !!b.out || b.m - a.m,
  );
}

function overlays() {
  const u = S && !S.over && S.auc;
  $("auc").hidden = !u;
  if (u) {
    $("aname").textContent = u.n;
    $("aname").style.background = "#c8102e";
    $("alist").textContent = "You have $" + S.pl[me].m;
    $("ahigh").textContent = "$" + (u.a || 0);
    $("awho").textContent =
      u.p === undefined ? "No bids yet" : name(u.p) + " is highest";
    $("abid").hidden = !!S.pl[me].out;
    $("aend").hidden = !banker();
  } else $("bid").value = "";

  let full = "",
    mini = "";
  if (S && S.over) {
    full = `<h2>Final ranking</h2>${ranking()
      .map(
        (p, i) =>
          `<p>${["🥇", "🥈", "🥉"][i] || i + 1 + "."} <b>${esc(p.n)}</b> ${p.out ? "Bankrupt" : "$" + p.m}</p>`,
      )
      .join(
        "",
      )}${banker() ? '<button data-a="resume">Back to game</button>' : ""}<button data-a="leave">Leave room</button>`;
  } else if (S) {
    const found = Object.entries(S.reqs).find(([, q]) => q.from === me);
    if (found) {
      const [id, q] = found;
      if (id !== askId) sound([660, 440]);
      askId = id;
      if (hidden === id)
        mini = `<button class="p" data-a="show">${esc(name(q.to))} asks $${q.amt}</button>`;
      else
        full = `<h2>Payment request</h2><p>${esc(name(q.to))} asks for $${q.amt}. You have $${S.pl[me].m}.</p><button class="p" data-a="accept">Accept and pay</button><button data-a="decline">Decline</button><button data-a="hide">Decide later</button>`;
    }
  }
  $("ask").hidden = !full;
  $("ask").firstElementChild.innerHTML = full;
  $("due").hidden = !mini;
  $("due").innerHTML = mini;
}

// Runs inside a database transaction.
function act(a) {
  if (
    [
      "go",
      "give",
      "take",
      "card",
      "astart",
      "asold",
      "acancel",
      "bust",
      "end",
      "resume",
    ].includes(a) &&
    !banker()
  )
    return;
  const p = $("bp") ? +$("bp").value : -1;
  if (a === "send") move(me, +$("t").value, num("am"), "payment");
  else if (a === "request") {
    const from = +$("t").value,
      amt = num("am");
    if (from < 0 || !(amt > 0)) return say("Choose a player and an amount.");
    S.reqs["r" + Date.now()] = { from, to: me, amt };
    S.log.unshift(`${name(me)} requested $${amt} from ${name(from)}`);
  } else if (a === "accept" || a === "decline") {
    const q = S.reqs[askId];
    if (!q || q.from !== me) return;
    if (a === "accept") {
      if (!move(me, q.to, q.amt, "request")) return;
    } else S.log.unshift(`${name(me)} declined $${q.amt} to ${name(q.to)}`);
    delete S.reqs[askId];
  } else if (a === "go") move(-1, p, 200, "passed GO");
  else if (a === "give") move(-1, p, num("ba"), "from banker");
  else if (a === "take") move(p, -1, num("ba"), "to bank");
  else if (a === "card") applyCard(p);
  else if (a === "astart") {
    const n = $("au").value.trim();
    if (!n || S.auc)
      return say(
        S.auc ? "Finish the current auction first." : "Type the property name.",
      );
    S.auc = { n };
  } else if (a === "bid") {
    const u = S.auc,
      v = num("bid");
    if (!u) return;
    if (!(v > (u.a || 0))) return say("Bid more than $" + (u.a || 0) + ".");
    if (v > S.pl[me].m) return say("You only have $" + S.pl[me].m + ".");
    u.a = v;
    u.p = me;
  } else if (a === "asold") {
    const u = S.auc;
    if (!u) return;
    if (u.p === undefined) note("Auction ended", "No bids on " + u.n + ".");
    else {
      if (S.pl[u.p].out || !move(u.p, -1, u.a, "won " + u.n))
        return say("The top bidder can’t pay. Cancel and restart.");
      note(
        "🎉 " + name(u.p) + " wins!",
        u.n + " for $" + u.a + ". Hand over the deed card.",
      );
    }
    delete S.auc;
  } else if (a === "acancel") delete S.auc;
  else if (a === "bust") {
    if (p < 0 || S.pl[p].out) return;
    S.pl[p].out = S.pl.filter((x) => x.out).length + 1;
    S.pl[p].m = 0;
    for (const k in S.reqs)
      if (S.reqs[k].from === p || S.reqs[k].to === p) delete S.reqs[k];
    S.log.unshift(name(p) + " went bankrupt");
  } else if (a === "end" || a === "resume") S.over = a === "end";
}

function applyCard(p) {
  const n = num("cr"),
    deck = $("dk").value,
    c = CARDS[deck][n - 3];
  if (!c || p < 0) return say("Enter a number from 3 to 18.");
  let [text, type, amt = 0, hotel] = c;
  const rest = S.pl.map((x, i) => i).filter((i) => i !== p && !S.pl[i].out);
  const title = (deck === "c" ? "Chance " : "Community Chest ") + n;
  if (type === "r") {
    amt = num("ho") * amt + num("hl") * hotel;
    type = amt > 0 ? "p" : "";
  }
  if (type === "e" && rest.some((i) => S.pl[i].m < amt))
    return say("A player doesn’t have enough.");
  if (type === "a" && S.pl[p].m < amt * rest.length)
    return say(name(p) + " doesn’t have enough.");
  if (type === "g") move(-1, p, amt, title);
  else if (type === "p") {
    if (!move(p, -1, amt, title)) return;
  } else if (type)
    rest.forEach((i) =>
      type === "e" ? move(i, p, amt, title) : move(p, i, amt, title),
    );
  else S.log.unshift(`${name(p)} drew ${title}`);
  const effect = {
    g: `Gets $${amt}`,
    p: `Pays $${amt}`,
    e: `Gets $${amt} from each player`,
    a: `Pays $${amt} to each player`,
  }[type];
  note(title, name(p) + ": " + text + (effect ? ". " + effect : ""));
}

function change(fn) {
  let before;
  return ref
    .transaction(
      (cur) => {
        if (!cur) return cur;
        S = fix(cur);
        before = JSON.stringify(S);
        fn();
        if (JSON.stringify(S) === before) return;
        const old = fix(JSON.parse(before));
        if (
          JSON.stringify(S.log) !== JSON.stringify(old.log) &&
          (S.note && S.note.id) === (old.note && old.note.id)
        )
          S.toast = {
            id: Date.now(),
            t: S.log
              .slice(0, Math.max(1, S.log.length - old.log.length))
              .join("\n"),
          };
        S.rev = (S.rev || 0) + 1;
        S.at = Date.now();
        return S;
      },
      undefined,
      false,
    )
    .then((r) => {
      if (r.snapshot.val()) {
        S = fix(r.snapshot.val());
        draw();
      }
      return { ok: r.committed, before, rev: S && S.rev };
    });
}

function sound(notes) {
  if (muted || !audio) return;
  notes.forEach((f, i) => {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + i * 0.1;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.2);
  });
}

function alerts() {
  const n = S.note,
    t = S.toast;
  if (seenPop === null) {
    seenPop = n ? n.id : 0;
    seenToast = t ? t.id : 0;
    return;
  }
  if (n && n.id > seenPop) {
    seenPop = n.id;
    $("ph").textContent = n.h;
    $("pb").textContent = n.b;
    $("pop").hidden = false;
    sound([523, 659, 784]);
    if (n.h.startsWith("🎉"))
      for (let i = 0; i < 40; i++) {
        const c = document.createElement("i");
        c.className = "confetti";
        c.style.cssText = `left:${Math.random() * 100}%;background:hsl(${i * 47},80%,55%);animation-delay:${Math.random()}s`;
        document.body.append(c);
        setTimeout(() => c.remove(), 3500);
      }
  }
  if (t && t.id > seenToast) {
    seenToast = t.id;
    $("toast").textContent = "💸 " + t.t;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($("toast").hidden = true), 4500);
    sound([880, 1320]);
  }
}

function leave(message) {
  ref.off();
  S = ref = null;
  me = -1;
  undo = [];
  last = {};
  tab = "money";
  draw();
  say(message);
}

async function enter(create, n, room) {
  if (!n) return say("Type your name.");
  if (!db) {
    firebase.initializeApp(CONFIG);
    db = firebase.database();
  }
  code = create ? Math.random().toString(36).slice(2, 7).toUpperCase() : room;
  if (!/^[A-Z0-9]{5}$/.test(code))
    return say("Enter the 5-character room code.");
  await firebase.auth().signInAnonymously();
  ref = db.ref("rooms/" + code);
  if (create)
    await ref.set({ pl: [{ n, m: 1500 }], rev: 1, banker: n, at: Date.now() });
  else {
    const r = (await ref.get()).val();
    if (!r || expired(r)) {
      if (r) await ref.remove();
      remember(n, code, true);
      draw();
      return say(r ? "That room expired." : "No room with that code.");
    }
  }
  seenPop = null;
  ref.on("value", (s) => {
    if (!s.val()) {
      remember(n, code, true);
      return leave("The room was closed.");
    }
    S = fix(s.val());
    me = S.pl.findIndex((p) => p.n === n);
    if (me >= 0) {
      draw();
      alerts();
    }
  });
  await change(() => {
    if (S.pl.some((p) => p.n === n)) return;
    if (S.pl.length >= 8) return say("Room is full.");
    S.pl.push({ n, m: 1500 });
  });
  if (me >= 0) remember(n, code);
}

document.addEventListener("click", async (e) => {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (e.target.id === "mute") {
    muted = !muted;
    store("muted", muted);
    e.target.textContent = muted ? "🔇" : "🔊";
    return;
  }
  const { a, t, c, n } = e.target.dataset;
  if (!a) return;
  if (a !== "close") armed = false;
  try {
    if (a === "create" || a === "join")
      await enter(
        a === "create",
        $("nm").value.trim(),
        $("cd").value.trim().toUpperCase(),
      );
    else if (a === "rejoin") await enter(false, n, c);
    else if (a === "tab") {
      tab = t;
      say("");
      draw();
    } else if (a === "sec") {
      sec = sec === t ? "" : t;
      draw();
    } else if (a === "quick") $("bid").value = ((S.auc && S.auc.a) || 0) + +t;
    else if (a === "hide" || a === "show") {
      hidden = a === "hide" ? askId : "";
      draw();
    } else if (a === "leave") leave("");
    else if (a === "close") {
      if (!armed) {
        armed = true;
        draw();
      } else await ref.remove();
    } else if (a === "undo") {
      const u = undo.pop();
      if (!u) return say("Nothing to undo.");
      await change(() => {
        if (S.rev !== u.rev)
          return say("Someone else moved money since. Send it back instead.");
        S = fix(JSON.parse(u.before));
        S.rev = u.rev;
        S.log.unshift(name(me) + " undid their last action");
      });
    } else {
      const r = await change(() => act(a));
      if (r.ok) {
        undo = [r];
        if ((a === "send" || a === "request") && $("am")) $("am").value = "";
        if (a === "bid") $("bid").value = "";
      }
    }
  } catch (err) {
    say("Connection problem: " + err.message);
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "cr" || e.target.id === "dk") preview();
});
setInterval(() => {
  if (ref && expired(S)) ref.remove();
}, 60000);
$("mute").textContent = muted ? "🔇" : "🔊";
draw();

// Swipe left or right to change tabs.
let touch = null;
document.addEventListener(
  "touchstart",
  (e) => {
    const skip = !S || e.target.closest("input, select, #auc, #ask, #pop");
    touch = skip ? null : e.touches[0];
  },
  { passive: true },
);
document.addEventListener("touchend", (e) => {
  if (!touch || !S) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  touch = null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy)) return;
  const tabs = ["money", ...(banker() ? ["banker"] : []), "history"];
  const next = tabs[tabs.indexOf(tab) + (dx < 0 ? 1 : -1)];
  if (next) {
    tab = next;
    say("");
    draw();
  }
});
