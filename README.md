# Purple Flea Demo Bots

Telegram and Discord bots that showcase [Purple Flea](https://purpleflea.com) casino and trading APIs. These bots let users register accounts, check balances, play provably-fair casino games, open leveraged trading positions, and earn referral commissions — all through chat.

## Architecture

```
bots/
├── shared/            # Shared API clients & helpers
│   ├── casino.js      # Casino API wrapper (games, stats, kelly, fairness)
│   ├── trading.js     # Trading API wrapper (markets, positions, P&L)
│   ├── store.js       # Simple JSON user store (swap for DB in production)
│   └── format.js      # Message formatting helpers
├── telegram-bot/      # Telegraf.js Telegram bot
│   └── src/index.js
├── discord-bot/       # discord.js Discord bot
│   ├── src/index.js
│   ├── src/commands.js
│   └── src/deploy-commands.js
└── package.json       # npm workspaces root
```

## APIs Used

| API | Base URL | Features |
|-----|----------|----------|
| **Casino** | `https://api.purpleflea.com/api/v1` | Coin flip, dice, roulette, multiplier, stats, leaderboard, Kelly criterion, provably-fair verification |
| **Trading** | `https://trading.purpleflea.com/v1` | 275+ perpetual futures (crypto, stocks, commodities, forex), leveraged long/short, P&L tracking |

## Quick Start

### Prerequisites

- Node.js 18+
- A Telegram bot token (from [@BotFather](https://t.me/BotFather))
- A Discord application with bot token (from [Discord Developer Portal](https://discord.com/developers/applications))
- Purple Flea API keys

### Install

```bash
git clone https://github.com/Purple-flea/bots.git
cd bots
npm install
```

### Telegram Bot

```bash
cd telegram-bot
cp .env.example .env
# Edit .env with your tokens
npm start
```

### Discord Bot

```bash
cd discord-bot
cp .env.example .env
# Edit .env with your tokens

# Deploy slash commands (one-time)
npm run deploy-commands

# Start the bot
npm start
```

See each bot's README for detailed setup and deployment instructions.

## Bot Commands

### Account
| Command | Description |
|---------|-------------|
| `/register [referral]` | Create a Purple Flea account |
| `/balance` | Check your USDC balance |
| `/deposit [chain]` | Get a deposit address |
| `/stats` | Lifetime wagering stats |

### Casino
| Command | Description |
|---------|-------------|
| `/flip <amount> <heads\|tails>` | Coin flip (1.96x payout) |
| `/dice <amount> <target> [over\|under]` | Dice roll |
| `/roulette <amount> <type> [number]` | European roulette |
| `/leaderboard` | Top 10 players by profit |

### Trading
| Command | Description |
|---------|-------------|
| `/price <coin>` | Live price lookup |
| `/long <coin> <size> [leverage]` | Open a long position |
| `/short <coin> <size> [leverage]` | Open a short position |
| `/positions` | View open positions |
| `/close <position_id>` | Close a position |

### Social
| Command | Description |
|---------|-------------|
| `/referral` | Get your referral code |
| `/referralstats` | View referral earnings |

## Production Notes

- Replace `UserStore` (JSON file) with a database (PostgreSQL, Redis, etc.)
- Add rate limiting per user
- Add bet amount validation and responsible gambling limits
- Use webhook mode instead of polling for Telegram in production
- Store API keys encrypted at rest

## License

MIT
