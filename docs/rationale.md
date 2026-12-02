# Ask: design rationale

## The problem

Analysts need answers from sensitive data, fast. Security teams need to know the AI never saw what it shouldn't, and that every answer can be traced. Most AI tools force a trade between those two needs. This concept explores an interface where both are true and visible.

## Principles

1. **Show the work.** The agent proposes a plan in plain language before anything runs, and the SQL is one click away. Results carry their question, plan, query, sources, and confidence. People can check the answer instead of taking it on faith.

2. **Least access, made legible.** Sensitivity labels and per-person access appear wherever data appears. When the agent can't use a dataset, the plan says so and explains why, with a path to request access. Hidden exclusions erode trust faster than visible ones.

3. **People approve agent actions.** The agent acts only after approval. Its status is always visible ("waiting for your approval," "running," "done"), and it's present in the workspace as a labeled participant, not an invisible process.

4. **Every action leaves a trail.** Questions, plans, approvals, queries, access requests, and shares are recorded with a verifiable record ID. The chain of custody view is filterable by person or agent and exportable for after-action review.

5. **Sharing respects the data, not just the document.** Sharing separates the chart and summary from the underlying rows, then checks each recipient's access and explains the outcome in plain language before anyone clicks Share.

6. **Step up for sensitive actions.** When the agent will read Controlled data, or someone shares underlying rows, a click isn't enough. The person gets a human-readable approval request on their verified, passwordless device, saying exactly what will happen. The request expires in 15 minutes, and the signed approval goes into the chain of custody. This follows the step-up pattern in VIA's public ZTF tutorials, applied to agent actions.

## Multi-user shared state

The workspace is shared: datasets, results, and activity are the same for everyone, while access is evaluated per person. Presence ("Dana is viewing") and the agent's status make it clear who and what is acting on shared work right now.

## Accessibility

Semantic HTML, keyboard support throughout, visible focus states, live regions announcing plan and run progress, a text description for the chart, color never used alone to carry meaning (labels pair color with text), and reduced-motion support.

## What I'd validate next

- With analysts: does the plan step slow them down, or does it save rework? Where should "auto-approve for low-risk queries" live?
- With security and compliance reviewers: is the chain of custody detailed enough for an after-action review? What do they export today?
- With engineering: which access checks can run before the plan is shown, and what's the latency budget?
- Confidence language: does "Medium" with a specific reason outperform a numeric score?
