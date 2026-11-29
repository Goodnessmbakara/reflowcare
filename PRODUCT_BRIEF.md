# Product Brief — ReflowCare

> **Hackathon:** 10Alytics Global Hackathon 2026 — **Track 1: Health**
> **Theme:** UN SDG 12 — Responsible Consumption & Production
> **Built By:** 3-Person Pod *(Team Name & Members go on Slide 1 of the Final Pitch Deck)*

---

## 1. What Are We Building? (The 15-Second Summary)

**`ReflowCare`** is a smart **traffic-cop** website and robot helper that stops hospitals from running out of beds or throwing good medicine in the trash.

One hospital can have a giant waiting line and exhausted nurses while a sister site down the road has empty beds and medicine going bad. ReflowCare spots nurse burnout early, moves waiting patients to open wards, rescues near-expiry kits, blocks wasteful purchase orders, and counts the money, electricity, water, and smoke saved — with n8n email alerts for one-click approval and a public 15-second country rescue that needs no login.

Authoritative product + design docs: `PRD.md`, `DESIGN.md`.

---

## 2. Why We Combined H1 + H2 + Environmental Into One Product

If you look at the official 10Alytics Track 1 prompt, it actually has **two parts** that must work together:
1. **The Core Data Objectives (5 Official CSV Files — H1):** Analyze 32 countries and 212 regions (`2018–2024`), measure COVID-19 shock and recovery, find systems under capacity strain, and explain the links between **spending, workforce pressure (burnout & vacancies), waiting times, and length of stay**.
2. **The Official Problem Statement (SDG 12 — H2 + Environment):** *"How can healthcare providers **increase patient capacity** AND **improve the availability of essential medical supplies while reducing resource wastage, unnecessary procurement, and the environmental impact of healthcare operations** (medical supplies, pharmaceuticals, electricity, water, and clinical waste)?"*

**Why combining them is our unfair advantage:**
- Teams that **only analyze waitlists** miss the **medical supply, procurement, electricity, water, and clinical waste** half of the prompt.
- Teams that **only build a medicine tracker** ignore the **5 actual CSV files** provided for the challenge.
- **Our unified product connects both halves:** Our **H1 Capacity Engine** uses the official 5 CSVs to forecast where patients and beds are stuck, and our **H2 + Eco Automation Engine** uses those forecasts to stop blind supply orders, rescue expiring medicines, and cut electricity, water, and toxic waste.

---

## 3. The Problem (In Simple English)

Hospitals today are stuck in a costly triple trap:

1. **Money Does Not Automatically Buy Capacity:**
   - Look at the data: **New Zealand (`\$4,697/person`)** spends **64% less** than the **United States (`\$13,065/person`)**, yet delivers faster surgery waitlists (`6.7w` vs `7.4w`), faster ER care (`75.7%` vs `75.1%`), lower readmissions (`12.4%` vs `13.1%`), and lower staff burnout (`65.3` vs `66.5`).
   - Meanwhile, countries like the **UK (`7.8w → 15.5w`)** got *worse* after COVID because nurse vacancies (`13.6%`) triggered severe staff burnout (`69.9` — highest of all 32 countries), even while regions inside the exact same country have a massive **58% waitlist gap** (`12.2w` vs `19.3w`).

2. **Blind Supply Ordering & Expired Medicines:**
   - Supply teams miss upcoming surgery slowdowns and burnout, so they keep ordering while sister hospitals stockpile. The **National Pharmacy Association** estimates England disposed of ~**3,400 tonnes** of partially used medicines in **2025**, costing the NHS **>£480 million** (Pharmacy Magazine, 10 Aug 2026). That is trapped cash and incineration load our swap + PO blocker are built to cut.

3. **Hidden Environmental Destruction:**
   - Every extra day a patient stays stuck in an acute hospital bed (`avg_length_of_stay_days` — like `16–17 days` in Japan/South Korea vs `4.9–5.2 days` in Netherlands/Norway), every repeat readmission, and every expired drug batch burns physical resources:
     - ⚡ **Electricity** (`~40 kWh` per bed-day for 24/7 HVAC, lighting, monitors, sterilization)
     - 💧 **Water** (`~400 Liters` per bed-day for laundry, sanitation, cleaning)
     - ☣️ **Clinical Waste & Bio-Incineration** (`~4.5 kg` per bed-day of single-use plastics, PPE, and expired drugs burned in hazardous incinerators)

---

## 4. Our Solution: 4 Simple Modules in One Closed Loop

1. **Module 1 — Pandemic Shock, Strain & Efficiency Map (H1 Core):**
   Shows all 32 countries and 212 regions (`2018–2024`). Reveals who recovered after COVID vs. who stalled, and scores spending-vs-outcome efficiency plus `international_recruit_pct`. Includes **5 data traps**, especially this one: workforce is surveyed **only in Q4**, so a normal join silently deletes **75% of the quarterly rows (4,452)**. The app fixes that without copying future years backward. The other traps: spend does not shorten waits, burnout hits the ER about two quarters later, one UK quarter hides an `11.9` vs `19.4` week gap, and several popular guesses (spend vs readmission, spend vs length of stay, cancer rates, winter and urban/rural patterns) are rejected by the data.
2. **Module 2 — Regional Capacity & Bed-Day Optimizer (H1 Action):**
   Lets directors simulate moving elective surgery backlogs from high-wait regions (`19.3w`) to lower-wait nearby regions (`12.2w`) and trimming bloated hospital length-of-stay—**unlocking beds without building energy-hungry new hospital wings**.
3. **Module 3 — Supply Expiry Predictor & Environmental Ledger (H2 + Eco):**
   Converts every patient bed-day and procedure into expected supply demand plus real-time **Electricity (kWh), Water (Liters), Clinical Waste (kg/tonnes), and Carbon ($\text{CO}_2\text{e}$)** metrics. Flags medicine batches about to sit unused and expire.
4. **Module 4 — Four live n8n workflows ("Autopilot Mode"):**
   These are real automations, not extra charts. n8n sends the alert to **WhatsApp, Slack, or Email**. If that webhook is down, the same result still appears in the app.
   - **Workflow 1 — Burnout watchdog:** Warns **2 quarters ahead** when vacancies (`r = +0.580`) will drive burnout and an ER crash.
   - **Workflow 2 — Paired load + supply swap:** One dispatch writes both the patient-shift plan and the expiring-stock transfer.
   - **Workflow 3 — Purchase-order blocker:** A test order of **500 surgical kits** is stopped when a sister hospital already has surplus.
   - **Workflow 4 — CFO & SDG 12 receipt:** One-click certificate of money, beds, electricity, water, and waste.

---

## 5. Why Buyers Care (Money, Losses & Time)

| Question | Exact Plain-English Answer |
|---|---|
| **How does this make me money?** | Unlocks stalled surgical capacity using beds and staff hospitals already pay for, capturing revenue that would otherwise be lost to backlogs or expensive private outsourcing. |
| **How does this cut my losses?** | Cuts blocked-bed waste at the King’s Fund / NHS **£562/bed-day** rate (**£2.7bn**/yr delayed discharges in 2025/26), and rescues medicines before write-off + incineration (**>£480m** / ~**3,400 t** NPA England 2025). |
| **How does this save me time?** | Replaces months of scattered spreadsheet reports, manual pharmacy shelf checks, and regional committee meetings with **10-second automated AI rebalancing plans and 1-click transfer receipts**. |

---

## 6. How This Wins Both the Judges & the 1,000-Point Public Vote

- **Shareable demo hook:** No login. Pick a country, tap **Run Autonomous Rescue**, and in under 2 seconds see weeks cut, beds freed, medicines rescued, and electricity/water saved, then a shareable Impact Card. Public voting is only on the official LMS (`10alytics.io/hackathon/vote`) — share that link separately when voting opens.
- **Judges the product must visibly answer:**
  - **Keyao An (OpenAI / ex-WhatsApp):** agents act only inside a role, and approval arrives on WhatsApp.
  - **Victor Asanmi (Experian IAM):** every block and transfer records who approved it, under which permission, and when.
  - **Gbolahan Olumade (Interswitch):** the command center warns two quarters before the ER crash.
  - **Andrei Uleia (climate investor):** bed-days convert to kWh, liters, waste, and reused kits. Users can edit those unit costs.
  - **Magdi Moussa:** expiring stock is trapped cash, with real model metrics, not a chatbot.
  - **Nouhaila Chelkhaoui:** `international_recruit_pct` (NZ `42.6%`, Switzerland `40.9%`, Norway `40.0%`, UK `30.3%`, Canada `25.3%`) and fairer waits between neighboring regions.
  - **Anindita Bhowmick (Anibotix):** a real optimizer and a live n8n run, not a prompt wrapper.
  - **10Alytics (Adeiza, Efemena, Lola) and the Kwame-style bar:** every action becomes £, beds, and tonnes, with dual L1 synthetic + L2 citation footers. UK live pressure uses NHS RTT **Sep 2026** (~7.4M pathways, median 12.2 weeks) beside the synthetic 2024 cliff — never one unlabeled blend. Catalog: `datasets/enrichment/DATA_SOURCES.md` (King’s Fund bed-day **£562**, delayed discharges **£2.7bn** in 2025/26).

---

## 7. Simple 3-Person Team Role Split

1. **Member 1 — Data Science & ML Lead:**
   Cleans/joins the 5 CSVs (`utf-8-sig`) with causal Q4 workforce fill (never an inner join), validates the 5 data traps, builds the predictive models, loads `datasets/enrichment/assumptions.json`, builds small L2 extracts (WHO density, OECD waits, UK RTT snapshot), and documents the Jupyter notebook with citations.
2. **Member 2 — Backend, n8n & Audit Lead:**
   Builds the FastAPI server (including `/api/enrichment/status` + soft-fail refresh), the four n8n workflows (WhatsApp/Slack/Email) with a local fallback, the signed approval callback, and the audit ledger. Puts the exported n8n JSON and run steps in `README.md`.
3. **Member 3 — Frontend, Pitch & Demo Lead:**
   Builds the no-login 15-second rescue, the regional simulator, the editable cost drawer, and the three-role switcher. Records the **≤10MB** split-screen video (faces, live app, n8n alert), designs the **≤12-slide PDF** (team name and every member’s full name on Slide 1), adds the team photo, and runs the voting push.
