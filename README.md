# Lex Synovate

The website of **Lex Synovate** (Let's Synovate™), a practice of several disciplines in Trinidad and Tobago: law, tax, forensic accounting and compliance. Sheldon Mycoo is its Principal Consultant. Version 1, Classic, was chosen on 28 December 2026 and is now the site itself.

| File | What it is |
|---|---|
| `index.html` | **The firm's site.** The firm, its people, seven practice areas, consulting, library, contact, and settling a fee note. `/lex-synovate-v1` leads here. |
| `area.js`, `area.css` | **The clients' area** (`#clients`): sign in, create a profile, the identity check, two example clients, and fee notes. Also the way in for members of the firm (`#members`). |
| `tape.js` | The hero: a brief tied in pink tape, drawn as lines. It stands still for visitors who ask for less motion. |
| `versions.html`, `lex-synovate-v2.html`, `lex-synovate-v3.html` | The directions that weren't chosen, kept for reference. |
| `worker.js` | Serves the pages, and runs the WiPay **sandbox** payment. No real money can move. |
| `office/` | The office behind the site (below). |

## How it speaks

- **As a firm.** "We", never one attorney. Sheldon Mycoo's own standing and certifications are on that profile only.
- **Discreetly, about money most of all.** No fees, prices or payment links in the public pages. Fee notes are only in the clients' area, tied up in pink tape like a brief. They open closed, and every amount is covered until the client asks to see it. `#pay?inv=LXS-1234&amt=2500` still works from a fee note's own link.
- **From local guidance first.** The customs (`#customs`) are the Law Association of Trinidad and Tobago's, and the rule in `#traditions` is from the code of ethics (Part A, rule 23). The pink tape is English, and the page says so.
- **Clients are never named.** No client lists, results or testimonials.

## The advertising rules

The [Legal Profession (Third Schedule) (Amendment) Rules, 2026](http://laws.gov.tt/ttdll-web/revision/download/126294?type=amendment) (Legal Notice 844) name websites as advertising. Before changing any words, check them against Part B, rule 6. Among other things, the site may not:

- be false or misleading, or raise expectations it can't justify;
- carry testimonials or endorsements;
- name staff who aren't attorneys, or name an attorney who isn't a partner without saying what they are (associate, assistant or consultant);
- call anyone a specialist, expert or leader, or established or experienced;
- mention fees, discounts or the quality of the service, or compare it with anyone else's.

Part B also says not to hold out someone who can't practise law as a partner, associate or consultant (rule 3), and not to share fees or partner with them in the practice of law (rule 9). So the site names disciplines, and not accountants or consultants. **An attorney should read the whole site against these rules before launch.** Nobody has yet.

## Before launch

- **People:** Sheldon Mycoo, Adam Fernandes and Ashley Motilal (`PEOPLE` in `index.html`). The two attorneys have only a name and a title until they send their own words.
- Nothing typed in the clients' area is sent anywhere: a profile stays in the visitor's browser, and the identity check gives a sample result. It needs the working office, the firm's Didit account and a privacy notice before it opens.
- `#members` opens the demonstration office with no password. In the working office each member signs in with their email, a password and a code.
- Contact details are bracketed placeholders. The contact form and the newsletter aren't connected.
- Sheldon Mycoo's credentials (Certified AML Consultant, Certified Fraud Examiner, Allum Chambers) need confirming.
- The library is empty. Add only published pieces the firm has approved; any court decision must be real and accurately cited.

## Deploy

Hosted on Cloudflare Workers (static assets). From this folder:

```
npx wrangler deploy
```

Files listed in `.assetsignore` (README, config) are not served.

## The office (`office/`)

A clickable demonstration of the Lex Synovate office: the attorney's day, eight made-up clients, and one client's own pages. It lives at
**https://lex-synovate-office.atlascaribbean.workers.dev** and is linked from the start page.

- `public/` is what is served: the office's real pages (built), the recorded answers (`answers.json`), and `demo.js`, which plays them back. There is no server and no database, and nothing anyone does there is saved.
- `/?as=attorney` opens it as the principal, `/?as=fernandes` or `/?as=motilal` as a colleague, and `/?as=client` as Dana, a client. Each sees only what they would in the working office.
- Dates move by themselves, so a hearing eight days away is always eight days away.
- The pages come from the office's own repo. To refresh them, record there (`node system/demo-law.ts <folder>`), then run `node office/build.mjs <folder>` here.
- Deploy: `cd office`, then `npx wrangler deploy`.
