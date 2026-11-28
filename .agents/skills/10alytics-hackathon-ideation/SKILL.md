---
name: 10alytics-hackathon-ideation
description: >-
  End-to-end ideation and validation framework for the 10Alytics Global Hackathon 2026.
  Use when the hackathon UN SDG theme, dataset, or judging panel is announced (or during prep)
  to generate original, non-cliché project ideas tailored to the specific judges, verified
  against existing solutions, and scoped for a 3-person pod to build in 48 hours.
---

# 10Alytics Global Hackathon — Idea Discovery & Originality Skill

This skill turns any newly announced **UN SDG case study + dataset + judging panel** into a **novel, judge-aligned, 48-hour-buildable winning concept**.

Reference [hackathon_2026_research.md](../../../hackathon_2026_research.md) for historical winners, past SDG themes (2022–2025), and recurring judge archetypes.

---

## Step 1: Ingest Kickoff Inputs

Before ideating, gather and lock down these 5 inputs (ask the user for any missing ones):
1. **Announced UN SDG & Case Study Brief:** Exact problem statement, geographic scope, and constraints.
2. **Provided Dataset(s):** File schemas, columns, time range, granularity, and missing-data quirks.
3. **2026 Judging Panel Names:** Who is judging the live finals (if announced).
4. **3-Person Pod Strengths:** Exact roles of the 3 teammates (e.g., Data/AI, Software Eng, Product/Design).
5. **Rules & Allowed Enrichment:** Whether external datasets, APIs, or LLMs are allowed.

---

## Step 2: Live Judge Profiling (Tailor to the Room)

If the 2026 judge names have been announced, run targeted `search_web` queries on each judge (LinkedIn, talks, podcasts, articles, company role) and build a **Judge-Hook Table**. If not yet announced, default to the 5 recurring 10Alytics judge archetypes:

| Judge Persona | What Makes Them Lean In | What Makes Them Dock Points |
| :--- | :--- | :--- |
| **1. Enterprise Data / AI Exec** *(e.g., Standard Bank, Stanbic IBTC, Interswitch, EY)* | Executive headline in 60s, clean KPI definitions, scalable architecture, clear ROI/feasibility | Buzzword AI with no business/policy outcome; messy data logic |
| **2. Civic / Policy / Impact Leader** *(e.g., BudgIT, NHS, NGOs)* | Ground-level realism, fiscal/operational constraints, equity & ethical AI guardrails | Ivory-tower recommendations that ignore local infrastructure or bias |
| **3. Data Governance / MLOps Lead** *(e.g., Accenture, Allianz)* | Documented cleaning, honest handling of missing data, reproducible methodology, clear assumptions | Overclaiming model accuracy; hiding data limitations |
| **4. Product / UX / Startup Builder** *(e.g., Mainstack, Bluesky)* | Crisp, intuitive interactive workflow; real user journey; low-friction demo | Cluttered 15-chart BI walls with no clear user action |
| **5. 10Alytics Rubric & Timekeeper** *(Adeiza Suleman & Efemena Ikpro standards)* | "So what?" storytelling, tight time management (finish 15–30s early), sharp STAR-style Q&A | Rambling intros; running out of time before recommendations |

---

## Step 3: Anti-Cliché & Originality Protocol ("Don't Build What's Already Built")

Every hackathon gets flooded with the same generic submissions. **Immediately reject** these clichés unless paired with a sharp, novel mechanism:
- ❌ *"Static Power BI / Tableau dashboard summarizing the CSV"*
- ❌ *"Generic AI chatbot wrapper on top of SDG PDFs"*
- ❌ *"Basic linear regression forecast with no decision workflow"*

### Mandatory Prior-Art Check
For every shortlisted idea (Step 4), run `search_web` across **GitHub, Devpost, Medium, Tableau Public, and past 10Alytics submissions** using:
- `"<SDG / theme>" hackathon project OR dashboard OR app`
- `"<core idea mechanism>" "<region>" github OR devpost`

Classify each candidate's novelty:
- **Red (Clone):** Already exists as a common hackathon template → **Kill or pivot.**
- **Yellow (Incremental):** Exists elsewhere, but not adapted to this dataset/region/workflow → **Upgrade using a Differentiation Lever below.**
- **Green (Distinctive):** Unique angle, counter-intuitive insight, or novel decision mechanism → **Advance.**

### 5 Proven Differentiation Levers
1. **Decision Simulator > Passive Dashboard:** Let a policymaker/user drag sliders (budget, intervention, region) and see *modeled trade-offs and impact* in real time.
2. **Counter-Intuitive Signal / Hidden Metric:** Engineer a composite index from the dataset that reveals an overlooked bottleneck (e.g., *efficiency per dollar spent* or *vulnerability-adjusted gap* rather than raw totals).
3. **Hyper-Specific Persona:** Build for a concrete operator (e.g., *a state ministry budget officer*, *a district health logistics planner*, *an SME credit officer*) instead of vague "stakeholders."
4. **Last-Mile Operational Realism:** Account for real-world constraints (low-bandwidth/offline access, SMS/WhatsApp alerts, budget caps, data gaps) in the product design.
5. **Explainable & Auditable AI:** Show *why* the model recommends an intervention, flag confidence intervals/data bias, and expose the underlying methodology clearly.

---

## Step 4: Divergent Ideation (Generate 5 Angles)

Using the announced SDG + dataset columns, generate **5 distinct concepts**—one from each lens:
1. **The Policy/Budget Optimizer** (maximizing SDG impact per constrained dollar)
2. **The Early-Warning & Triage Engine** (predicting hotspots before crisis hits)
3. **The Hidden-Inequality / Root-Cause Uncoverer** (surfacing a surprising correlation in the data)
4. **The Frontline / Citizen-Facing Tool** (practical everyday product for affected communities)
5. **The Cross-SDG Multiplier** (showing how solving a bottleneck here unlocks 2+ SDGs at once)

---

## Step 5: Weighted 100-Point Scoring Matrix

Score the surviving (non-clone) ideas against 10Alytics' exact winning formula:

| Criterion | Weight | Scoring Question |
| :--- | :---: | :--- |
| **Originality & Anti-Cliché** | 25% | Did it pass the prior-art check? Would judges remember it 2 hours later? |
| **Judge & Rubric Alignment** | 25% | Does it hit Understandability, Innovativeness, Impactfulness, Applicability + specific judge passions? |
| **Dataset Leverage & Rigor** | 20% | Does it extract deep, non-obvious value directly from the provided dataset? |
| **48-Hour Pod Feasibility** | 15% | Can 3 people ship a working, live-deployed prototype by Nov 30? |
| **Community Voting Hook** | 15% | Can a public voter grasp why it's awesome in 30 seconds to award it 1,000-point votes? |

---

## Step 6: Output the Winning Concept Blueprint

For the #1 (and backup #2) scored idea, deliver a concrete execution blueprint:
1. **One-Line Hook** (for both judges and the public voting page)
2. **The Non-Obvious Insight / Core Mechanism** (why it isn't a clone)
3. **Prior-Art Check Summary** (what already exists + how ours is clearly different)
4. **Judge-by-Judge Appeal Map** (which feature wins over each judge on the panel)
5. **MVP Architecture & Tech Stack** (scoped strictly for 48 hours)
6. **3-Person Pod Split** (exact deliverables for Teammate 1: Data/AI, Teammate 2: Engineering, Teammate 3: Product/Design/Pitch)
7. **Top 5 Tough Q&A Questions & Prepared Answers** (data limitations, scalability, ethics, cost)
