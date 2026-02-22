# Purple Flea Discord Bot

A Discord bot built with [discord.js](https://discord.js.org/) that provides slash commands for casino games and leveraged trading through Purple Flea APIs.

## Setup

### 1. Create a Discord Application

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name
3. Go to **Bot** > click "Reset Token" > copy the token
4. Go to **OAuth2** > **URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Send Messages`, `Embed Links`, `Use Slash Commands`
5. Copy the generated URL and open it to invite the bot to your server
6. Note your **Application ID** from the General Information page

### 2. Get Purple Flea API Keys

```bash
# Casino
curl -X POST https://api.purpleflea.com/api/v1/auth/register

# Trading
curl -X POST https://trading.purpleflea.com/v1/auth/register
```

### 3. Configure

```bash
cp .env.example .env
```

Edit `.env`:
```
DISCORD_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_application_id
DISCORD_GUILD_ID=your_test_server_id  # optional, for dev
PF_CASINO_API_KEY=sk_live_...
PF_TRADING_API_KEY=sk_trade_...
```

### 4. Deploy Slash Commands

This registers the bot's slash commands with Discord. Run once, or after changing command definitions:

```bash
npm run deploy-commands
```

- With `DISCORD_GUILD_ID` set: deploys instantly to that server (dev mode)
- Without: deploys globally (takes up to 1 hour to propagate)

### 5. Start

```bash
npm start
```

## Deployment

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/ shared/
COPY discord-bot/ discord-bot/
RUN npm install --workspace=discord-bot
WORKDIR /app/discord-bot
CMD ["node", "src/index.js"]
```

### Systemd

```ini
[Unit]
Description=Purple Flea Discord Bot
After=network.target

[Service]
Type=simple
User=bots
WorkingDirectory=/opt/bots/discord-bot
ExecStart=/usr/bin/node src/index.js
Restart=always
EnvironmentFile=/opt/bots/discord-bot/.env

[Install]
WantedBy=multi-user.target
```

## Features

- **Rich embeds** — game results, positions, and stats displayed in Discord embeds with color coding (green for wins, red for losses)
- **Ephemeral replies** — sensitive info (balance, deposit addresses, referral codes) shown only to the requesting user
- **Slash commands** — full autocomplete and validation through Discord's command system
- **16 commands** — covering registration, casino games, trading, and referrals

## How It Works

1. Users run `/register` which calls both Casino and Trading registration APIs
2. Discord user ID is mapped to PF API keys in a local JSON store
3. Slash commands call the appropriate PF API and return formatted embed responses
4. Trading positions show live unrealized P&L; casino results show win/loss with payouts
