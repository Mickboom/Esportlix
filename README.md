# ESPORTLIX
Live football scores (API-Football) with stream availability and playback (SportSRC V3). No npm dependencies; API keys stay on the server.

- **Deploying? Read [DEPLOY.md](DEPLOY.md)** (beginner-friendly GitHub + Render guide).
- **Problems? Read [TROUBLESHOOTING.md](TROUBLESHOOTING.md)** or open `/api-test.html` on your site.

Quick start: `cp .env.example .env` (add keys) → `npm install` → `npm start` → http://localhost:3000. `npm test` runs an offline self-test.

| Feature | Source |
|---|---|
| Scores, fixtures, results, timeline, lineups, substitutions, statistics | API-Football `get_events` |
| Head-to-head, leagues, standings | `get_H2H`, `get_leagues`, `get_standings` |
| Stream listing and play links | SportSRC `matches`, `detail` |

SportSRC's lineups/incidents/h2h/stats endpoints are Premium only and are not used. On the free plan, only 20 competitions return play links.
Only show streams you are authorized to show.
