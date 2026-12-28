# DON'T STOP Community Bot

A small Discord.js bot for the official DON'T STOP community. All management slash commands are restricted by a runtime check to the **actual owner of the Discord server** (`interaction.guild.ownerId`). The Administrator command permission is only a visibility/default-permission setting; it is not the security check.

## Commands

- `/setup` — create the official English server layout with START HERE, GAME UPDATES, COMMUNITY, and SUPPORT categories. It only adds missing channels and never deletes existing content.\n- `/changelog` — publish a styled update card with version, summary, Bug Fixes, New Features, Improvements, and optional Windows/Android/release buttons.
- `/announce` — publish an official community announcement.
- `/leak` — publish a teaser/sneak peek, optionally with an image.
- `/maintenance` — announce maintenance starting or completed.
- `/poll` — create a two-option reaction poll.
- `/serverstats` — view server and bot statistics privately.
- `/setstatus` — change the bot's Discord activity.

Commands can be visible to administrators because of Discord's command permission model, but every command is rejected at runtime unless the caller's user ID exactly matches the current guild owner's ID.

## Run locally on Windows

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` in this folder.
3. In the Discord Developer Portal, open the application you invited to your DON'T STOP server. Copy **Application ID** from General Information into `CLIENT_ID`.
4. Set `DISCORD_TOKEN` to the current Bot Token from the Bot page. Keep it private. Do not put it in GitHub, screenshots, or chat messages.
5. Optionally set `GUILD_ID` to the ID of your own DON'T STOP server. This makes slash commands appear in that server immediately. Leave it empty to register global commands.
6. Open PowerShell in this `discord-bot` folder and run:

   npm install
   npm run check
   npm run commands:deploy
   npm start

Keep the process running while you want the bot online. Closing the PowerShell window stops the bot. For 24/7 uptime, the same folder can later be hosted as a Node.js worker.

## Bot permissions

The bot needs View Channels, Send Messages, Embed Links and Add Reactions in the channels where it posts. The `/setup` command additionally needs **Manage Channels** so it can create categories and text channels. It skips channels that already exist, never deletes content, and does not change permissions on existing channels. Newly created announcement, changelog, sneak-peek, maintenance, roadmap, and known-issues channels are read-only for everyone while the bot can post in them. Community and support channels remain writable. The bot does not need Manage Roles, Manage Webhooks, or the Administrator permission.

## Automatic GitHub release posts

The existing GitHub Actions workflow `.github/workflows/discord-release.yml` now uses the same visual formatter as `/changelog`. When a GitHub Release is published, it posts a branded embed with parsed sections and available download buttons.

To enable it, add a GitHub Actions repository secret named `DISCORD_CHANGELOG_WEBHOOK` containing the webhook URL for your `#changelog` channel:

GitHub repository → Settings → Secrets and variables → Actions → New repository secret

This webhook is separate from the bot token. Never publish either secret.

The automatic announcement is sent by GitHub Actions and does not depend on the bot process being online. Manual slash commands do require the bot process to be running.
