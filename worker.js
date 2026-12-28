// Sandbox payment demo for the preview link. NOT the production service.
//
// Serves the site's pages, and runs the "Pay an invoice" card flow against WiPay's PUBLIC SANDBOX
// (account 1234567890, key 123): no real money can move. It follows the same rules as Plenty's
// checkout service (services/checkout/src/invoices.ts), minus the database: what the return needs
// (payment ref, original total, page to go back to) travels in WiPay's echoed `data` field, signed
// with DEMO_SECRET so it can't be altered.
//
//   POST /pay/invoice   { invoices: [{invoice, amount}], currency, name, email, reference, returnTo } -> { url }
//   GET  /wipay/return  WiPay sends the payer back here -> 303 to the page's #pay?result=… view
//
// Every page gets window.PLENTY = { checkoutUrl, sandbox: true } and window.plentyPay(), the same
// helper Plenty's site build injects.

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const WIPAY = { host: "https://ttsb.wipayfinancial.com", account: "1234567890", key: "123", environment: "sandbox", country: "TT" };
const CURRENCIES = ["TTD", "USD"];
const INVOICE_RE = /^[A-Z0-9][A-Z0-9\-/.]{2,23}$/;

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const money = (cents) => (cents / 100).toFixed(2);
const sign = (secret, s) => createHmac("sha256", secret).update(s).digest("base64url").slice(0, 32);
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

function plan(body, origin) {
  const fail = (m, s = 400) => { const e = new Error(m); e.status = s; throw e; };
  if (!body || typeof body !== "object") fail("That request wasn't understood.");
  const list = Array.isArray(body.invoices) ? body.invoices : [];
  if (!list.length || list.length > 10) fail("Please add between 1 and 10 invoices.");
  const invoices = list.map((i) => {
    const invoice = String(i?.invoice ?? "").trim().toUpperCase();
    const amount = Number(i?.amount);
    const cents = Math.round(amount * 100);
    if (!INVOICE_RE.test(invoice) || !(amount > 0) || amount > 1_000_000 || Math.abs(amount * 100 - cents) > 1e-6) {
      fail("Please check the invoice numbers and amounts, your name and your email address.");
    }
    return { invoice, cents };
  });
  if (new Set(invoices.map((i) => i.invoice)).size !== invoices.length) fail("The same invoice number appears twice.");
  const currency = String(body.currency ?? "").toUpperCase();
  if (!CURRENCIES.includes(currency)) fail(`Card payments in ${currency || "that currency"} aren't available. Please choose TTD or USD.`);
  const name = String(body.name ?? "").trim().slice(0, 60);
  const email = String(body.email ?? "").trim();
  if (!name || email.length > 50 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Please check the invoice numbers and amounts, your name and your email address.");
  let back;
  try { back = new URL(String(body.returnTo ?? "")); } catch { fail("That request wasn't understood."); }
  if (back.origin !== origin) fail("This site isn't allowed to take payments.", 403);
  const ref = "P" + Date.now().toString(36).toUpperCase().padStart(8, "0") + randomBytes(3).toString("hex").toUpperCase();
  return { ref, currency, invoices, totalCents: invoices.reduce((t, i) => t + i.cents, 0), name, email, path: back.pathname };
}

async function payInvoice(req, env, url) {
  if (req.headers.get("Origin") !== url.origin) return json({ error: "This site isn't allowed to start a payment." }, 403);
  if (Number(req.headers.get("content-length") ?? 0) > 32 * 1024) return json({ error: "Request too large." }, 413);
  let p;
  try { p = plan(await req.json(), url.origin); } catch (e) { return json({ error: e.status ? e.message : "That request wasn't understood." }, e.status ?? 400); }

  // What the return needs, signed so the payer's browser can't change it on the way back.
  const state = JSON.stringify({ r: p.ref, c: p.totalCents, u: p.currency, b: p.path });
  const data = JSON.stringify({ s: state, h: sign(env.DEMO_SECRET, state), invoices: p.invoices.map((i) => i.invoice) });
  const fields = {
    account_number: WIPAY.account, country_code: WIPAY.country, currency: p.currency, environment: WIPAY.environment,
    fee_structure: "merchant_absorb", method: "credit_card_co", order_id: p.ref, origin: "lex-synovate-demo",
    response_url: `${url.origin}/wipay/return`, total: money(p.totalCents), email: p.email, name: p.name, data,
  };
  try {
    const r = await fetch(`${WIPAY.host}/plugins/payments/request`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(fields).toString(),
      redirect: "manual",
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url || !/^https:\/\/[a-z]+\.wipayfinancial\.com\//.test(j.url)) throw new Error(`WiPay ${r.status}: ${j.message ?? "no checkout url"}`);
    console.log(JSON.stringify({ msg: "sandbox payment started", ref: p.ref, total: money(p.totalCents), currency: p.currency }));
    return json({ url: j.url, ref: p.ref });
  } catch (e) {
    console.log(JSON.stringify({ msg: "sandbox payment not started", ref: p.ref, error: String(e?.message ?? e) }));
    return json({ error: "Card payment couldn't be started just now. Please try again in a few minutes, or pay by bank transfer." }, 502);
  }
}

function wipayReturn(url, env) {
  const q = url.searchParams;
  const go = (path, result, s) => {
    const hash = new URLSearchParams({ result, ...(s ? { ref: s.r, cur: s.u, total: money(s.c) } : {}) });
    return new Response(null, { status: 303, headers: { Location: `${url.origin}${path}#pay?${hash}`, "Cache-Control": "no-store" } });
  };
  let s = null;
  try {
    const d = JSON.parse(q.get("data") ?? "");
    if (typeof d.s === "string" && same(d.h, sign(env.DEMO_SECRET, d.s))) s = JSON.parse(d.s);
  } catch { /* no usable data */ }
  const path = s && typeof s.b === "string" && s.b.startsWith("/") && !s.b.startsWith("//") ? s.b : "/";
  if (!s || q.get("order_id") !== s.r) {
    console.log(JSON.stringify({ msg: "sandbox return without valid state", order_id: (q.get("order_id") ?? "").slice(0, 40), status: q.get("status") }));
    return go(path, "unknown", null);
  }
  const txn = q.get("transaction_id") ?? "";
  let result = "failed";
  if (q.get("status") === "success") {
    const want = createHash("md5").update(txn + money(s.c) + WIPAY.key).digest("hex");
    result = txn.includes(`-${s.r}-`) && same(String(q.get("hash") ?? "").toLowerCase(), want) ? "paid" : "unconfirmed";
  }
  console.log(JSON.stringify({ msg: "sandbox payment returned", ref: s.r, said: q.get("status"), result }));
  return go(path, result, s);
}

// The same helper Plenty's site build injects, pointed at this Worker.
const HELPER = `<script>
window.PLENTY=Object.assign(window.PLENTY||{},{checkoutUrl:location.origin,sandbox:true});
window.plentyPay=async function(p){
  var c=window.PLENTY;if(!c.checkoutUrl)throw new Error("preview");
  p=p||{};
  var r=await fetch(c.checkoutUrl.replace(/[/]+$/,"")+"/pay/invoice",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({invoices:p.invoices,currency:p.currency,name:p.name,email:p.email,reference:p.reference||"",returnTo:location.href.split("#")[0]})});
  var j={};try{j=await r.json();}catch(x){}
  if(!r.ok||!j.url){var e=new Error(j.error||"status "+r.status);e.friendly=!!j.error;throw e;}
  location.assign(j.url);
};
</script>`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/pay/invoice") {
      return req.method === "POST" ? payInvoice(req, env, url) : json({ error: "not found" }, 404);
    }
    if (url.pathname === "/wipay/return" && req.method === "GET") return wipayReturn(url, env);

    // Version 1 is the firm's site now. Links to its old address still work, and keep the page they point to.
    if (/^\/lex-synovate-v1(\.html)?$/.test(url.pathname)) return new Response(null, { status: 302, headers: { Location: `/${url.search}` } });

    const res = await env.ASSETS.fetch(req);
    if (!(res.headers.get("Content-Type") ?? "").includes("text/html")) return res;
    return new HTMLRewriter().on("head", { element(el) { el.append(HELPER, { html: true }); } }).transform(res);
  },
};
