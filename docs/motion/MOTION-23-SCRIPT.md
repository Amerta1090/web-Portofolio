# MOTION-23 — Perception Validation Kit (Script, Invitations & Scoring)

**Target URL:** `https://portfolio.abdulmajidr708.workers.dev`
**Thresholds:** `docs/motion/RESEARCH.md` §8.1 (locked; never relax after seeing results)
**Sample:** ≥ 5 recruiters / hiring people (`R1`–`R5+`) and ≥ 5 developers (`D1`–`D5+`), none of whom built the site. Both **desktop** and **phone** must be represented in each group (recommended: 3 desktop + 2 phone per group).
**Privacy:** Consent-free anonymous answers — record **no** name, email, company, or handle. Log only participant code (`R1`, `D1`, …), role group, device (`desktop` / `phone`), and raw responses.

---

## 1. Neutral Invitation Texts

> **Rule:** Never mention *motion*, *animations*, *design theory*, *redesign*, or any word from the reaction-card list. Keep the ask under 5 minutes.

### English (Recruiter / Hiring Manager)
> Hi! I'm doing a quick 5-minute usability check on a personal website (`https://portfolio.abdulmajidr708.workers.dev`) and would love an honest first impression from someone who reviews engineering profiles. No sign-up, completely anonymous — just 5 short questions (can be done on laptop or phone). Would you mind taking 5 minutes here: `<FORM_OR_CALL_LINK>`? Honest criticism is the most helpful part.

### English (Developer)
> Hey! Running a 5-minute anonymous usability test on my site (`https://portfolio.abdulmajidr708.workers.dev`). Looking for honest reactions from fellow devs on desktop or mobile — no login, ~5 short questions. Mind giving it a quick look via `<FORM_OR_CALL_LINK>`? Blunt feedback is welcome.

### Bahasa Indonesia (Recruiter / Hiring)
> Halo! Saya sedang melakukan uji kesan singkat (~5 menit) untuk website pribadi (`https://portfolio.abdulmajidr708.workers.dev`) dan butuh pandangan jujur dari sudut pandang recruiter/hiring. Sepenuhnya anonim tanpa login — cukup 5 pertanyaan singkat (bisa lewat laptop atau HP). Boleh minta waktunya 5 menit di `<FORM_OR_CALL_LINK>`? Masukan jujur dan kritis sangat membantu.

### Bahasa Indonesia (Developer)
> Halo! Lagi bikin uji singkat (~5 menit) buat website pribadi (`https://portfolio.abdulmajidr708.workers.dev`). Butuh reaksi jujur dari sesama developer, bebas lewat desktop atau HP — anonim, tanpa login, cuma 5 pertanyaan pendek. Boleh bantu isi di `<FORM_OR_CALL_LINK>`? Kritik blak-blakan sangat diterima.

---

## 2. Live Moderated Session Script (~5 minutes)

Use for screen-share (Google Meet / Zoom / Discord) or in-person on laptop/phone. Do **not** explain the site beforehand.

1. **Setup (30 s)**
   - Note group (`recruiter` / `developer`) and device (`desktop` / `phone`).
   - Say: *"I'm testing the site, not you. There are no right or wrong answers, and blunt criticism helps most. I'll show you the site for 5 seconds first, then ask a couple of quick questions."*

2. **Test 1 — 5-Second Test (45 s)**
   - Open `https://portfolio.abdulmajidr708.workers.dev` at the top of the page. Start a 5-second timer, then switch tab / hide the screen.
   - Ask immediately:
     - **Q1a:** *"What does this person do?"*
     - **Q1b:** *"Name one project you remember (it's fine to say 'none')."*
   - Record exact phrasing.

3. **Test 2 — First-Click Task (45 s)**
   - Bring the site back at the top (`/`).
   - Say: *"Show me this person's best work. Don't overthink it — just click or tap where you'd go first."*
   - Start stopwatch when you finish the sentence; stop on the first click/tap.
   - Record: clicked target (label + href/section) and elapsed seconds.

4. **Free Explore (60–90 s)**
   - Say: *"Take about a minute to scroll through the homepage and click around however you normally would."*
   - Stay silent; note any hesitation, misclick, or visible lag.

5. **Test 3 — Reaction-Card Word Choice (45 s)**
   - Show the 20-word list below (alphabetical, ungrouped).
   - Say: *"Pick **exactly 5 words** that best fit your impression of the site."*

   ```
   approachable   boring         clean          cluttered      confusing
   creative       dated          fast           generic        impressive
   memorable      minimal        overwhelming   playful        polished
   professional   slow           technical      thoughtful     trustworthy
   ```

6. **Test 4 — Role-Specific Intent & Concrete Recall (45 s)**
   - **If Recruiter / Hiring:**
     - **Q4-R:** *"Based on this site, would you shortlist or forward this candidate to a hiring manager?"* (`Yes` / `No` + 1-sentence why)
   - **If Developer:**
     - **Q4-D1:** *"Would you bookmark this site or share it with a colleague?"* (`Yes` / `No`)
     - **Q4-D2:** *"Which specific detail stood out or impressed you (if any)?"* (record exact quote)

7. **Test 5 — Motion Comfort Check (30 s)**
   - **Q5:** *"Did anything on the site feel slow, distracting, or nauseating?"* (`Yes` / `No`; if `Yes`, note what and where).

---

## 3. Async Form Blueprint (Google Forms / Lyssna Free Tier)

If running asynchronously without a live call:
- **Part A (5-second test):** Use Lyssna / Useberry free tier (5-second image/URL test of `/` at 1440×900 or 375×812) OR put a clear instruction on Page 1 of Google Forms: *"Open `https://portfolio.abdulmajidr708.workers.dev`, look for 5 seconds, close the tab, then answer Q1–Q2 without looking back."*
- **Form structure (anonymous — turn OFF email collection):**
  1. **Role** (radio, required): `Recruiter / Hiring / Talent` · `Software / AI / ML Developer`
  2. **Device used** (radio, required): `Desktop / Laptop` · `Phone`
  3. **5-second test — Q1a** (short text, required): *"After a 5-second look, what does this person do?"*
  4. **5-second test — Q1b** (short text, required): *"Name one project you remember from that 5-second look (type 'none' if none)."*
  5. **First-click — Q2** (page break; ask them to reopen `/` at the top): *"Imagine you want to see this person's best work. What did you click/tap first, and roughly how many seconds did it take?"* (two fields: target label/link + seconds, or use Lyssna/Useberry first-click test for exact timing).
  6. **Free explore + Word choice — Q3** (checkboxes, validation: **Select exactly 5**, required): the exact 20 alphabetical words from §2.5.
  7. **Role question — Q4** (branch by Role):
     - Recruiters: *"Would you shortlist or forward this candidate?"* (`Yes` / `No`) + *"Why? (optional)"*
     - Developers: *"Would you bookmark or share this site?"* (`Yes` / `No`) + *"Which specific detail stood out or impressed you? (required — type 'none' if none)"*
  8. **Motion comfort — Q5** (radio + optional text, required): *"Did anything feel slow, distracting, or nauseating?"* (`No` / `Yes`) + *"If yes, what and where?"*

---

## 4. Scoring Rules (Locked to `RESEARCH.md` §8.1)

| Metric | How to score a response as PASS | Pass threshold |
| --- | --- | --- |
| 5s role clarity | Mentions AI, ML, machine learning, systems builder/engineer, or software/AI engineer | **≥ 80%** of all participants |
| 5s project recall | Names any real project visible on the site (e.g., *AI Quranic Tafsir*, *Red Devil Dynamics*, *IJO PLIS*, *NyatetDuwit*, *Retro Portfolio*) or an unmistakable description of one | **≥ 60%** of all participants |
| First-click | First click is Hero primary CTA (`/work` or `#projects`), top-nav `Work`, or a featured project/case-study card | **≥ 80%** correct **and** median **< 10 s** |
| Word choice | Exact string match in the 5 chosen words | `professional` **≥ 70%**; `impressive` OR `memorable` **≥ 60%**; `overwhelming`, `cluttered`, `generic` **each ≤ 20%** |
| Recruiter shortlist | `Yes` to shortlist/forward | **≥ 4 of 5** (≥ 80%) |
| Developer bookmark + recall | `Yes` to bookmark/share; distinct concrete details counted across developer quotes (e.g., Signal Loom graph, live `/design` tokens, case-study metric, lab exhibit, keyboard palette — vague praise like "nice UI" does not count) | **≥ 3 of 5** (≥ 60%) yes **and** **≥ 3** distinct concrete details |
| Motion comfort | `Yes` to slow / distracting / nauseating | **≤ 1** participant per group |

**Verdict rule (M23.4):**
- **All thresholds met** → mark `MOTION-23 DONE` and set `MOTION-10 READY`.
- **Any single threshold missed** → mark `MOTION-23 DONE (LOOP)` and open loop sprint(s) (`MOTION-L1`, `MOTION-L2`, …) naming the exact failed measurement(s), then re-run `MOTION-16` and `MOTION-23`. Never relax a threshold after seeing results.

---

## 5. Raw Response Log (Fill during M23.2)

| ID | Group | Device | 5s Role | 5s Project | 1st Click (target / s) | 5 Words | Shortlist / Bookmark | Concrete Detail Quote | Motion Issue? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | recruiter | | | | | | | — | |
| R2 | recruiter | | | | | | | — | |
| R3 | recruiter | | | | | | | — | |
| R4 | recruiter | | | | | | | — | |
| R5 | recruiter | | | | | | | — | |
| D1 | developer | | | | | | | | |
| D2 | developer | | | | | | | | |
| D3 | developer | | | | | | | | |
| D4 | developer | | | | | | | | |
| D5 | developer | | | | | | | | |
