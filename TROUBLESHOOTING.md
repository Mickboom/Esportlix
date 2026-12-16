# ESPORTLIX troubleshooting
Always start with `/api-test.html` on your site. It tells you which service is failing.

## CORS errors ("blocked by CORS policy")
ESPORTLIX is one service: the page and the API share the same address, so CORS should never appear.
- You see it only if you host the page somewhere else (e.g. GitHub Pages) and call Render from there. **Fix:** open the app from the Render address, not a separate host.
- Never call API-Football or SportSRC directly from the browser; this would also expose your keys.

## API errors
| Message | Meaning | Fix |
|---|---|---|
| `HTTP 401 invalid/missing key` | Key empty or mistyped | Render → Environment → re-paste, no spaces or quotes; save |
| `HTTP 403 plan does not include this` | Your plan lacks that feature or sport | Use a plan that includes it, or accept the limit (SportSRC free = football, 2 data endpoints) |
| `HTTP 429 rate limit` | Too many requests today/minute | Wait; set Settings → Auto-refresh to 60+ seconds; SportSRC resets at 00:00 UTC |
| `error 100/…` from API-Football | Key or subscription problem | Check the account on apifootball.com |
| `timeout` / `fetch failed` | Provider slow or down | Retry in a minute; the app keeps working with the other service |
| `Keys configured: MISSING` | Variable name misspelled | Must be exactly `APIFOOTBALL_KEY` and `SPORTSRC_KEY` |

## Missing matches
- **Nothing today:** your API-Football plan may not include that league, or it is a quiet day. Try Fixtures with another date.
- **Wrong date/time:** all times are shown in Africa/Dar_es_Salaam.
- **Match has no WATCH button:** it is not in SportSRC's list, or the team names/kickoff differ too much to match safely. The app never guesses; it shows STREAM UNAVAILABLE.
- **"STREAM LOCKED":** SportSRC lists it but your free plan has no play link for that competition (only 20 are free).
- **Lineups/timeline/statistics missing:** only shown when API-Football returns them (often only for major leagues, and close to or after kickoff).

## Stream will not play
1. Press **Retry (new link)**. Links expire if not opened within 5 minutes.
2. Try **Next source** or another source button.
3. Some streams are blocked by ad-blockers, VPN/DNS filters or browser tracking protection. Disable them for the site.
4. Blank player after 15 s means the provider's stream is offline or blocked; ESPORTLIX cannot detect more than that.
5. iPhone: if fullscreen does not work from our button, use the fullscreen icon inside the video player.
6. "No playable stream": SportSRC has no sources for that match right now.

## Site problems
- **First load takes ~1 minute on Render free:** it was asleep.
- **Blank page / "Cannot reach server":** check Render → Logs for errors; confirm the service is **Live**.
- **Changed a key but nothing changed:** wait for the restart and reload `/api-test.html`.
- **Notifications silent:** allow them in the browser; on iPhone use Add to Home Screen first; keep the app open.
