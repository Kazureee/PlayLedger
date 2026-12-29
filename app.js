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
  `<div class="c r pl ${c}" style="border-left-color:${TOK[i]}"><b>${esc(p.n)}${p.n === (S.banker || S.pl[0].n) ? " <small>Banker</small>" : ""}</b><b>${p.out ? "Bankrupt" : "$" + p.m}</b></div>`;
function draw() {
  if (S && me < 0) return;
  if (!S) {
    $("app").innerHTML =
      `<div class="c"><input id="nm" placeholder="Your name" maxlength="16"><button class="p" data-a="create">Create room as banker</button></div><div class="c"><input id="cd" placeholder="Room code" maxlength="5"><button data-a="join">Join room</button></div>`;
    return;
  }
  const keep = {};
  document
    .querySelectorAll("#app select,#app input")
    .forEach((e) => (keep[e.id] = e.value));
  const tabs = [
    "money",
    "property",
    ...(banker() ? ["banker"] : []),
    "history",
  ];
  const others = S.pl.map((p, i) => (p.out || i === me ? "" : one(i))).join("");
  const V = {
    money: () =>
      card(S.pl[me], me, "me") +
      S.pl.map((p, i) => (i === me ? "" : card(p, i, ""))).join("") +
      `<div class="c"><label>Pay to<select id="t">${others}<option value="-1">Bank</option></select></label><input id="am" type="number" inputmode="numeric" placeholder="Amount"><button class="p" data-a="send">Send money</button></div>`,
    property: () =>
      `<div class="c"><select id="pp">${P.map((p, i) => `<option value="${i}">${p.n}${S.pr[i] ? " (" + esc(name(S.pr[i].o)) + ")" : ""}</option>`).join("")}</select><div id="info"></div></div>`,
    banker:
      () => `<div class="c"><label>Player<select id="bp">${all()}</select></label><button class="p" data-a="go">Give $200 for GO</button><input id="ba" type="number" placeholder="Other amount"><div class="g"><button data-a="bpay">Give from bank</button><button data-a="bcol">Collect to bank</button></div></div>
  <div class="c"><b>Chance and Community Chest</b><select id="dk"><option value="c">Chance</option><option value="x">Community Chest</option></select><input id="cr" type="number" inputmode="numeric" placeholder="Number rolled (3 to 18)"><p id="cv"></p><button class="p" data-a="card">Apply to selected player</button></div>
  <div class="c"><b>Auction</b><select id="au">${P.map((p, i) => (S.pr[i] ? "" : `<option value="${i}">${p.n}</option>`)).join("")}</select><button data-a="astart">Start auction</button></div>
  <div class="c"><button data-a="bust">Declare selected player bankrupt</button></div>`,
    history: () =>
      `<div class="c">${S.log.slice(0, 30).map(esc).join("<br>") || "No transactions yet."}</div>`,
  };
  $("app").innerHTML =
    `<div class="r"><span>Room <b>${code}</b></span><small>${esc(S.pl[me].n)}</small></div><div class="tabs">${tabs.map((t) => `<button class="${t === tab ? "on" : ""}" data-a="tab" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div>` +
    auction() +
    V[tab]() +
    `<div class="g"><button data-a="undo">Undo</button><button data-a="leave">Leave room</button></div>`;
  for (const k in keep) {
    const e = $(k);
    if (
      e &&
      (e.tagName !== "SELECT" ||
        [...e.options].some((o) => o.value === keep[k]))
    )
      e.value = keep[k];
  }
  if ($("pp")) info();
  if ($("cr")) preview();
}
function auction() {
  const u = S.auc;
  if (!u) return "";
  return `<div class="c"><div class="band" style="background:${G[P[u.i].g][0]}">Auction: ${P[u.i].n}</div><p>${u.p === undefined ? "No bids yet" : "Highest: $" + u.a + " by " + esc(name(u.p))}</p>${S.pl[me].out ? "" : `<input id="bid" type="number" inputmode="numeric" placeholder="Your bid"><button class="p" data-a="bid">Place bid</button>`}${banker() ? `<div class="g"><button data-a="asold">Sell to highest</button><button data-a="acancel">Cancel auction</button></div>` : ""}</div>`;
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
    `<div class="band" style="background:${G[p.g][0]}">${p.n}</div><p>${dot}Owner: <b>${esc(name(o.o))}</b><br><small>${o.x ? "Mortgaged, no rent" : p.g === 9 ? "Rent depends on dice" : "Rent $" + rent(i, 0)}${p.g < 8 ? " · " + (o.h === 5 ? "Hotel" : o.h + " houses") : ""}</small></p><label>Who landed here<select id="ld">${opts()}</select></label>${p.g === 9 ? '<input id="dc" type="number" placeholder="Dice total">' : ""}${p.g > 7 ? `<select id="cm"><option value="">Normal rent</option><option value="1">Chance card: ${p.g === 8 ? "double rent" : "10× dice"}</option></select>` : ""}<button class="p" data-a="rent">Pay rent</button><div class="g" style="margin-top:8px">${p.g < 8 ? `<button data-a="build">Build ($${G[p.g][1]})</button><button data-a="sell">Sell house</button>` : ""}<button data-a="mort">${o.x ? "Unmortgage $" + Math.ceil((p.c * 11) / 20) : "Mortgage +$" + p.c / 2}</button></div><label>Trade: new owner<select id="nw">${all()}</select></label><button data-a="give">Transfer deed</button>`;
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
    if (!u || u.p === undefined) return say("No bids yet.");
    if (S.pr[u.i] || S.pl[u.p].out)
      return say("Can’t sell. Cancel and restart.");
    if (!move(u.p, -1, u.a, "won auction, " + P[u.i].n)) return;
    S.pr[u.i] = { o: u.p, h: 0, x: false };
    note("Sold", name(u.p) + " won " + P[u.i].n + " for $" + u.a);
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
    if (o && o.o !== me && ["build", "sell", "mort", "give"].includes(a))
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
      move(
        l,
        o.o,
        p.g > 7 && $("cm").value
          ? p.g === 9
            ? d * 10
            : rent(i, 0) * 2
          : rent(i, d),
        "rent, " + p.n,
      );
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
  ref = db.ref("rooms/" + code);
  seen = null;
  if (create) await ref.set({ pl: [{ n, m: 1500 }], rev: 1, banker: n });
  else if (!(await ref.get()).exists()) return say("No room with that code.");
  ref.on("value", (s) => {
    if (!s.val()) return;
    S = fix(s.val());
    me = S.pl.findIndex((p) => p.n === n);
    if (me >= 0) {
      draw();
      pop();
    }
  });
  await change(() => {
    if (!S.pl.some((p) => p.n === n)) {
      if (S.pl.length >= 8) return say("Room is full.");
      S.pl.push({ n, m: 1500 });
    }
  });
  try {
    localStorage.setItem("banker-me", JSON.stringify({ n, code }));
  } catch (e) {}
  if (me >= 0) say("");
}
document.addEventListener("click", async (e) => {
  const a = e.target.dataset.a;
  if (!a) return;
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
