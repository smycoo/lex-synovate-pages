// The demonstration office. The pages are the real ones. The answers were recorded from a made-up office, and this file plays them back.
// Nothing is sent anywhere: a change is made to the copy in this tab, and reloading the page starts the day again.
(() => {
  // The page, this file and the recording carry one version between them, so an update can never mix an old one with a new one.
  const version = new URL(document.currentScript.src).search;
  const DAY = 864e5, keep = (k, v) => { try { v === undefined ? 0 : localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } };
  // Who is looking: the principal, a colleague, or a made-up client. Kept, so a reload stays the same person.
  const PEOPLE = { attorney: "Sheldon Mycoo, principal consultant", fernandes: "Adam Fernandes, attorney", motilal: "Ashley Motilal, attorney", client: "Dana Quill, a client" };
  const known = (x) => (Object.hasOwn(PEOPLE, x ?? "") ? x : null), asked = known(new URLSearchParams(location.search).get("as")); if (asked) keep("demo-as", asked);
  const who = asked ?? known(keep("demo-as")) ?? "attorney", first = { attorney: "floor", client: "list" }[who] ?? "tray";
  const real = window.fetch.bind(window), MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const order = (x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, order(x[k])])) : x);
  const key = (command, input) => `${command} ${JSON.stringify(order(input ?? {}))}`;

  // The day in the recording is always today, so a hearing eight days away stays about eight days away. A working day never lands on a weekend.
  const moved = (text) => {
    const from = new Date(/"at":"([^"]+)"/.exec(text)[1]), days = Math.floor((Date.now() - from) / DAY); if (days < 1) return text;
    const year = from.getUTCFullYear(), ok = (y) => Math.abs(Number(y) - year) < 9 && Number(y) >= year - 1, off = (d) => [0, 6].includes(d.getUTCDay());
    const on = (y, m, d) => { const was = new Date(Date.UTC(y, m, d)), t = new Date(was.getTime() + days * DAY); while (!off(was) && off(t)) t.setTime(t.getTime() + DAY); return t; }, today = new Date(Date.parse(/"today":"([\d-]+)"/.exec(text)[1]) + days * DAY), iso = (t) => t.toISOString().slice(0, 10);
    const say = (all, d, m, y) => { if (y && !ok(y)) return null; const n = MONTHS.indexOf(m); return on(y ? +y : n < from.getUTCMonth() - 6 ? year + 1 : year, n, +d); }, months = MONTHS.join("|");
    return text.replace(/"today":"[\d-]+"/g, () => `"today":"${iso(today)}"`.replaceAll("-", "~"))
      .replace(/\b(\d{4})-(\d\d)-(\d\d)(T?)/g, (all, y, m, d, t) => (!ok(y) ? all : t ? iso(new Date(Date.UTC(+y, m - 1, +d) + days * DAY)) + t : iso(on(+y, m - 1, +d))))
      .replace(new RegExp(`\\b(\\d{1,2}) (${months})((?: at [^,"]+)?), in \\d+ days`, "g"), (all, d, m, at) => { const t = say(all, d, m); return `${t.getUTCDate()}\u00a0${MONTHS[t.getUTCMonth()]}${at}, in ${Math.round((t - today) / DAY)} days`; })
      .replace(new RegExp(`\\b(\\d{1,2}) (${months})( \\d{4})?\\b`, "g"), (all, d, m, y) => { const t = say(all, d, m, y); return t ? `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}${y ? ` ${t.getUTCFullYear()}` : ""}` : all; })
      .replace(/"today":"(\d{4})~(\d\d)~(\d\d)"/g, '"today":"$1-$2-$3"').replaceAll("\u00a0", " ");
  };
  const loaded = real(`/answers.json${version}`).then((r) => r.text()).then((t) => JSON.parse(moved(t))).then((d) => { const p = d.people[who]; keep(`met:${p.me.answer.person}`, "1"); p.me.answer.ends = new Date(Date.now() + 12 * 36e5).toISOString(); return { ...p, papers: d.papers }; });

  const all = (d, command) => Object.entries(d.answers).filter(([k]) => k.startsWith(`${command} `)).map(([, r]) => r.answer);
  const drop = (d, which) => { for (const t of all(d, "my-tray")) t.items = t.items.filter((i) => !which(i)); };
  const now = () => new Date().toISOString();
  /** The whole diary, kept once. A page asks for some days of it. */
  const diary = (d) => { const e = Object.entries(d.answers).filter(([k]) => k.startsWith("see-diary ")).map(([, r]) => r.answer).sort((a, b) => b.items.length - a.items.length)[0]; return e; };
  const about = (d, matter) => diary(d).matters.find((m) => m.id === matter), sorted = (d) => { diary(d).items.sort((a, b) => a.day.localeCompare(b.day) || (a.starts ?? "").localeCompare(b.starts ?? "")); };
  const cards = (d, matter) => all(d, "see-board").flatMap((b) => b.cards).filter((c) => c.id === matter);
  const nextOf = (d, matter) => { const n = diary(d).items.find((i) => i.sort === "court" && i.matter === matter && !i.over); for (const c of cards(d, matter)) c.next = n ? { day: n.day, starts: n.starts, what: n.what } : null; };
  const nextStep = (d, flow) => {
    const at = flow.steps.findIndex((s) => s.state === "now" || s.state === "waiting"); if (at < 0) return;
    const was = flow.steps[at], next = flow.steps.slice(at + 1).find((s) => s.state === "to come"); Object.assign(was, { state: "done", ended: now(), mine: false }); drop(d, (i) => i.id === `step:${was.id}`); if (!next) return;
    Object.assign(next, { state: "now", mine: next.owner !== "client" && next.kind !== "clear" }); for (const c of cards(d, flow.matter)) { c.step = { id: next.id, kind: next.kind, name: next.name, owner: next.owner, mine: next.mine, since: now(), late: false }; if (next.kind === "clear") c.check = "with compliance"; }
    if (next.kind === "clear") { next.id = null; for (const l of all(d, "see-jobs")) for (const j of l) if (j.id === flow.matter) j.check = "with compliance"; for (const j of all(d, "see-job")) if (j.id === flow.matter) j.check = "with compliance"; for (const c of [...all(d, "see-checks").flat(), ...all(d, "see-check")]) if (c.client === flow.client && c.state === "new") c.state = "todo"; }
    for (const t of all(d, "my-tray")) if (next.owner !== "client") t.items.push({ id: `step:${next.id ?? next.kind}`, group: "rest", who: flow.name, ask: next.kind === "clear" ? "Check who they are" : `${next.name} (${flow.called})`, since: now(), go: next.kind === "clear" ? `check/${flow.client}` : `job/${flow.matter}` });
  };
  const sent = new Map(), DECIDED = { clear: ["clear", "ready"], hold: ["hold", "with compliance"], decline: ["no", "with compliance"], "check-again": ["again", "with compliance"] };
  const decide = (name) => (d, i) => { const [state, label] = DECIDED[name]; for (const c of [...all(d, "see-checks").flat(), ...all(d, "see-check")]) if (c.client === i.client) { c.state = state; c.since = now(); c.past?.unshift({ at: now(), answer: name, reason: i.reason, path: null }); }
    const mine = new Set(all(d, "see-flow").filter((f) => f.client === i.client).map((f) => f.matter)); for (const j of [...all(d, "see-jobs").flat(), ...all(d, "see-job")]) if (mine.has(j.id)) j.check = label; for (const m of mine) for (const c of cards(d, m)) { c.check = label; if (name === "clear") c.clash = false; } if (name === "clear") for (const f of all(d, "see-flow")) if (f.client === i.client && f.steps.find((s) => s.state === "now")?.kind === "clear") { drop(d, (x) => x.go === `check/${i.client}`); nextStep(d, f); } return null; };
  const answerDraft = (state) => (d, i) => { const x = all(d, "see-draft").find((y) => y.id === i.draft), gone = []; const before = structuredClone(x); for (const t of all(d, "my-tray")) gone.push(...t.items.filter((y) => y.go === `draft/${x.id}` || (y.id.startsWith("wrote:") && y.who === x.who))); drop(d, (y) => gone.includes(y)); Object.assign(x, { state, wentOut: state === "refused" ? null : i.words ?? x.body }); const message = crypto.randomUUID(); sent.set(message, { before, gone, x }); return { message: state === "refused" ? null : message, undoFor: 10, quote: null }; };
  const DO = {
    touch: () => null, "seen-it": (d, i) => (drop(d, (x) => x.notice === i.notice), null), "no-reply": (d, i) => (drop(d, (x) => x.message === i.message), null),
    approve: answerDraft("approved"), change: answerDraft("changed"), "send-back": answerDraft("refused"),
    "undo-send": (d, i) => { const s = sent.get(i.message); Object.assign(s.x, s.before); for (const t of all(d, "my-tray")) t.items.push(...s.gone); return null; },
    "finish-step": (d, i) => { const f = all(d, "see-flow").find((x) => x.steps.some((s) => s.id === i.step)); nextStep(d, f); return null; },
    clear: decide("clear"), hold: decide("hold"), decline: decide("decline"), "check-again": decide("check-again"),
    "release-filing": (d, i) => { for (const j of all(d, "see-job")) for (const x of j.filings) if (x.id === i.filing) x.state = "released"; drop(d, (x) => x.id === `release:${i.filing}`); return null; },
    "record-answer": (d, i) => { for (const j of all(d, "see-job")) for (const x of j.filings) if (x.id === i.filing) Object.assign(x, i.sent ? { state: "sent" } : { state: "answered", answer: i.answer, refused: !!i.refused }); return null; },
    "check-date": (d, i) => { for (const j of all(d, "see-job")) for (const x of j.dates) if (x.id === i.date) x.checked = d.me.answer.name; for (const i2 of diary(d).items) if (i2.id === i.date) i2.checked = true; drop(d, (x) => x.id === `date-check:${i.date}`); return null; },
    "settle-date": (d, i) => { let m; for (const j of all(d, "see-job")) for (const x of j.dates) if (x.id === i.date) { x.said = i.said; m = j.id; } for (const x of diary(d).items) if (x.id === i.date) { x.over = i.said; m = x.matter; } nextOf(d, m); drop(d, (x) => x.id.endsWith(`:${i.date}`)); return null; },
    "set-date": (d, i) => { const id = crypto.randomUUID(), m = about(d, i.matter), more = { starts: i.starts ?? null, ends: i.ends ?? null, place: i.place ?? null }; for (const j of all(d, "see-job")) if (j.id === i.matter) j.dates.push({ id, day: i.day, what: i.what, by: d.me.answer.name, mine: false, checked: null, said: null, near: false, ...more }); diary(d).items.push({ id, sort: "court", day: i.day, what: i.what, ...more, matter: i.matter, client: m?.client ?? null, called: m?.called ?? null, checked: false, over: null }); sorted(d); nextOf(d, i.matter); drop(d, (x) => x.id.startsWith("deadline:") && x.go === `job/${i.matter}`); return { date: id }; },
    "adjourn-date": (d, i) => { const was = { ...diary(d).items.find((x) => x.id === i.date) }; DO["settle-date"](d, i); return DO["set-date"](d, { matter: was.matter, day: i.day, what: was.what, starts: i.starts, ends: i.ends, place: i.place ?? was.place }); },
    "put-diary": (d, i) => { const id = crypto.randomUUID(), m = about(d, i.matter); diary(d).items.push({ id, sort: i.sort, day: i.day, starts: i.starts ?? null, ends: i.ends ?? null, what: i.what, place: i.place ?? null, matter: i.matter ?? null, client: m?.client ?? null, called: m?.called ?? null, checked: null, over: null }); sorted(d); return { entry: id }; },
    "move-diary": (d, i) => { Object.assign(diary(d).items.find((x) => x.id === i.entry), { day: i.day, starts: i.starts ?? null, ends: i.ends ?? null }); sorted(d); return null; },
    "close-diary": (d, i) => { const e = diary(d); if (i.done) e.items.find((x) => x.id === i.entry).over = "Done"; else e.items = e.items.filter((x) => x.id !== i.entry); return null; },
    "confirm-fact": (d, i) => { for (const f of all(d, "see-flow")) for (const k of f.known) if (i.facts.includes(k.fact)) k.state = "ready"; return null; },
    match: (d, i) => { for (const m of all(d, "see-money")) { const p = m.payments.find((x) => x.id === i.payment), v = m.invoices.find((x) => x.id === i.invoice); if (!p || !v) continue; p.free -= i.amount; v.owed -= i.amount; m.payments = m.payments.filter((x) => x.free > 0); m.invoices = m.invoices.filter((x) => x.owed > 0); for (const b of m.books ?? []) if (b.code === "owed" || b.code === "to-match") b.balance -= i.amount; if (p.free <= 0) drop(d, (x) => x.id === `place:${i.payment}`); } return null; },
    "hold-payment": (d, i) => { for (const m of all(d, "see-money")) { const p = m.payments.find((x) => x.id === i.payment); if (!p) continue; p.free -= i.amount; m.payments = m.payments.filter((x) => x.free > 0); for (const b of m.books ?? []) { if (b.code === "to-match") b.balance -= i.amount; if (b.code === "held") b.balance += i.amount; } if (p.free <= 0) drop(d, (x) => x.id === `place:${i.payment}`); } for (const [k, r] of Object.entries(d.answers)) if (k === key("see-job-money", { matter: i.matter })) r.answer.held += i.amount; return null; },
    "put-away": (d, i) => (drop(d, (x) => x.id === `print:${i.folder}`), null),
    answer: (d, i) => { for (const w of all(d, "see-wallet")) for (const x of w.wallets) for (const p of x.papers) for (const s of p.shares) if (s.id === i.share) Object.assign(s, i.yes ? { state: "open", agentsOk: !!i.agentsOk, until: new Date(Date.now() + s.days * DAY).toISOString() } : { state: "no" }); return null; },
    stop: (d, i) => { for (const w of all(d, "see-wallet")) for (const x of w.wallets) for (const p of x.papers) for (const s of p.shares) if (s.id === i.share) s.state = "ended"; return null; },
  };
  const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
  const NOT_HERE = "This is a demonstration, so that button doesn't do anything here. Everything you can see still opens.";
  window.fetch = async (u, o) => {
    const path = String(u); if (!path.startsWith("/api/")) return real(u, o);
    const d = await loaded, ok = (answer) => json({ ok: true, answer: structuredClone(answer) }), no = () => json({ ok: false, code: "demo", words: NOT_HERE });
    if (path === "/api/me") return ok(d.me.answer);
    if (path === "/api/look") { const p = d.papers[`${o.body.get("paper")} ${o.body.get("page")}`]; if (!p) return new Response(`<p>${NOT_HERE}</p>`, { status: 404, headers: { "content-type": "text/html" } }); const r = await real(`/papers/${p.file}`); return new Response(await r.blob(), { headers: { "content-type": "image/jpeg", "x-pages": p.pages } }); }
    if (path === "/api/out") { location.assign("https://lex-synovate-website.atlascaribbean.workers.dev/#members"); return new Promise(() => {}); }
    if (path !== "/api/do") return no();
    const { command, input } = JSON.parse(o.body), kept = d.answers[key(command, input)];
    if (command === "see-diary") { const e = diary(d); return ok({ ...e, from: input.from, to: input.to, items: e.items.filter((x) => x.day >= input.from && x.day <= input.to) }); }
    if (DO[command]) { try { return ok(DO[command](d, input) ?? null); } catch (e) { console.error(command, e); return no(); } }
    return kept ? json(structuredClone(kept)) : no();
  };
  // Papers and downloads open in a tab of their own, from the office itself. There's no office behind this one.
  document.addEventListener("submit", (e) => { if (e.target.getAttribute("action")?.startsWith("/api/")) { e.preventDefault(); e.stopImmediatePropagation(); const s = document.getElementById("demo-said"); s.textContent = "In the real office, this opens the paper in its own tab."; setTimeout(() => { s.textContent = ""; }, 5000); } }, true);
  document.addEventListener("DOMContentLoaded", () => {
    const pick = document.querySelector("#demo select"); for (const [id, name] of Object.entries(PEOPLE)) pick.add(new Option(name, id, id === who, id === who));
    pick.addEventListener("change", () => { location.assign(`/?as=${pick.value}`); });
    if (!location.hash) history.replaceState(null, "", `${location.pathname}#${first}`);
  });
})();
