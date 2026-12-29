// PASTE YOUR FIREBASE CONFIG HERE
const CONFIG = {
  apiKey: "AIzaSyCJMHN8N6F0RUQCQZD7XbycEcKn0361sos",
  authDomain: "cashless-monopoly.firebaseapp.com",
  databaseURL:
    "https://cashless-monopoly-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "cashless-monopoly",
};
const G = [
  ["#8b5a2b", 50],
  ["#7ec8e3", 50],
  ["#d94f9c", 100],
  ["#f08a24", 100],
  ["#d33", 150],
  ["#e8c51c", 150],
  ["#1f9d55", 200],
  ["#2451b5", 200],
  ["#555", 0],
  ["#999", 0],
];
const P = `0|Mediterranean Ave|60|2,10,30,90,160,250
0|Baltic Ave|60|4,20,60,180,320,450
1|Oriental Ave|100|6,30,90,270,400,550
1|Vermont Ave|100|6,30,90,270,400,550
1|Connecticut Ave|120|8,40,100,300,450,600
2|St. Charles Place|140|10,50,150,450,625,750
2|States Ave|140|10,50,150,450,625,750
2|Virginia Ave|160|12,60,180,500,700,900
3|St. James Place|180|14,70,200,550,750,950
3|Tennessee Ave|180|14,70,200,550,750,950
3|New York Ave|200|16,80,220,600,800,1000
4|Kentucky Ave|220|18,90,250,700,875,1050
4|Indiana Ave|220|18,90,250,700,875,1050
4|Illinois Ave|240|20,100,300,750,925,1100
5|Atlantic Ave|260|22,110,330,800,975,1150
5|Ventnor Ave|260|22,110,330,800,975,1150
5|Marvin Gardens|280|24,120,360,850,1025,1200
6|Pacific Ave|300|26,130,390,900,1100,1275
6|North Carolina Ave|300|26,130,390,900,1100,1275
6|Pennsylvania Ave|320|28,150,450,1000,1200,1400
7|Park Place|350|35,175,500,1100,1300,1500
7|Boardwalk|400|50,200,600,1400,1700,2000
8|Reading Railroad|200|
8|Pennsylvania Railroad|200|
8|B. & O. Railroad|200|
8|Short Line|200|
9|Electric Company|150|
9|Water Works|150|`
  .split("\n")
  .map((l) => {
    const [g, n, c, r] = l.split("|");
    return { g: +g, n, c: +c, r: r.split(",").map(Number) };
  });
let S = null,
  undo = [],
  armed = false,
  me = -1,
  ref = null,
  code = "";
const $ = (id) => document.getElementById(id),
  esc = (s) => s.replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
const say = (t) => ($("msg").textContent = t);
const name = (i) => (i < 0 ? "Bank" : S.pl[i].n);
const snap = () => {
  undo.push(JSON.stringify(S));
  if (undo.length > 30) undo.shift();
};
function move(from, to, amt, why) {
  if (!(amt > 0)) return say("Enter an amount above 0."), false;
  if (from === to) return say("Pick two different sides."), false;
  if (from >= 0 && S.pl[from].m < amt)
    return (
      say(
        name(from) +
          " only has $" +
          S.pl[from].m +
          ". Sell houses or mortgage first.",
      ),
      false
    );
  if (from >= 0) S.pl[from].m -= amt;
  if (to >= 0) S.pl[to].m += amt;
  S.log.unshift(`${name(from)} → ${name(to)}: $${amt} (${why})`);
  say(S.log[0]);
  return true;
}
const group = (g) => P.map((p, i) => i).filter((i) => P[i].g === g);
function rent(i, dice) {
  const p = P[i],
    o = S.pr[i],
    own = group(p.g).filter((j) => S.pr[j] && S.pr[j].o === o.o).length;
  if (o.x) return 0;
  if (p.g === 8) return 25 * 2 ** (own - 1);
  if (p.g === 9) return dice * (own === 2 ? 10 : 4);
  return o.h ? p.r[o.h] : p.r[0] * (own === group(p.g).length ? 2 : 1);
}
const one = (i) => `<option value="${i}">${esc(S.pl[i].n)}</option>`;
const all = () => S.pl.map((p, i) => (p.out ? "" : one(i))).join("");
const opts = () => (S.pl[me].out ? "" : one(me));
const CARDS = {
  c: [
    ["Advance to Boardwalk"],
    ["Go to Reading Railroad. Collect $200 if you pass GO"],
    ["Building loan matures", "g", 150],
    ["Advance to Illinois Ave. Collect $200 if you pass GO"],
    [
      "Next utility: buy it, or pay the owner 10× your roll. Collect $200 if you pass GO",
    ],
    ["Go to jail"],
    ["Advance to GO", "g", 200],
    ["Bank dividend", "g", 50],
    ["Repairs: $25 per house, $100 per hotel", "r", 25, 100],
    ["Keep: Get Out of Jail Free"],
    ["Advance to St. Charles Place. Collect $200 if you pass GO"],
    ["Elected chairperson", "a", 50],
    ["Go back 3 spaces"],
    ["Speeding fine", "p", 15],
    ["Next railroad: buy it, or pay double rent. Collect $200 if you pass GO"],
    ["Next railroad: buy it, or pay double rent. Collect $200 if you pass GO"],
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
const getCard = () => CARDS[$("dk").value][+$("cr").value - 3];
const EFF = {
  g: "Gets $# from the bank",
  p: "Pays $# to the bank",
  e: "Gets $# from each player",
  a: "Pays $# to each player",
};
function preview() {
  const c = getCard();
  $("cv").textContent = c
    ? c[0] + (EFF[c[1]] ? ". " + EFF[c[1]].replace("#", c[2]) : "")
    : "";
}
let tab = "money";
const banker = () => S.pl[me].n === (S.banker || S.pl[0].n);
const TOK = [
  "#c8102e",
  "#2451b5",
  "#e0a800",
  "#14764a",
  "#d94f9c",
  "#f08a24",
  "#7a4fb5",
  "#2a9ec4",
];
const card = (p, i, c) =>
  `<div class="c r pl ${c} ${last[i] !== undefined && last[i] !== p.m ? "bump" : ""}" style="border-left-color:${TOK[i]}"><b><span class="token" style="background:${TOK[i]}">${["🎩", "🚗", "🐶", "🚢", "🐱", "👟", "🦖", "🐧"][i]}</span> ${esc(p.n)}${p.n === (S.banker || S.pl[0].n) ? " <small>Banker</small>" : ""}</b><b>${p.out ? "Bankrupt" : "$" + p.m}</b></div>`;
let sec = "money",
  last = {};
const LIFE = 12 * 3600 * 1000;
const expired = (r) => r && r.at && Date.now() - r.at > LIFE;
function recent() {
  try {
    return JSON.parse(localStorage.getItem("recent")) || [];
  } catch (e) {
    return [];
  }
}
function remember(n, code, drop) {
  const l = recent().filter((r) => r.code !== code);
  if (!drop) l.unshift({ n, code });
  try {
    localStorage.setItem("recent", JSON.stringify(l.slice(0, 3)));
  } catch (e) {}
}
const fold = (id, title, body) =>
  `<div class="c"><button class="fold" data-a="sec" data-t="${id}">${title} ${sec === id ? "−" : "+"}</button><div ${sec === id ? "" : "hidden"}>${body}</div></div>`;
function draw() {
  if (S && me < 0) return;
  auction();
  if (!S) {
    $("app").innerHTML =
      `<div class="hero"><span>🎲</span><span>🏠</span><span>🎲</span><p>Cashless game night</p></div><div class="c"><input id="nm" placeholder="Your name" maxlength="16"><button class="p" data-a="create">Host a game</button><div class="g"><input id="cd" placeholder="Room code" maxlength="5"><button data-a="join">Join</button></div></div>` +
      (recent().length
        ? `<div class="c"><b>Recent rooms</b>${recent()
            .map(
              (r) =>
                `<button data-a="rejoin" data-c="${esc(r.code)}" data-n="${esc(r.n)}">${esc(r.code)} as ${esc(r.n)}</button>`,
            )
            .join("")}</div>`
        : "");
    return;
  }
  const keep = {};
  document
    .querySelectorAll("#app select,#app input")
    .forEach((e) => (keep[e.id] = e.value));
  const others = S.pl.map((p, i) => (p.out || i === me ? "" : one(i))).join("");
  const icons = { money: "💵", property: "🏠", banker: "🏦", history: "📜" };
  const tabs = Object.keys(icons).filter((t) => t !== "banker" || banker());
  const V = {
    money: () =>
      card(S.pl[me], me, "me") +
      `<div class="grid">${S.pl.map((p, i) => (i === me ? "" : card(p, i, ""))).join("")}</div><div class="c"><div class="g"><select id="t" aria-label="Pay to">${others}<option value="-1">Bank</option></select><input id="am" type="number" inputmode="numeric" placeholder="Amount"></div><button class="p" data-a="send">Send money</button></div>`,
    property: () =>
      `<div class="c"><select id="pp">${P.map((p, i) => `<option value="${i}">${p.n}${S.pr[i] ? " (" + esc(name(S.pr[i].o)) + ")" : ""}</option>`).join("")}</select><div id="info"></div></div>`,
    banker: () =>
      `<label>Selected player<select id="bp">${all()}</select></label>` +
      fold(
        "money",
        "Money",
        `<button class="p" data-a="go">Give $200 for GO</button><input id="ba" type="number" placeholder="Other amount"><div class="g"><button data-a="bpay">Give</button><button data-a="bcol">Collect</button></div>`,
      ) +
      fold(
        "card",
        "Chance and Community Chest",
        `<div class="g"><select id="dk"><option value="c">Chance</option><option value="x">Community Chest</option></select><input id="cr" type="number" inputmode="numeric" placeholder="3 to 18"></div><p id="cv"></p><button class="p" data-a="card">Apply card</button>`,
      ) +
      fold(
        "auc",
        "Auction",
        `<select id="au">${P.map((p, i) => (S.pr[i] ? "" : `<option value="${i}">${p.n}</option>`)).join("")}</select><button class="p" data-a="astart">Start auction</button>`,
      ) +
      fold(
        "room",
        "Room",
        `<button data-a="end">End game and show ranking</button><button data-a="bust">Declare selected player bankrupt</button><button class="danger" data-a="close">${armed ? "Tap again to close for everyone" : "Close room"}</button>`,
      ),
    history: () =>
      `<div class="c log">${S.log.slice(0, 30).map(esc).join("<br>") || "No transactions yet."}</div><div class="g"><button data-a="undo">Undo</button><button data-a="leave">Leave room</button></div>`,
  };
  $("app").innerHTML =
    `<p class="room">Room <b>${code}</b></p>` +
    V[tab]() +
    `<nav>${tabs.map((t) => `<button class="${t === tab ? "on" : ""}" data-a="tab" data-t="${t}">${icons[t]}<br>${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</nav>`;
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
  if ($("pp")) info();
  if ($("cr")) preview();
}
function auction() {
  asks();
  const u = S && S.auc;
  $("auc").hidden = !u;
  if (!u) {
    $("bid").value = "";
    return;
  }
  const p = P[u.i];
  $("aname").textContent = p.n;
  $("aname").style.background = G[p.g][0];
  $("alist").textContent = "List price $" + p.c + ". You have $" + S.pl[me].m;
  $("ahigh").textContent = "$" + (u.a || 0);
  $("awho").textContent =
    u.p === undefined ? "No bids yet" : name(u.p) + " is highest";
  $("abid").hidden = !!S.pl[me].out;
  $("aend").hidden = !banker();
}
function closed(msg) {
  ref.off();
  remember("", code, true);
  S = ref = null;
  me = -1;
  undo = [];
  last = {};
  tab = "money";
  draw();
  say(msg);
}
function info() {
  const i = +$("pp").value,
    p = P[i],
    o = S.pr[i],
    dot = `<span class="dot" style="background:${G[p.g][0]}"></span>`;
  if (!o) {
    $("info").innerHTML =
      `<div class="band" style="background:${G[p.g][0]}">${p.n}</div><p>${dot}Price $${p.c}</p><label>Buyer<select id="by">${opts()}</select></label><button class="p" data-a="buy">Buy</button>`;
    return;
  }
  $("info").innerHTML =
    `<div class="band" style="background:${G[p.g][0]}">${p.n}</div><p>${dot}Owner: <b>${esc(name(o.o))}</b><br><small>${o.x ? "Mortgaged, no rent" : p.g === 9 ? "Rent depends on dice" : "Rent $" + rent(i, 0)}${p.g < 8 ? " · " + (o.h === 5 ? "Hotel" : o.h + " houses") : ""}</small></p><label>Who landed here<select id="ld">${S.pl.map((x, k) => (x.out || k === o.o ? "" : one(k))).join("")}</select></label>${p.g === 9 ? '<input id="dc" type="number" placeholder="Dice total">' : ""}${p.g > 7 ? `<select id="cm"><option value="">Normal rent</option><option value="1">Chance card: ${p.g === 8 ? "double rent" : "10× dice"}</option></select>` : ""}<button class="p" data-a="rent">Request rent</button><div class="g" style="margin-top:8px">${p.g < 8 ? `<button data-a="build">Build ($${G[p.g][1]})</button><button data-a="sell">Sell house</button>` : ""}<button data-a="mort">${o.x ? "Unmortgage $" + Math.ceil((p.c * 11) / 20) : "Mortgage +$" + p.c / 2}</button></div><label>Trade: new owner<select id="nw">${all()}</select></label><button data-a="give">Transfer deed</button>`;
}
document.addEventListener("change", (e) => {
  const id = e.target.id;
  if (id === "pp") info();
  if (id === "dk" || id === "cr") preview();
});
document.addEventListener("input", (e) => {
  if (e.target.id === "cr") preview();
});
function act(a) {
  if (a === "accept" || a === "decline") {
    const q = S.reqs && S.reqs[askId];
    if (!q || q.from !== me) return;
    if (a === "accept") {
      if (!move(me, q.to, q.amt, "rent, " + q.prop)) return;
    } else
      S.log.unshift(name(me) + " declined rent of $" + q.amt + " on " + q.prop);
    delete S.reqs[askId];
    return;
  }
  if (a === "end" || a === "resume") {
    if (banker()) S.over = a === "end";
    return;
  }
  if (
    [
      "go",
      "bpay",
      "bcol",
      "card",
      "bust",
      "astart",
      "asold",
      "acancel",
    ].includes(a) &&
    !banker()
  )
    return say("Banker only.");
  if (a === "never");
  else if (a === "bpay")
    move(-1, +$("bp").value, Math.floor(+$("ba").value), "from banker");
  else if (a === "bcol")
    move(+$("bp").value, -1, Math.floor(+$("ba").value), "collected by banker");
  else if (a === "card") {
    const p = +$("bp").value,
      n = +$("cr").value,
      d = $("dk").value,
      c = getCard();
    if (!c) return say("Enter a number from 3 to 18.");
    let [t, w, amt = 0, hot] = c;
    const rest = S.pl.map((x, i) => i).filter((i) => i !== p && !S.pl[i].out),
      why = (d === "c" ? "Chance " : "Community Chest ") + n;
    if (w === "r") {
      amt = 0;
      for (const k in S.pr) {
        const o = S.pr[k];
        if (o && o.o === p) amt += o.h === 5 ? hot : o.h * c[2];
      }
      w = amt ? "p" : "";
    }
    if (w === "e" && rest.some((i) => S.pl[i].m < amt))
      return say("A player doesn’t have enough.");
    if (w === "a" && S.pl[p].m < amt * rest.length)
      return say(name(p) + " doesn’t have enough.");
    if (w === "g") move(-1, p, amt, why);
    else if (w === "p") {
      if (!move(p, -1, amt, why)) return;
    } else if (w)
      rest.forEach((i) =>
        w === "e" ? move(i, p, amt, why) : move(p, i, amt, why),
      );
    else {
      S.log.unshift(name(p) + " drew " + why + ": " + t);
      say(S.log[0]);
    }
    note(
      why,
      name(p) +
        ": " +
        t +
        (EFF[w]
          ? ". " + EFF[w].replace("#", amt)
          : c[1] === "r"
            ? ". Nothing to pay"
            : ""),
    );
  } else if (a === "astart") {
    const i = $("au").value;
    if (i === "" || S.auc)
      return say(
        S.auc
          ? "Finish the current auction first."
          : "Nothing left to auction.",
      );
    S.auc = { i: +i };
    note("Auction started", P[i].n + " is up. Place your bids.");
  } else if (a === "bid") {
    const u = S.auc,
      v = Math.floor(+$("bid").value);
    if (!u) return;
    if (!(v > (u.a || 0))) return say("Bid more than $" + (u.a || 0) + ".");
    if (v > S.pl[me].m) return say("You only have $" + S.pl[me].m + ".");
    u.a = v;
    u.p = me;
  } else if (a === "acancel") delete S.auc;
  else if (a === "asold") {
    const u = S.auc;
    if (!u || u.p === undefined) {
      note("Auction ended", "No bids on " + P[S.auc.i].n + ".");
      delete S.auc;
      return;
    }
    if (S.pr[u.i] || S.pl[u.p].out)
      return say("Can’t sell. Cancel and restart.");
    if (!move(u.p, -1, u.a, "won auction, " + P[u.i].n)) return;
    S.pr[u.i] = { o: u.p, h: 0, x: false };
    note(
      "🎉 " + name(u.p) + " wins!",
      name(u.p) + " won " + P[u.i].n + " for $" + u.a,
    );
    delete S.auc;
  } else if (a === "send")
    move(me, +$("t").value, Math.floor(+$("am").value), "transfer");
  else if (a === "go") {
    move(-1, +$("bp").value, 200, "passed GO");
  } else if (a === "bust") {
    const b = +$("bp").value;
    if (S.pl[b].out) return;
    S.pl[b].out = true;
    S.pl[b].m = 0;
    for (const k in S.pr) if (S.pr[k] && S.pr[k].o === b) delete S.pr[k];
    S.log.unshift(name(b) + " went bankrupt");
    say(S.log[0]);
  } else {
    const i = +$("pp").value,
      p = P[i],
      o = S.pr[i],
      g = group(p.g);
    if (
      o &&
      o.o !== me &&
      ["build", "sell", "mort", "give", "rent"].includes(a)
    )
      return say("Only the owner can do that.");
    if (a === "buy") {
      const b = +$("by").value;
      if (move(b, -1, p.c, "bought " + p.n)) S.pr[i] = { o: b, h: 0, x: false };
    } else if (a === "rent") {
      const l = +$("ld").value,
        d = p.g === 9 ? +$("dc").value : 0;
      if (l === o.o) return say("That’s the owner.");
      if (o.x) return say("Mortgaged: no rent.");
      if (p.g === 9 && !(d >= 2 && d <= 12))
        return say("Enter the dice total (2 to 12).");
      {
        S.reqs = S.reqs || {};
        S.reqs["r" + Date.now()] = {
          from: l,
          to: o.o,
          amt:
            p.g > 7 && $("cm").value
              ? p.g === 9
                ? d * 10
                : rent(i, 0) * 2
              : rent(i, d),
          prop: p.n,
        };
        S.log.unshift(name(o.o) + " asked " + name(l) + " for rent on " + p.n);
        say("Rent request sent.");
      }
    } else if (a === "build") {
      if (!g.every((j) => S.pr[j] && S.pr[j].o === o.o && !S.pr[j].x))
        return say("Own the whole color set, unmortgaged, first.");
      if (o.h >= 5) return say("Already a hotel.");
      if (g.some((j) => S.pr[j].h < o.h))
        return say("Build evenly across the set.");
      if (move(o.o, -1, G[p.g][1], "built on " + p.n)) S.pr[i].h++;
    } else if (a === "sell") {
      if (!o.h) return say("No houses here.");
      if (g.some((j) => S.pr[j] && S.pr[j].h > o.h))
        return say("Sell evenly across the set.");
      if (move(-1, o.o, G[p.g][1] / 2, "sold house, " + p.n)) S.pr[i].h--;
    } else if (a === "mort") {
      if (o.x) {
        if (move(o.o, -1, Math.ceil((p.c * 11) / 20), "unmortgaged " + p.n))
          S.pr[i].x = false;
      } else {
        if (g.some((j) => S.pr[j] && S.pr[j].h))
          return say("Sell the houses in this set first.");
        if (move(-1, o.o, p.c / 2, "mortgaged " + p.n)) S.pr[i].x = true;
      }
    } else if (a === "give") {
      const n = +$("nw").value;
      if (g.some((j) => S.pr[j] && S.pr[j].h))
        return say("Sell the houses in this set first.");
      S.pr[i].o = n;
      S.log.unshift(p.n + " transferred to " + name(n));
      say(S.log[0]);
    }
  }
}
const note = (t, b) => (S.note = { id: Date.now(), h: t, b });
const fix = (s) => (
  (s.pr = s.pr || {}), (s.log = s.log || []), (s.pl = s.pl || []), s
);
function change(fn) {
  let before, after;
  return ref
    .transaction(
      (cur) => {
        if (!cur) return cur;
        S = fix(cur);
        before = JSON.stringify(S);
        fn();
        after = JSON.stringify(S);
        if (after === before) return;
        S.rev = (S.rev || 0) + 1;
        S.at = Date.now();
        const old = fix(JSON.parse(before));
        if (
          JSON.stringify(S.log) !== JSON.stringify(old.log) &&
          (S.note && S.note.id) === (old.note && old.note.id)
        )
          S.tx = {
            id: Date.now(),
            t: S.log
              .slice(0, Math.max(1, S.log.length - old.log.length))
              .join("\n"),
          };
        return S;
      },
      (err, ok, sn) => {
        if (sn && sn.val()) {
          S = fix(sn.val());
          draw();
        }
        if (err) say("Couldn’t save. Check your connection.");
      },
      false,
    )
    .then((r) => ({ ok: r.committed, before, rev: S && S.rev }));
}
let db,
  seen = null;
function pop() {
  const n = S.note;
  if (seen === null) {
    seen = n ? n.id : 0;
    return;
  }
  if (!n || n.id <= seen) return;
  seen = n.id;
  $("ph").textContent = n.h;
  $("pb").textContent = n.b;
  $("pop").hidden = false;
  sound(n.h.startsWith("🎉") ? [523, 659, 784, 1047] : [440, 660]);
  if (n.h.startsWith("🎉"))
    for (let i = 0; i < 40; i++) {
      const c = document.createElement("i");
      c.className = "confetti";
      c.style.cssText = `left:${Math.random() * 100}%;background:hsl(${i * 47},80%,55%);animation-delay:${Math.random()}s`;
      document.body.append(c);
      setTimeout(() => c.remove(), 3500);
    }
  navigator.vibrate && navigator.vibrate(200);
}
async function enter(create) {
  const n = $("nm").value.trim();
  if (!n) return say("Type your name.");
  if (CONFIG.apiKey === "PASTE")
    return say("Add your Firebase config to this file first.");
  if (!db) {
    firebase.initializeApp(CONFIG);
    db = firebase.database();
  }
  code = create
    ? Math.random().toString(36).slice(2, 7).toUpperCase()
    : $("cd").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code))
    return say("Enter the 5-character room code.");
  await firebase.auth().signInAnonymously();
  ref = db.ref("rooms/" + code);
  seen = null;
  seenTx = null;
  if (create)
    await ref.set({ pl: [{ n, m: 1500 }], rev: 1, banker: n, at: Date.now() });
  else {
    const r = (await ref.get()).val();
    if (!r || expired(r)) {
      if (r) await ref.remove();
      remember(n, code, true);
      draw();
      return say(
        r
          ? "That room expired after 12 idle hours."
          : "No room with that code.",
      );
    }
  }
  ref.on("value", (s) => {
    if (!s.val()) return closed("The room was closed.");
    S = fix(s.val());
    me = S.pl.findIndex((p) => p.n === n);
    if (me >= 0) {
      draw();
      pop();
      toast();
    }
  });
  await change(() => {
    if (!S.pl.some((p) => p.n === n)) {
      if (S.pl.length >= 8) return say("Room is full.");
      S.pl.push({ n, m: 1500 });
    }
  });
  try {
    remember(n, code);
    localStorage.setItem("banker-me", JSON.stringify({ n, code }));
  } catch (e) {}
  if (me >= 0) say("");
}
document.addEventListener("click", async (e) => {
  const a = e.target.dataset.a;
  if (!a) return;
  if (a === "accept" || a === "decline") askId = e.target.dataset.t;
  if (a === "hide" || a === "show") return;
  if (a === "sec") {
    sec = sec === e.target.dataset.t ? "" : e.target.dataset.t;
    return draw();
  }
  if (a === "quick")
    return ($("bid").value = ((S.auc && S.auc.a) || 0) + +e.target.dataset.t);
  if (a === "rejoin") {
    $("nm").value = e.target.dataset.n;
    $("cd").value = e.target.dataset.c;
    return enter(false).catch((err) =>
      say("Connection problem: " + err.message),
    );
  }
  if (a === "close") {
    if (!banker()) return;
    if (!armed) {
      armed = true;
      return draw();
    }
    armed = false;
    return ref.remove();
  }
  armed = false;
  if (a === "tab") {
    tab = e.target.dataset.t;
    say("");
    return draw();
  }
  try {
    if (a === "create" || a === "join") await enter(a === "create");
    else if (a === "leave") {
      ref.off();
      tab = "money";
      S = null;
      ref = null;
      me = -1;
      undo = [];
      say("");
      draw();
    } else if (a === "undo") {
      const u = undo.pop();
      if (!u) return say("Nothing to undo.");
      await change(() => {
        if (S.rev !== u.rev)
          return say("Someone else moved money since. Send it back instead.");
        S = fix(JSON.parse(u.before));
        S.rev = u.rev;
        S.log.unshift(name(me) + " undid their last action");
        say("Undone.");
      });
    } else {
      const r = await change(() => act(a));
      if (r.ok) {
        undo = [r];
        if (a === "send" && $("am")) $("am").value = "";
        if (a === "bid" && $("bid")) $("bid").value = "";
      }
    }
  } catch (err) {
    say("Connection problem: " + err.message);
  }
});
draw();
try {
  const s = JSON.parse(localStorage.getItem("banker-me"));
  if (s) {
    $("nm").value = s.n;
    $("cd").value = s.code;
  }
} catch (e) {}

setInterval(() => {
  if (ref && expired(S)) ref.remove();
}, 60000);

let seenTx = null,
  toastTimer;
function toast() {
  const x = S.tx;
  if (seenTx === null) return (seenTx = x ? x.id : 0);
  if (!x || x.id <= seenTx) return;
  seenTx = x.id;
  sound([880, 1320]);
  $("toast").textContent = "💸 " + x.t;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4500);
}

let askId = "",
  lastAsk = "",
  audio,
  muted = false;
try {
  muted = localStorage.getItem("muted") === "1";
} catch (e) {}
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
const worth = (k) =>
  Object.entries(S.pr).reduce((sum, [i, o]) => {
    if (!o || o.o !== k) return sum;
    const p = P[i];
    return sum + (o.x ? p.c / 2 : p.c) + o.h * G[p.g][1];
  }, S.pl[k].m);
function asks() {
  let html = "";
  if (S && S.over) {
    const rank = S.pl
      .map((p, k) => ({ n: p.n, w: p.out ? 0 : worth(k) }))
      .sort((a, b) => b.w - a.w);
    html = `<h2>Final ranking</h2>${rank.map((r, i) => `<p>${["🥇", "🥈", "🥉"][i] || i + 1 + "."} <b>${esc(r.n)}</b> $${r.w}</p>`).join("")}${banker() ? '<button data-a="resume">Back to game</button>' : ""}<button data-a="leave">Leave room</button>`;
  } else if (S) {
    const q = Object.entries(S.reqs || {}).find(([, q]) => q.from === me);
    if (q) {
      const [id, r] = q;
      html = `<h2>Rent due</h2><p>${esc(name(r.to))} asks $${r.amt} for ${esc(r.prop)}. You have $${S.pl[me].m}.</p><button class="p" data-a="accept" data-t="${id}">Accept and pay</button><button data-a="decline" data-t="${id}">Decline</button><button data-a="hide">Raise money first</button>`;
      if (id !== lastAsk) sound([660, 440]);
      else if ($("ask").hidden)
        html = `<button class="p" data-a="show">Rent due: $${r.amt}</button>`;
      lastAsk = id;
    }
  }
  const mini = html.includes('data-a="show"');
  $("ask").hidden = !html || mini;
  $("due").hidden = !mini;
  $("ask").firstElementChild.innerHTML = mini ? "" : html;
  $("due").innerHTML = mini ? html : "";
}
document.addEventListener("click", (e) => {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  const a = e.target.dataset.a;
  if (a === "hide" || a === "show") {
    $("ask").hidden = a === "hide";
    asks();
  }
  if (e.target.id === "mute") {
    muted = !muted;
    e.target.textContent = muted ? "🔇" : "🔊";
    try {
      localStorage.setItem("muted", muted ? "1" : "0");
    } catch (err) {}
  }
});
$("mute").textContent = muted ? "🔇" : "🔊";
