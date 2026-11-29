# Run the bot on your own channel

Nothing complicated: go from top to bottom and do one step at a time. You do not need a separate Twitch account for the bot: it writes from your own account. Works on Windows and Mac.

**What is a "terminal"?** A window where you paste commands.
- Windows: click Start, type `PowerShell` and open it.
- Mac: press `Cmd + Space`, type `Terminal` and press Enter.

To run a command: copy it, paste it into the terminal and press Enter. Wait until a new prompt line appears.

---

## Step 1. Install the programs

Download and install (click "Next" in every window):

1. Node.js, LTS version: https://nodejs.org
2. Git: https://git-scm.com
3. OBS Studio: https://obsproject.com

After installing, **close the terminal and open it again**. Then paste:

```
corepack enable
```

If it prints nothing, everything is fine.

## Step 2. Download the project

Paste these one by one. The first downloads the project:

```
git clone https://github.com/LuckyFoxCode/fox-sphere-nuxt.git
```

The second enters the project folder:

```
cd fox-sphere-nuxt
```

The third installs what is needed (takes a couple of minutes):

```
pnpm install
```

## Step 3. Create a Twitch application

1. Open https://dev.twitch.tv/console and sign in with your account.
2. Click **Applications**, then **Register Your Application**.
3. Fill in:
   - **Name**: anything.
   - **OAuth Redirect URL**: paste this:

     ```
     http://localhost:3000/auth/twitch/callback
     ```

   - **Category**: Chat Bot.
   - **Client Type**: Confidential.
4. Click **Create**, then **Manage** on your application.
5. Copy the **Client ID** and write it down.
6. Click **New Secret**, copy the **Client Secret** and write it down too. It is shown only once.

## Step 4. Settings

Create the settings file. Windows (PowerShell):

```
Copy-Item .env.example .env.production
```

Mac:

```
cp .env.example .env.production
```

Now you need two random strings. Paste this command and copy what it prints:

```
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Run the same command again to get a second, different string.

Open `.env.production` in the `fox-sphere-nuxt` folder (Notepad is fine). Find these lines and replace the values to the right of `=`, leave the rest alone:

```
NITRO_PORT=3000
DATABASE_URL=file:./data/prod.db
BOT_ENABLED=true
OVERLAY_URL=http://localhost:3000
COMMAND_PREFIX=!
TWITCH_BOT_REDIRECT_URI=http://localhost:3000/auth/twitch/callback
TWITCH_CHANNEL_NAME=your_login_in_lowercase
TWITCH_CLIENT_ID=your_Client_ID
TWITCH_CLIENT_SECRET=your_Client_Secret
INTERNAL_SECRET=first_random_string
ADMIN_SESSION_SECRET=second_random_string
```

Two more rules:
- Leave `TWITCH_USER_ID` empty for now.
- Leave `TWITCH_BOT_ID` completely empty. That way the bot works from your account.

On a **Mac**, add one more line at the end of the file (the music widget only works on Windows):

```
MUSIC_ENABLED=false
```

Save the file.

## Step 5. Start

Paste these one by one and wait for each to finish:

```
pnpm db:push:prod
```

```
pnpm db:seed:prod
```

```
pnpm build
```

```
pnpm start
```

After the last command the window stays "busy": that is normal. **Do not close it**: the bot works while it is open.

## Step 6. Sign in with Twitch (once)

1. Open in your browser:

   ```
   http://localhost:3000/auth/twitch/login
   ```

2. Sign in with your Twitch account. The page shows an `id` and a number: that is your Twitch ID. Copy the number.
3. Open `.env.production`, put the number after `TWITCH_USER_ID=` and save.
4. Go back to the terminal window and press `Ctrl + C` to stop the bot. Start it again:

   ```
   pnpm start
   ```

5. Open the link from item 1 and sign in **once more**. The second sign-in is needed to get all permissions.
6. Stop the bot (`Ctrl + C`) and run `pnpm start` again.
7. Type `!coins` in your channel chat. If the bot answers, everything works.

## Step 7. Add the picture to OBS

In OBS open the scene you want and:

1. In the **Sources** box click **+** and choose **Browser**.
2. In the **URL** field paste:

   ```
   http://localhost:3000/overlay/scene
   ```

3. **Width** 1920, **Height** 1080.
4. Tick **Control audio via OBS** (so alert sounds appear in the mixer).
5. Click **OK**.

That is all: this one scene already includes chat, heroes, alerts, the stream header, roulette, profile, lottery, shop, timer and now-playing. Nothing else needs to be added.

## Step 8. Admin panel

Open in your browser:

```
http://localhost:3000/admin
```

Sign in with the same account. There you will find viewers, command texts (replace the placeholder links with your own), the bot language and settings.

---

## Every day

Start the bot: open a terminal, go to the folder and start it:

```
cd fox-sphere-nuxt
```

```
pnpm start
```

Stop: `Ctrl + C`.

---

## If something is wrong

| What happened | What to do |
|---|---|
| Twitch says `redirect_mismatch` | The address in the Twitch console and `TWITCH_BOT_REDIRECT_URI` must match character for character |
| "Wrong account" after sign-in | You signed in to Twitch with a different account: open the sign-in link in an incognito window |
| On start it says `... is not set` | One of the lines in step 4 is not filled in |
| The bot is silent in chat | Check `BOT_ENABLED=true`, that the prefix is `!` and that the `pnpm start` window is still open |
| No follows or rewards | `TWITCH_USER_ID` is empty or the second sign-in (step 6) was skipped |
| The admin panel will not let you in | `ADMIN_SESSION_SECRET` is empty or shorter than 32 characters |
| "Port in use" | Add a `SOCKET_PORT=` line with another number to `.env.production` |
| Everything is doubled in OBS | Keep only one `/overlay/scene` source in OBS, remove the extra ones |

## Good to know

- Twitch gives channel point rewards, subscriptions and Bits to affiliates only. Without that, those alerts simply never arrive.
- The now-playing widget only works on Windows, with any browser or player.
- To update the project: stop the bot and run `git pull`, `pnpm install`, `pnpm db:push:prod`, `pnpm build`, `pnpm start` one by one.
- To move widgets separately (chat on its own, heroes on their own): instead of `/overlay/scene` add separate sources; the list of addresses is at `http://localhost:3000/`. Do not add the combined scene and separate sources together.
- To experiment without touching the live chat: create `.env.development` (port 3001, `BOT_ENABLED=false`, prefix `!t`, a second Redirect URL `http://localhost:3001/auth/twitch/callback`) and run `pnpm dev`.
- If you later create a separate account for the bot: put its id in `TWITCH_BOT_ID`, sign in with it at `/auth/twitch/login` and with your own at `/auth/twitch/broadcaster/login`, and give the bot `/mod`.
