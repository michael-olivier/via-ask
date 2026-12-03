# Ask: low-fidelity flows

Concept for a secure, agentic data analysis workspace. Fictional data throughout.

## Core flow: ask, plan, approve, result, share

```
[Workspace] ──► [Ask] ──► [Plan] ──► (approve?) ──► [Running] ──► [Result] ──► [Share] ──► [Chain of custody]
                  ▲          │            │ no                                     │
                  └── edit ◄─┘            └──► edit question                        └──► every step above is logged
```

## 1. Workspace

```
┌───────────────────────────────────────────────────────────────┐
│ Northfield Facility workspace                 [✦ Ask]          │
│ ⓘ Your data stays here. The model reads structure, not rows.  │
├───────────────────────────────────────────────────────────────┤
│ Dataset              Sensitivity   Owner        Your access    │
│ Building meters      ● Controlled  Facilities   ✓              │
│ Utility invoices     ● Internal    Finance      ✓              │
│ Local weather        ● Public      External     ✓              │
│ Badge access logs    ● Restricted  Security     — [Request]    │
├───────────────────────────────────────────────────────────────┤
│ Who's here: AC  DR  SP  ✦ Analyst agent (acts with approval)   │
└───────────────────────────────────────────────────────────────┘
```

Shared state: everyone sees the same datasets. Access is shown per person.

## 2. Ask and plan

```
┌ Your question ────────────────────────────────── [Plan it] ┐
└────────────────────────────────────────────────────────────┘
┌ Proposed plan            ✦ waiting for your approval ──────┐
│ Steps 1 to 4             │ Data it will use                │
│                          │  Building meters  ● Controlled ✓│
│ What the model sees      │  Local weather    ● Public     ✓│
│  Sees: question, schema  │  Badge logs       ● Restricted ✗│
│  Never: rows, people     │  ! Not used. [Request access]   │
│ ▸ Show the SQL                                             │
│                              [Edit question] [Approve]     │
└────────────────────────────────────────────────────────────┘
```

Nothing runs until a person approves. Excluded data is shown, not hidden.

### Step-up approval (Controlled data or sharing rows)

```
┌ Confirm it's you ──────────────────────────────────────────┐
│ APPROVAL REQUEST                                           │
│ Let the Analyst agent run this plan                        │
│  • Read Building energy meters (Controlled), Local weather │
│  • Run 1 query here. The model never sees the rows.        │
│ 📱 Michael's phone · verified, passwordless                 │
│ ◌ Waiting for approval · expires in 14:59                  │
│                          [Cancel]  [Approve on device]      │
└────────────────────────────────────────────────────────────┘
→ logged: "Approved with step-up verification · signature 0x…"
```

## 3. Result

```
┌ Chart: actual vs weather-adjusted baseline ┐ ┌ Summary          ┐
│ Warehouse 2      ████████████  +38%        │ │ • key findings   │
│ Maintenance Shop █████████     +24%        │ ├ Confidence: Med  ┤
│ ...                                        │ │ 2 meters offline │
└────────────────────────────────────────────┘ │ Sources: chips   │
▸ How this was made (question, plan, SQL)      └──────────────────┘
✦ Suggestion: occupancy data could explain the rest [Request access]
                                       DR is viewing   [Share]
```

## 4. Share

```
What to share   (•) Chart and summary   ( ) + query results
Share with      [x] Dana Ruiz   ✓ has access to every source
                [x] Sam Patel   ! no access to meters, sees chart only
Access expires  [In 30 days ▾]                       [Share]
```

Permissions are evaluated per person, at the moment of sharing, in plain language.

## 5. Chain of custody

```
Filter: [All] [People] [Agent] [Sharing] [System]      [Export CSV]
↗ Shared with Sam Patel     chart only, ends in 30 days   rec-057e53 ✓
✦ Ran the approved query    2 datasets, 6 rows            rec-81a257 ✓
👤 Approved the plan        4 steps, 2 datasets           rec-ab9fd3 ✓
✦ Proposed a plan           waiting for approval          rec-14c53b ✓
👤 Asked a question                                       rec-b26ab0 ✓
```

Every person and agent action leaves a verifiable record, ready for after-action review.
