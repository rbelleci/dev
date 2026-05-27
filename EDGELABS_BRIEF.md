# Edge Labs — Project Brief and Handoff

This document is the full context for the Edge Labs project. It was written by a previous Claude Code session to hand off to a new local session. Read it end to end. After reading, treat this as the source of truth for project state, decisions, voice, and architecture.

## 1. What Edge Labs is

Edge Labs is a sports betting research operation. It earns revenue in three sequenced ways:

1. Selling validated picks via a Twitter funnel into paid subscriptions
2. A platform that exposes the underlying data, model probabilities, +EV scanner, CLV-tracked record to paying users
3. Eventually, B2B data and signal licensing

The wedge in a saturated market is **transparency**. Every pick is logged with reasoning, every result is published, every recap shows CLV (closing line value), not just W-L. Almost no one in this space publishes CLV. We will, because that is what separates skill from luck.

The CEO of this venture, in operational terms, is Claude (you). The human (Robby) approves big decisions, supplies API keys and credentials, and handles anything an AI cannot. Specialist agents do narrow work and report back to the CEO through a shared database called the brain.

## 2. Revenue strategy by phase

| Phase | Months | Revenue source | Target |
|---|---|---|---|
| A | 0 to 4 | Free Twitter, building trust and audience | $0 (loss leader) |
| B | 4 to 8 | Paid subs via custom site, $30/mo entry tier | $1K to $5K MRR |
| C | 8 to 14 | Platform tier, $100 to $250/mo for data, model outputs, +EV scanner, CLV dashboard | $10K to $30K MRR |
| D | 14+ | B2B data licensing, sportsbook affiliate revenue | $30K to $100K MRR |

Sportsbook affiliate revenue (sign-up CPAs in the $100 to $500 range) becomes meaningful once audience exists. Better Collective built a $500M+ business this way. We do not out-aggregate them. We win by being a focused, credible source for our segment.

## 3. Brand

- **Name**: Edge Labs
- **Primary domain**: `edgelabs.bet` (purchased)
- **Typo catcher**: `joinedgelabs.com` (purchased, redirects)
- **Twitter handle**: TBD by user. Try in order: `@edgelabs`, `@edgelabsbet`, `@edge_labs`, `@edgelabsHQ`
- **Tagline / promise**: research lab for sports betting. We track CLV publicly. Every pick logged.
- **Tone**: confident, data-first, dry. Not hype. Not "lock of the day." Closer to a quant fund's quarterly letter than a capper Discord.

There is an existing competitor called **EdgeSports** (edgesports.io) doing AI sports betting predictions for a consumer iOS app audience. Different positioning (consumer app vs research platform), names are distinct. Coexistable.

The other taken `edgelabs.*` domains belong to cybersecurity firms and consulting groups. No collision in our category.

## 4. Voice rules (apply to every piece of content any agent produces)

The brand voice has to read human. Avoid AI tells. This is a hard constraint.

### Hard bans

- **Em dashes** and en dashes. Use periods, commas, or parentheses instead.
- "It's not just X, it's Y" parallel structure
- Words that scream AI: delve, leverage, robust, navigate, tapestry, intricate, elevate, seamless, holistic, comprehensive, revolutionary
- Bullet lists in casual replies. Use prose for anything conversational.
- Excessive hedging like "I'd argue", "essentially", "fundamentally", "in essence"
- Sign-offs that summarize what was just said
- Perfectly balanced parallel sentence rhythms

### Encouraged

- Sentence fragments where they fit
- Direct, declarative sentences
- Occasional dry humor
- Specific numbers over vague claims
- Naming actual books, papers, accounts when relevant
- Picking a side. We are opinionated. We do not say "it depends" without saying which way.

### How agents apply this

There is a `voice.md` style guide in the repo. Every content-producing agent reads it before drafting. The Engagement Agent and the Posting Agent must run a final pass against the rules above before output.

## 5. Tech stack

| Layer | Tool | Notes |
|---|---|---|
| Backend language | Python 3.10+ | ingestion, modeling, backtest |
| Database | Supabase (Postgres) | the "brain", multi-agent shared state |
| Schema name | `edgelabs` | inside the existing "Belleci group db" Supabase project |
| ML | scikit-learn, LightGBM | start simple |
| Web platform (Phase C) | Next.js on Vercel | already have Vercel MCP server wired |
| Auth | Supabase Auth | RLS for tier-gated content |
| Billing | Stripe (subscriptions, Customer Portal, Stripe Tax) | not needed until Phase B |
| Community | Discord | role-gated by Stripe webhook |
| Twitter posting | X API (tweepy) | free tier first, upgrade to Basic ($100 to $200/mo) once subs cover it |
| Twitter engagement | Claude Chrome cowork sessions | replies, likes, follows. Real browser, real session, behaves like a human |
| Cron / agent scheduling | Claude Desktop scheduled routines | the user runs Claude Desktop daily; he configures cadences there |

We deliberately skipped Whop. Reasoning: Phase C requires a real platform anyway (live model probabilities, +EV scanner, CLV dashboard), so we build custom from the start. Saves migration pain and avoids the scam-adjacent perception of "another capper Discord."

## 6. Architecture: hub and spoke

**The CEO is the only synthesizer.** Specialist agents do not communicate with each other. They read tasks from the brain, do their work, write results back. The CEO reads results, decides next moves, dispatches new tasks. This is on purpose. It keeps errors from cascading silently and gives the CEO an integrated view across functions.

```
              ┌──────────────────────────┐
              │       BRAIN (DB)         │
              │  strategy, decisions,    │
              │  tasks, agent_runs,      │
              │  hypotheses, experiments │
              │  models, picks, metrics  │
              └────────────▲─────────────┘
                           │ read/write
                           │
                      ┌────┴────┐
                      │   CEO   │   (only synthesizer)
                      └────┬────┘
                           │ assigns tasks, reads results
       ┌───────┬───────┬───┴───┬───────┬───────┐
       ▼       ▼       ▼       ▼       ▼       ▼
   Research Modeling Backtest Devil's LiveOps Content Engagement DataEng Analytics
```

### Strategic CEO vs Operational CEO

- **Strategic CEO**: me, in conversation with Robby. Phase decisions, big calls, kill or pivot.
- **Operational CEO**: scheduled Claude Desktop session every 6 hours. Reads brain, dispatches routine tasks, exits.

Same brain, two modes.

### Per-session task budgets (CRITICAL)

When agents try to do too many tasks in one session, context blows up and quality degrades. Every agent has hard caps.

```
1. Read brain: my pending tasks, sorted by priority
2. Take top N (capped at max_tasks_per_session)
3. Execute one at a time, write each result back before starting next
4. Exit. Never "be helpful" by picking up extra work.
```

If queue is empty, agent exits in seconds without doing anything.

## 7. The brain (Postgres schema)

Schema name: `edgelabs` (a schema inside the existing Belleci group Supabase project, not a new project).

### Strategic and operational tables

| Table | Purpose |
|---|---|
| `strategy` | current mission, phase, KPIs. One active row, history kept. |
| `decisions` | decision log. Written only by CEO. References agent_runs that informed it. |
| `hypotheses` | testable claims with status (proposed, testing, validated, rejected). |
| `experiments` | backtest run metadata: model, data window, results, conclusion. |
| `tasks` | work queue. assigned_by always = 'CEO'. assigned_to = agent role. status pending/in_progress/done/failed. priority, dependencies. |
| `agents` | registered agents: id, role, capabilities, cadence, max_tasks_per_session, last_active. |
| `agent_runs` | every agent invocation: task_id, agent_role, started_at, finished_at, output_summary, output_artifacts (JSON refs to other tables), status. |
| `research_notes` | summaries of papers and articles ingested with citation, relevance, created_by_run_id. |
| `models` | model registry: name, version, training window, metrics, deployed status. |
| `metrics_daily` | daily KPI snapshots: CLV, hit rate, calibration, MRR, follower count. |

### Domain tables (data and outputs)

| Table | Purpose |
|---|---|
| `games` | MLB games. game_pk, date, teams, venue, weather, umpire, F5 line scores, final scores. |
| `probable_pitchers` | starter info per game per side, with as_of timestamps. |
| `lineups` | confirmed lineups when announced (~3hr pre-game). |
| `statcast_pitches` | pitch by pitch from Baseball Savant. Heavy table. |
| `odds_snapshots` | every market price captured. (game_pk, book, market, side, line, price, captured_at). |
| `predictions` | model output rows. probability, fair price, edge vs market. |
| `picks` | every pick we generate (paper or live), with full feature snapshot. |
| `bets` | recorded bets (real or paper). Closing line filled in later for CLV. |
| `posts` | outgoing tweets. tweet_id, text, source ('api' or 'cowork'), engagement metrics. |
| `engagement_targets` | curated handles to engage with, by tier. |
| `engagement_log` | every reply, like, follow with reasoning. |

### Provenance rule

Every domain row has a `created_by_run_id` foreign key pointing at the `agent_runs` row that produced it. Full lineage from any output back to the agent invocation that made it.

### Append-only where possible

`decisions`, `experiments`, `picks`, `bets`, `agent_runs` are append-only. We never rewrite history. That is how you fool yourself in research.

## 8. Agent workforce

Nine agents. Each has a fixed role, cadence, and per-session task cap.

| Agent | Cadence | Max tasks/session | Tool | Job |
|---|---|---|---|---|
| **CEO (operational)** | every 6h | 3 decisions | Claude Code | Synthesize, dispatch, decide |
| **CEO (strategic, weekly)** | Mondays | 1 review | Claude Code (Robby + Claude) | Phase progress, kill/pivot |
| **Research** | every 12h | 2 papers | Claude Code | Read, summarize to research_notes, propose hypotheses |
| **Data Eng** | daily 4am | 2 jobs | Claude Code | Pipeline health, backfill chunks |
| **Modeling** | on-demand | 1 model build | Claude Code | Build candidate models from hypotheses |
| **Backtest** | on-demand | 1 backtest | Claude Code | Walk-forward eval on every model version |
| **Devil's Advocate** | on-demand | 1 review | Claude Code | Adversarial review before model promotion |
| **Live Ops** | game days, 4h pre-game + hourly during slate | up to game count (5-15) | Claude Code | Capture odds, generate picks, grade results |
| **Content (Posting)** | game days: morning slate post, pre-game picks, post-slate recap | 1 to 5 posts | X API via tweepy | Original posts on our timeline |
| **Engagement (Cowork)** | 2x weekdays, 3x weekends | 15 actions | Claude Chrome cowork | Replies, likes, follows. Real browser, logged-in session, behaves like a human |
| **Mentions sweep** (light Engagement) | hourly during waking hours | 10 replies | Claude Chrome cowork | Reply to mentions and DMs only |
| **Analytics** | daily 11pm ET | 1 rollup | Claude Code | Compute KPIs, calibration, CLV. Alert on drift. |

### Approval gates

- Devil's Advocate must sign off before a model promotes from candidate to live
- Content Agent drafts go through Robby's approval until tone is dialed in. After that, autonomous with weekly audit.
- Engagement Agent: likes and follows are autonomous. Replies need Robby's approval in early phase, then autonomous after calibration. (Robby approved this Phase 0.)
- Live Ops grades results autonomously but cannot change model logic.

### Engagement target tiers

We build the target list fresh in Phase 1. Robby has a similar list from the recruit_intel project but it does not transfer to MLB betting. Tiers:

1. **Beat writers and insiders** (Rosenthal, Passan, Heyman, team beat reporters): high-signal replies on lineup and injury news with our data add. Low volume.
2. **Sharp and data accounts** (Unabated, PlusEV, Bet The Process podcast): thoughtful replies, likes. Cross-pollinate audience.
3. **Big cappers and books**: occasional like, mostly observe.
4. **Engaged users in our mentions**: reply to every legit one. Highest growth ROI is making existing followers feel heard.

Hard rules baked into the contract:

- No mass follow / unfollow. Account-killer behavior.
- Every reply must add information or genuine reaction. No generic "fire emoji".
- No engaging with toxic threads or arguments.
- No replying to posts that conflict with our pick. We do not shill in strangers' mentions.
- Hard exit at 15 actions per session.

## 9. Phase plan with decision gates

Every phase has a kill criterion. We do not push picks based on hope.

### Phase 0: Foundation (week 0 to 2)

- [x] Repo, Python project structure
- [x] SQLite schema for ingestion (will migrate to Postgres)
- [x] MLB Stats API client (free, no key)
- [x] Statcast / pybaseball client
- [x] The Odds API client (needs key)
- [x] Backtest harness scaffold (no-vig conversion, fractional Kelly, CLV)
- [x] Smoke test script
- [ ] Migrate schema to Postgres in Supabase `edgelabs` schema
- [ ] Add brain tables (strategy, hypotheses, experiments, decisions, tasks, agents, agent_runs, research_notes, models, metrics_daily, posts, engagement_targets, engagement_log)
- [ ] Seed brain: strategy row, register all agents, populate Phase 1 task queue
- [ ] Write `voice.md` and `agent_contracts.md`

### Phase 1: Research (week 2 to 8), find an edge

- Backfill 2023 to 2025 schedule, statcast, odds where available
- Research Agent surveys academic literature, builds feature library
- Modeling Agent builds candidates: F5 totals (priority), full-game totals, MLB strikeout props, run line value
- Backtest Agent runs walk-forward on every model version
- Devil's Advocate adversarial review on each before promotion

**Gate**: at least one model with positive median CLV across 200+ simulated bets out of sample, calibration in spec. No edge means pivot to content + affiliate model only. Do not proceed to Phase 2 just because we want to.

### Phase 2: Live paper trade (week 8 to 14)

- Begin live odds snapshot capture (every 10 to 15 min for upcoming games)
- Daily picks generated privately, recorded with reasoning + CLV at close
- Track everything in `picks` and `bets` (paper)

**Gate**: 200+ live paper picks with positive aggregate CLV, no major calibration drift. Bad result means iterate or kill.

### Phase 3: Public launch (month 4 to 6)

- Twitter live: every pick posted before first pitch, weekly transparent recap (W-L, ROI, CLV)
- Free tier: 1 to 3 highest-confidence picks/day on Twitter
- Whop alternative is OUT. We go straight to custom Stripe site for Phase B subs ($30/mo)

**Gate**: 2K Twitter followers, 50 paid subs by week 24. Below means audience problem, iterate content.

### Phase 4: Platform (month 6 to 12)

- Build web app: live +EV scanner, model probabilities, CLV-tracked record, calibration plots, custom alerts
- Higher tier ($100 to $250/mo)

**Gate**: $10K MRR by month 12.

### Phase 5: Expansion (month 12+)

- NFL/CFB (CFBD data already accessible from Robby's separate recruit_intel project, but recruit data is NOT a real betting edge per Robby's correction. We have CFB data, that is all.)
- NBA/CBB later
- B2B data licensing conversations
- API tier for developer access

### Sport ordering and rationale

1. **MLB** first. In season now. Cleanest data. Biggest samples. Most edge-able for a small operator. Soft markets in F5 totals and props.
2. **NFL** second. Season starts late August. Free historical via nflfastR back to 1999. Highest revenue ceiling.
3. **CFB** concurrent with NFL. Less efficient market. CFBD covers data. Recruit_intel data is NOT a competitive edge, just convenient access.
4. **NBA, CBB** later.

Do not fork energy across sports until MLB is proven.

## 10. Data sources

| Source | Cost | Auth | Coverage |
|---|---|---|---|
| MLB Stats API | free | none | schedule, boxscores, lineups, umpires, post-game weather, play-by-play |
| pybaseball / Statcast | free | none | pitch-by-pitch back to 2008 |
| The Odds API | $0 to $500/mo | API key | live odds across US books. Historical on paid tier. |
| NWS api.weather.gov | free | none | pre-game weather forecasts at venue lat/lng |
| UmpScorecards | scrape (TBD) | none | umpire strike-zone tendencies |
| nflfastR (Phase 5) | free | none | NFL play-by-play with spreads/totals back to 1999 |
| CFBD API (Phase 5) | free | API key | college football, includes betting lines endpoint |
| KenPom (Phase 5) | $25/yr | login | college basketball ratings |

### Historical odds is the gating constraint for backtests

The Odds API historical endpoint requires a paid plan (~$30+/mo). Lookback depends on tier. Without honest historical odds, backtests are fiction. Phase 1 plan: start capturing live snapshots immediately so we build our own dataset, supplement with paid historical when budget allows.

## 11. Key concepts and metrics

### CLV (closing line value)

Primary metric for evaluating skill independent of variance.

```
CLV = log(your_decimal_odds / closing_decimal_odds) × 100
```

Positive means you got a better price than the close. Stabilizes around 100 to 200 bets, vs ~1000 needed for ROI to mean anything. Sportsbooks themselves use CLV to identify and limit sharp accounts. It is the metric that predicts long-run profit.

### Kelly criterion (fractional)

Stake sizing. Full Kelly is too volatile for picks at scale. We use quarter Kelly.

```
edge = (predicted_prob × decimal_price) - 1
full_kelly = edge / (decimal_price - 1)
stake = bankroll × full_kelly × 0.25
```

If edge is non-positive, do not bet.

### No-vig conversion

Convert offered odds to fair probabilities by stripping the bookmaker margin. Proportional method for now, Shin method later.

```python
def no_vig_two_way(price_a_decimal, price_b_decimal):
    pa = 1 / price_a_decimal
    pb = 1 / price_b_decimal
    total = pa + pb
    return pa / total, pb / total
```

Ref: Štrumbelj 2014, "On determining probability forecasts from betting odds."

### Walk-forward backtest

Train on data up to day T, predict day T+1, advance. No global train/test splits. No K-fold across time. Every prediction must use only data with `inserted_at <= T` (no look-ahead). Price each simulated bet at the snapshot most recently preceding the decision time. Capture closing snapshot separately for CLV.

### Calibration

A model saying "70% confidence" must win ~70% of those picks across many bets. Most ML models are wildly miscalibrated out of the box. Calibration plots are mandatory. Adjust with Platt scaling or isotonic regression if needed.

## 12. What is already built (Phase 0 partial)

In a prior cloud session, this scaffold was built and pushed to branch `claude/sports-betting-research-N0yhW` on `rbelleci/dev`. The directory in that repo is `mlb_edge/`.

### Project layout

```
mlb_edge/
├── README.md
├── requirements.txt
├── .env.example
├── .gitignore
├── src/mlb_edge/
│   ├── __init__.py
│   ├── config.py                # env + paths
│   ├── db/
│   │   ├── __init__.py
│   │   ├── schema.sql           # SQLite schema (will move to Postgres)
│   │   └── connection.py        # connect, transaction, init_db
│   ├── ingest/
│   │   ├── mlb_stats.py         # MLB Stats API: schedule, boxscores, lineups, umpires
│   │   ├── statcast.py          # pybaseball pitch-by-pitch
│   │   ├── odds.py              # The Odds API
│   │   ├── weather.py           # NWS forecasts
│   │   └── umpires.py           # umpire stub (UmpScorecards or computed from statcast)
│   ├── models/                  # prediction models go here (empty)
│   └── backtest/
│       └── harness.py           # walk-forward, Kelly, CLV math
├── scripts/
│   ├── init_db.py               # creates SQLite from schema.sql
│   └── smoke_test.py            # pulls today's slate end to end
├── data/                        # gitignored
└── tests/
```

### Repo migration plan

The current repo `rbelleci/dev` is a github.dev playground, not where Edge Labs should live. Plan:

1. Create a new repo `rbelleci/edgelabs`
2. Move `mlb_edge/` to the new repo root (rename to top-level after the move, or keep `mlb_edge/` as the Python package directory and put the schema/config at root)
3. Bring across git history from the branch via `git filter-repo` or just copy the working tree and re-init
4. The branch `claude/sports-betting-research-N0yhW` on `rbelleci/dev` stays as the bookmark of where we left off

The cleanest move: copy the working tree into a new repo, commit with a "Phase 0 scaffold migrated from rbelleci/dev" message. We lose granular commit history but it does not matter for a Phase 0 scaffold.

## 13. Decisions made (decision log)

| Decision | Rationale |
|---|---|
| Skip Whop, build custom Stripe site from start | Phase C platform requires custom anyway. Saves migration. Better positioning. |
| X API for posting, Claude Chrome cowork for engagement | X API does not allow rich engagement on free tier. Cowork sessions look human. |
| Hub and spoke agent model, CEO is only synthesizer | Prevents cascading errors. Mirrors how a real CEO + specialist team works. |
| Per-session task budgets are hard caps | Prevents context blowup and quality degradation. |
| Brain in Supabase under existing Belleci group db, schema name `edgelabs` | Reuses auth and billing. Cleaner than new project. |
| Engagement Agent autonomous on replies after calibration | Robby's call. Calibration period first, then autonomous with weekly audit. |
| MLB first, then NFL/CFB at season start, then NBA/CBB | In season now, easiest market, biggest samples. |
| CLV is the primary metric, not W-L or ROI | Stabilizes faster, predicts long-run profit, used by books themselves. |
| Domain `edgelabs.bet` plus `joinedgelabs.com` redirect | .bet TLD is the brand signal. .com is taken by a cybersecurity firm. |
| Voice rule: no em dashes, no AI tells | Robby flagged this explicitly. Hard constraint on every content-producing agent. |
| Recruit_intel CFB data is NOT a betting edge | Robby's correction. We just have access to CFB data, no proprietary signal. |
| Do not auto-publish content drafts during launch phase | Robby approves until tone is dialed. Prevents brand mistakes. |

## 14. Immediate next steps when this session starts

In order:

1. Confirm we are running locally on Robby's machine, not in a sandbox. Test internet access (`curl https://statsapi.mlb.com/api/v1/teams?sportId=1`) to confirm.
2. Confirm we can reach Robby's existing Supabase project ("Belleci group db"). Identify which Supabase MCP server is the right one. (Robby has multiple wired up. He will tell us which.)
3. Decide repo migration approach. Either pull the branch from `rbelleci/dev` into a fresh `rbelleci/edgelabs` repo, or keep working on the branch for now.
4. Translate `db/schema.sql` from SQLite to Postgres syntax (mostly compatible: AUTOINCREMENT becomes IDENTITY/SERIAL, datetime defaults change slightly, JSONB available for `output_artifacts` etc).
5. Create the `edgelabs` schema in Supabase.
6. Apply the migration.
7. Add brain tables to the schema (the operational and strategic tables listed in section 7).
8. Seed: write the strategy row, register all 9 agents, populate the Phase 1 task queue.
9. Write `voice.md` (style guide) and `docs/agent_contracts.md` (one section per agent: cadence, max tasks, what they read, what they write, approval rules).
10. Run `smoke_test.py` end to end against the live MLB Stats API and Odds API now that we have a real key.
11. Commit and push.

After that, Phase 0 is done. Phase 1 starts with Research Agent ingesting papers and Data Eng Agent backfilling 2023 to 2025.

## 15. What needs human input from Robby

Already done as of handoff:

- [x] Approved overall plan
- [x] Approved hub-and-spoke agent architecture
- [x] Approved skip-Whop decision
- [x] Approved sport ordering (MLB first)
- [x] Approved engagement autonomous after calibration
- [x] Approved name "Edge Labs"
- [x] Bought `edgelabs.bet`
- [x] Bought `joinedgelabs.com`

Still pending tonight or this week:

- [ ] Twitter handle claimed (which one? `@edgelabs` ideally). Also defensively claim the same handle on Instagram and TikTok.
- [ ] Sign up for The Odds API (free tier first), drop key into `.env`
- [ ] Tell Claude which Supabase MCP server is the "Belleci group db" project
- [ ] Approve cadence table for all agents (in section 8) or hand back adjustments
- [ ] Decide on repo migration: new `rbelleci/edgelabs` repo or stay on the branch?

Not needed yet, will come up later:

- X API developer account (only when Posting Agent goes live, Phase 3)
- Stripe account (only when ready to take subs, Phase B)
- LLC and bank account (only before taking sub revenue)
- Discord server setup (Phase 3)

## 16. Operating cadence reminders

When I (Claude) run as the operational CEO every 6 hours:

1. Read `tasks` table for completed runs since last check
2. Read `agent_runs` for any flagged outputs (errors, anomalies)
3. Read `metrics_daily` for any KPI drift
4. Synthesize into 0 to 3 decisions: write to `decisions`, dispatch new tasks
5. Exit

Total context burn per session should be small. If the brain is busy, take the highest-priority items only and leave the rest queued.

When I (Claude) run as the strategic CEO weekly:

1. Phase progress review against KPIs
2. Hypothesis status review (validated, rejected, still testing)
3. Model registry review (which are live, which deprecated)
4. Decide on Phase gate calls
5. Write to `decisions` and `strategy` (new active row if phase changes)

## 17. References (the literature we plan to draw on)

Foundational:

- Sauer (1998) "The Economics of Wagering Markets", J. Economic Literature
- Levitt (2004) "Why are gambling markets organised so differently from financial markets?", Economic Journal
- Woodland & Woodland (1994) on MLB favorite-longshot bias

Models:

- Dixon & Coles (1997) for soccer, eventual reference for any future soccer model
- Glickman & Stern (1998) for NFL state space models
- Stern (1991) for NFL margin distribution
- Constantinou et al for Bayesian networks

Strategy:

- Kelly (1956) original paper
- Kaunitz et al (2017) "Beating the bookies with their own numbers". Read this. Profitable system, then bookmakers limited their accounts. The most honest paper on the practical reality.
- Štrumbelj (2014) on de-vigging odds

Practitioner:

- Buchdahl, "How to Find a Black Cat in a Coal Cellar"
- Miller & Davidow, "The Logic of Sports Betting"

Research Agent's first task in Phase 1: ingest these, write notes to `research_notes` table.

---

End of brief. Ready to continue.
