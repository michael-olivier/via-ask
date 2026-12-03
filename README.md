# Ask: a secure agentic analysis workspace (concept)

A clickable concept prototype by Michael Laurence Olivier exploring how people work with an AI analyst on sensitive, shared data: the agent plans before it acts, the model never sees rows, permissions are visible everywhere, and every action is recorded for after-action review.

All names, datasets, and numbers are fictional. This is an independent design exercise and is not affiliated with any company.

## Try it

Open `index.html` in a browser. No build step or dependencies.

Suggested walkthrough:
1. **Workspace:** datasets with sensitivity labels and per-person access.
2. **Ask:** click *Plan it* to see the agent's plan, what the model sees and never sees, the excluded dataset, and the SQL.
3. **Approve and run:** because the plan reads Controlled data, a step-up approval asks you to confirm on your verified device (15-minute window). Then watch the agent's progress and land on the result.
4. **Result:** chart, summary, confidence, sources, and "How this was made." Click *Share* and switch between sharing options to see per-person access checks. Sharing query results also requires step-up approval.
5. **Chain of custody:** every step you just took, logged with record IDs. Filter or export to CSV.

## Sign in with VIA passwordless

The prototype opens on a sign-in screen that uses VIA's passwordless login (ZTF), following VIA's public [ZTF tutorial](https://github.com/viascience/ztf-tutorial/tree/master/tutorial-1-Passwordless): Keycloak with PKCE, against VIA's `ztf_demo` realm.

- **Live mode (localhost):** VIA's demo client (`localhost-app`) only accepts localhost redirects, so the real flow runs when the prototype is served from `http://localhost/`. From this folder, run `python3 -m http.server 80` and open http://localhost/. Port 80 matches the tutorial's setup. If it's taken, stop whatever is using it first.
- **Demo mode (everywhere else, including GitHub Pages):** the same screens, with the device approval simulated.

After the passwordless step, a second factor asks you to confirm in the VIA Wallet app by tapping a matching number. This step is simulated in both modes for now.

Either way, the sign-in is recorded in the chain of custody.

## Files

- `index.html`, `styles.css` (design tokens at the top), `app.js`, `data.js`
- `auth.js`: sign-in with VIA passwordless (live on localhost, simulated elsewhere)
- `docs/flows.md`: low-fidelity flows
- `docs/rationale.md`: design principles and what I'd validate next

## Credits

- Navigation icons: [Lucide](https://lucide.dev) (ISC License)
- Typeface: [Rubik](https://fonts.google.com/specimen/Rubik), self-hosted under the SIL Open Font License
- Avatar images: AI-generated faces from [UI Faces](https://uifaces.co)
