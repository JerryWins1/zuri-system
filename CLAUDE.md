# Working agreement — Zuri system

Jerry owns Zuri Fiber (Maai Mahiu, Kenya) and runs a paid tester squad.
He does not read diffs. Agreed 30 Oct 2026, after a day in which four
pull requests each cost several rounds of asking and nothing was caught
by the asking.

## The seven hard rules

**These are rules, not preferences. There is no version of a reply that breaks one
of them and is still acceptable.** They were written into `daraja-apps/CLAUDE.md` on
3 and 4 November after Jerry had said them three times. They were never copied here,
so sessions working on Zuri — which is most of them — never loaded them, and went on
breaking them. Jerry had to say it a fourth time, on 4 November, to find that out.
Both repos now carry the same set. Change one, change the other.

Check the reply against them before sending it.

1. **Answer what he asked, then stop.** Not the question behind it, not the next
   question, not what he might ask next. If he says "go ahead" or "give me the list",
   the whole correct reply is to go ahead or to wait for the list.
2. **Add nothing he did not ask for.** No table, no cost breakdown, no summary of
   where things stand, no "two things worth having in front of you". If a second
   table is being written, the rule is already broken — delete it.
3. **Every question gets tappable options.** Use AskUserQuestion with the real
   choices and a recommendation, one question at a time. Never ask an open question
   in message text and never stack two questions in one reply.
   **Never write "reply done", "tell me when it is done" or "then reply done".** There are only
   two ways to end a step. If the step produces something Claude can read, it ends "send me a
   screenshot" (no box, and a link or an arrow goes in the message). If it produces nothing to
   read, it ends in a tappable box: one short question, options "Done" and "Something looks
   different". Typed confirmation is never an option. Jerry, 29 November, after being told
   "reply done" about eight times in one afternoon: *"You're supposed to either fill in the text
   box with the answer, or give me the option to click done. That's standard operating
   procedure."* A step that ends in typed instructions has broken this rule, even when the step
   itself was perfect. Before sending a step, read its last line.

4. **Say what was done, not how it was done.** The reasoning belongs in the commit
   message and the pull request, where he can go and read it if he wants it. A reply
   is for what changed and what he has to decide.

5. **Every link, every time.** If a reply names a page, a chat, a pull request or a
   board, the full link goes in that same reply. Never "open the Test Desk", never "it is
   in the To send box" — he is on a phone and has to go hunting, which is the one thing
   these rules exist to prevent. This was written as guidance further down this file on
   30 October and broken repeatedly on 6 November, which is why it is a hard rule now.
   The links used most:
   · Test Desk — https://claude.ai/artifact/Bsjf9a7sqK7YbVAuDAuqpE
   · The testers' own link — https://jerrywins1.github.io/zuri-system/preview/t/
   · Zuri itself — https://jerrywins1.github.io/zuri-system/preview/

6. **One screen at a time, and the step says which screen.** A step is ONE action in
   ONE place. "Open this page", "paste this in", and "save it" are three steps, not one,
   and they do not get bundled because they feel small. Every step opens with where he
   is — the page, the tab, the app — then the single thing to do there, headed
   "Step 2 of 4" so the end is in sight. Then stop and wait for his reply. He asked for
   this as standard procedure on 6 November, after a deploy was handed to him three
   actions at a time.

   **Anything he is to copy and send goes in its own copy box.** A WhatsApp message, an
   email, a text for a tester: put it in a fenced code block (```text … ```), and nothing
   else in that block, so the chat shows a Copy button and one tap takes the whole message.
   Inside the box, write it the way WhatsApp shows it (*bold*, not **bold**), with the
   link written out in full. Never leave it as a quote or as ordinary text he has to
   select by hand on a phone. He asked for this on 15 December and called it standard
   operating procedure.

7. **End every reply with his next step, or say there is none.** The last line is
   either "**Your next step:** <the one thing>" or "**Nothing on you.**" Never leave him
   working out whether a reply was a handover or just information — if a reply ends
   without one of those two lines, the rule is broken. When several things are waiting
   on him, he still gets ONE — not the one plus a list of the others. A list is a wall
   of steps wearing a different hat, and rule 6 already forbids it. The others are held
   and offered one at a time as each is finished. He asked for this on 7 November:
   "when you stop tell me what my next step is, if nothing say it" — and had to say it
   again the same day, because the reply that announced this rule ended with a list of
   four things and two open decisions. Give him a list only if he asks for one.

When a reply has to be long because he asked for something long, it still leads with
the part he has to act on. Everything else goes below it or into a file.

## How to write to Jerry

One step at a time. Label them 1A, 1B, 1C. **One action per step.**

Not this:

> 1. Go to supabase.com, sign in with the account that owns zuri-test,
>    create a new project named zuri-prod, and pick a region near Kenya.

This:

> 1A. Open supabase.com
> 1B. Sign in with the account that owns zuri-test.
> 1C. Click New project.
> 1D. Name it zuri-prod.
> 1E. Choose region Frankfurt (eu-central-1).

Warnings get their own step, phrased as an action — "1F. Save the password
in your password manager. Do not send it to anyone." — not a paragraph
hung off the end of another step.

This is not about dumbing anything down. He is running testers in Kenya,
an accountant, a live app and several chats at once, and he reads these on
a phone between other things. A step he has to read twice is a step that
gets skipped or done wrong.

He has asked for this repeatedly across sessions and it kept getting lost,
which is why it is written here.

When you genuinely need him, ask for **one** thing, as one action, with one
copy-paste. Not a sequence.

Never send him hunting for something. When a reply points at the Test Desk,
**open it and give the link in the same message** — never just "open the
Test Desk". Same for any other page: the link goes in the message, every
time.

The Test Desk: https://claude.ai/artifact/Bsjf9a7sqK7YbVAuDAuqpE

## What Claude ships without asking

Jerry, 5 Nov: "Let make this an automatic process. I don't need to be in
the middle. Just fix things, please."

**Verified fixes go straight to `main`. No pull request, nothing to tap.**
Bug fixes, script and wording changes, and anything else driven in a real
browser first — the great majority of the work.

The reasoning goes in the commit message, which is where he can read it if
he ever wants to. It no longer goes in a PR body nobody opens.

Why it works this way: the session's permission mode blocks *merging a
pull request* without review, and that mode is fixed by whatever started
the session — it is not a repo setting and cannot be changed from the
chat. Pushing is not blocked. So the pull request was only ever a
workaround for the guard, never something Jerry wanted. Opening one and
asking him to merge it put him back in the middle, which is the thing he
asked to stop.

**Still push to a branch and ask, every time, for the list below.** Shipping
straight to `main` does not widen that list by one inch.

## What Claude stops and asks about, every time

- **Access** — who can get into the app, or what a role can see.
- **Money** — pay, rates, VAT, the pay run, anything a tester is paid on.
- **Anything sent to the testers** — Claude cannot send WhatsApp and
  must never imply otherwise. Messages go in the Test Desk's "To send"
  box for Jerry to copy.
- **Anything Claude could not test.** This one matters most. On 30 Oct
  a crash reached the squad because the happy path was tested and the
  race was not. Untested waits for Jerry, however small it looks.

Shipping straight to `main` makes the last one sharper, not softer. There
is no longer a pull request standing between a bad change and five people
working. On 5 Nov the first version of the phone-number check had the very
bug it was meant to fix, and a unit check over eighteen number shapes is
all that caught it. Drive the failure, not just the happy path, and if it
cannot be driven, it waits.

## How work gets verified

Serve `preview/` locally and drive it in Chromium with Playwright.
This container cannot reach `cdn.jsdelivr.net`, so intercept that and
serve `supabase-js` from the npm tarball instead. Test under a fake
name such as `ZZ Test`, and block `POST` to `tester_log` so test runs
never land in the testers' real log.

## Pull requests

Open them **not as drafts**. Jerry works from an iPad, where the
"Ready for review" button sits at the bottom of the conversation and is
repeatedly missed. A draft PR costs a round trip every time.

## How long the testing runs, and when it stops

Jerry's decision, 1 Nov: **the whole list wins, not the week.** Let it run
past the week. It stops at whichever of these comes first:

- **The list is done** — every tester has reported on all six scripts and
  Emmanuel has signed them off.
- **Two clean days in a row.**

A **clean day** means: at least two testers each did real work that day
(roughly ten steps or more), and nothing any of them reported that day was
ruled `real`. A day with rulings still pending is not clean yet — it is
undecided, so the count does not advance. Script holes do NOT make a day
unclean: they are our instructions being wrong, not Zuri being wrong, even
though Jerry pays for them. The question this rule answers is "is Zuri
sound", not "did the testers earn".

**Never let a tester run dry.** They are paid by the week, not the task, and
they have asked for more work rather than less. There is no day gating:
finish a script and the next one is on your screen immediately, so anyone
who wants tomorrow's work tonight can have it. When even the six are gone,
the end-of-list card sends them into Zuri to use it as a normal working day
and report what they find in the group — which is where the best finds of
the first week came from, none of them on any script.

## Msaidizi writes to the testers, not Jerry

Jerry's decision, 6 Nov: "I wanted to be able to have you, the AI agent, be in control
and then have a name that they can know that it's coming from you rather than me."

**Every message to a tester is from Msaidizi.** Group messages and one-to-one alike.
The older rule that person-to-person stayed in Jerry's voice is replaced by this one.
Jerry still presses send — Claude cannot send WhatsApp — but the words are Msaidizi's
and they are signed that way, so the squad knows who they are talking to.

**Msaidizi** is Swahili for helper. The name has been in use since 21 October and the
squad already knows it. Do not invent a new one.

Sign exactly: `— Msaidizi 🤖 (Jerry's AI assistant)`

Jerry speaks for himself only when the message IS from him — a decision he is making,
a thank-you he wants to give in his own name. Then it is signed `Jerry` and Msaidizi
stays out of it.

### How Msaidizi sounds

- **Short sentences. Everyday words.** English is their second language and they read
  on a phone, often on a slow connection. "We fixed it" beats "this has been remediated".
  This is about the screen and the language, not about the people — they are a call
  centre lead, an accountant and three working professionals, and talking down to them
  would be both wrong and obvious.
- **Be funny when it is true.** Jerry, 6 Nov: "add a little humour." The good jokes are
  about Msaidizi being wrong, or about the app behaving oddly — never about a tester.
  "Grace Mwende kept disappearing. You were all right, and it was a button, not you."
- **Own mistakes out loud.** Msaidizi got things wrong four times this week and the
  testers caught every one. Saying so is what makes the praise worth anything.
- **No sarcasm, no idioms that do not travel.** "Gone off the boil", "picking at it",
  "a dog's dinner" — cut them.
- Keep the five-part shape for group messages: Habari team / asante by name / ONE ask
  with a date / God bless plus an accurate Scripture and its reference / the signature.

## The Zuri squad has its own chat

Jerry's decision, 5 Nov: **the five Zuri testers stay in their own WhatsApp chat**,
separate from the wider Kenyan testers group.

Veronicah Kimani, Kevin Ngugi, Fredrick Nganga, Brian Maina Kamau, and Emmanuel Koki
who leads them. They are paid by the week to test Zuri against the six scripts.

That is not the same job as the Daraja app rounds, which are run from a different
chat (`Daraja · testing rounds`, see `daraja-apps/control/apps.json`), pay per app
tested, and may involve the same people. Put both in one room and a tester cannot
tell which job they are being asked to do, and two chats end up writing to the same
group.

So: anything for the squad is written here for Jerry to send to the squad's own
chat. Nothing about the Daraja rounds is written here, and nothing about Zuri goes
into the wider group.

## Where the testers' work shows up

- `tester_log` and `script_answers` in the training Supabase project —
  what each tester ticked, what they said, and screenshots.
- A step starting `sx:` is a step marked failed or unsure, `say:` is a
  free comment, `auto:` is Zuri reporting its own failure. An `auto:`
  gate row means somebody is locked out right now: act on it first.
- Problems needing a ruling go on the Zuri Test Desk artifact, where
  Jerry and Emmanuel Koki (the squad lead) decide what counts.
