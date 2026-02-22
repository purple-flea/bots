# Purple Flea Telegram Bot

A Telegram bot built with [Telegraf.js](https://telegraf.js.org/) that lets users play casino games and trade perpetual futures through Purple Flea APIs.

## Setup

### 1. Create a Telegram Bot

1. Open Telegram and message [@BotFather](https://t.me/BotFather)
2. Send `/newbot` and follow the prompts
3. Copy the bot token

### 2. Get Purple Flea API Keys

1. Register at [purpleflea.com](https://purpleflea.com) or call the API directly:
   ```bash
   curl -X POST https://api.purpleflea.com/api/v1/auth/register
   ```
2. Save the returned API key

### 3. Configure

```bash
cp .env.example .env
```

Edit `.env`:
```
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
PF_CASINO_API_KEY=sk_live_...
PF_TRADING_API_KEY=sk_trade_...
```

### 4. Install & Run

```bash
# From the repo root
npm install

# Or from this directory
npm start
```

## Deployment

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/ shared/
COPY telegram-bot/ telegram-bot/
RUN npm install --workspace=telegram-bot
WORKDIR /app/telegram-bot
CMD ["node", "src/index.js"]
```

### Systemd

```ini
[Unit]
Description=Purple Flea Telegram Bot
After=network.target

[Service]
Type=simple
User=bots
WorkingDirectory=/opt/bots/telegram-bot
ExecStart=/usr/bin/node src/index.js
Restart=always
EnvironmentFile=/opt/bots/telegram-bot/.env

[Install]
WantedBy=multi-user.target
```

### Webhook Mode (Production)

For high-traffic deployments, switch from polling to webhooks. Update `src/index.js`:

```js
// Replace bot.launch() with:
const PORT = process.env.PORT || 3000;
const WEBHOOK_URL = process.env.WEBHOOK_URL; // e.g. https://bot.example.com/webhook

bot.launch({
  webhook: {
    domain: WEBHOOK_URL,
    port: PORT,
  },
});
```

## How It Works

1. Users `/register` which creates accounts on both Casino and Trading APIs
2. The bot stores the mapping of Telegram user ID to PF API keys in a local JSON file
3. All subsequent commands use the user's API keys to call Purple Flea APIs
4. Game results, balances, and positions are formatted and sent back as chat messages
