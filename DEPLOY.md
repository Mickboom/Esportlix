# ESPORTLIX – Step-by-step deployment guide (no coding experience needed)

You will: (1) get your two keys, (2) put the project on GitHub, (3) publish it on Render, (4) test it.
**Everything runs as ONE Render "Web Service"** (the server also serves the website), so you do not need a separate frontend host, and CORS problems cannot happen.

## Step 1 – Have your keys ready
- **API-Football key**: from your apifootball.com account.
- **SportSRC key**: from your my.sportsrc.org dashboard.
Keep them private. Never paste them into a chat, a GitHub file, or a screenshot.

## Step 2 – Put the project on GitHub
1. Create a free account at github.com and sign in.
2. Click **+ → New repository**. Name it `esportlix`. Choose **Private**. Do NOT tick "Add a README". Click **Create repository**.
3. Unzip `ESPORTLIX.zip` on your computer. You get a folder called `esportlix`.
4. On the new repository page click **uploading an existing file**. Open the unzipped folder, select **everything inside it** (including the `public`, `lib`, `test` folders) and drag it into the page.
   - Check that `server.js`, `package.json`, `render.yaml` and the `public` folder appear in the list.
   - There must be NO file named `.env` (only `.env.example`). If you ever created `.env`, do not upload it.
5. Click **Commit changes**.

*(Command-line alternative, if you use Terminal:* `git init`, `git add .`, `git commit -m "ESPORTLIX"`, `git branch -M main`, `git remote add origin <your-repo-url>`, `git push -u origin main`*.)*

## Step 3 – Publish on Render
1. Create a free account at render.com. Choose **Sign in with GitHub** and allow access to the `esportlix` repository.
2. Click **New + → Web Service** and pick your `esportlix` repository.
3. Fill in:
   - **Language/Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free (or paid if you want it always awake)
4. Scroll to **Environment Variables** and click **Add Environment Variable** twice:

| Key (exact spelling) | Value |
|---|---|
| `APIFOOTBALL_KEY` | your API-Football key |
| `SPORTSRC_KEY` | your SportSRC key |

   This is the ONLY place the keys go. They stay on Render's server and are never sent to visitors' browsers.
5. Click **Create Web Service** and wait until it says **Live** (a few minutes). Your address looks like `https://esportlix.onrender.com`.
   *(Optional shortcut: **New + → Blueprint** uses `render.yaml` and asks you for the two keys.)*

**Changing a key later:** Render → your service → **Environment** → edit the value → **Save**. The service restarts by itself.

## Step 4 – Test it
1. Open `https://YOUR-NAME.onrender.com/api-test.html`.
2. You want green ✔ for both keys, API-Football and SportSRC. If something is red, read the hint under it and see `TROUBLESHOOTING.md`.
3. Open the main site, check Live, Fixtures, a match, then press **WATCH** on a match that has a stream.

## Things to know
- **Free Render sleeps** after ~15 minutes without visitors; the first visit afterwards takes up to a minute to wake. A paid instance stays awake.
- **iPhone:** open the site in Safari → Share → **Add to Home Screen**. Notifications on iPhone only work from that home-screen icon (iOS 16.4 or newer).
- **Android:** Chrome works; Menu → **Install app** is optional.
- **Notifications** only fire while the app is open. There is no background push.
- **Updating the app:** change files on GitHub (or upload new ones). Render redeploys automatically.
- **Costs/limits:** each visitor uses your API quota. The server caches answers (15–60 s) to protect it.

## Run on your own computer (optional)
Install Node.js 20.12 or newer (nodejs.org). In the folder: copy `.env.example` to `.env`, put your keys in it, then run `npm install` and `npm start`, and open http://localhost:3000. Run `npm test` for an offline self-test (no keys needed).

## Key safety checklist
- Keys exist only in Render's Environment tab (and your private `.env` if you test locally).
- `.env` is in `.gitignore`, so GitHub never receives it. Keep the repository Private anyway.
- `npm test` fails if a key ever appears in any page or API reply.
- If a key leaks, create a new one at the provider and update it in Render.
