require("dotenv").config();
const { Telegraf, Markup } = require("telegraf");
const { CasinoAPI, TradingAPI, UserStore, fmt } = require("@purpleflea/bot-shared");

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const store = new UserStore("./data/users.json");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getClients(ctx) {
  const user = store.get(ctx.from.id);
  if (!user) return null;
  return {
    casino: new CasinoAPI(user.casinoKey),
    trading: new TradingAPI(user.tradingKey),
  };
}

function requireAuth(ctx) {
  const clients = getClients(ctx);
  if (!clients) {
    ctx.reply(
      "You haven't registered yet. Use /register to get started, or /register <referral_code> if you have one."
    );
    return null;
  }
  return clients;
}

async function safe(ctx, fn) {
  try {
    await fn();
  } catch (err) {
    console.error(err);
    ctx.reply(`Error: ${err.message}`);
  }
}

// ---------------------------------------------------------------------------
// /start
// ---------------------------------------------------------------------------

bot.start((ctx) => {
  const name = ctx.from.first_name || "there";
  ctx.replyWithMarkdownV2(
    escape(`
Hey ${name}! Welcome to the Purple Flea Bot.

Commands:
/register [referral_code] - Create your account
/balance - Check your balance
/deposit [chain] - Get a deposit address
/stats - Your lifetime stats

Casino:
/flip <amount> <heads|tails> - Coin flip
/dice <amount> <target> [over|under] - Dice roll
/roulette <amount> <bet_type> [number] - Roulette
/leaderboard - Top players

Trading:
/price <coin> - Live price
/long <coin> <amount> <leverage> - Open long
/short <coin> <amount> <leverage> - Open short
/positions - View open positions
/close <position_id> - Close a position

Social:
/referral - Get your referral link
/referralstats - Referral earnings
`)
  );
});

// ---------------------------------------------------------------------------
// /register
// ---------------------------------------------------------------------------

bot.command("register", async (ctx) => {
  if (store.has(ctx.from.id)) {
    return ctx.reply("You're already registered! Use /balance to check your account.");
  }

  await safe(ctx, async () => {
    const referral = ctx.message.text.split(" ")[1] || undefined;

    const casino = new CasinoAPI(process.env.PF_CASINO_API_KEY);
    const trading = new TradingAPI(process.env.PF_TRADING_API_KEY);

    const [casinoRes, tradingRes] = await Promise.all([
      casino.register(referral),
      trading.register(referral),
    ]);

    store.set(ctx.from.id, {
      casinoKey: casinoRes.api_key || process.env.PF_CASINO_API_KEY,
      tradingKey: tradingRes.api_key || process.env.PF_TRADING_API_KEY,
      registeredAt: new Date().toISOString(),
    });

    ctx.reply(
      `Account created! You're registered for both Casino and Trading.\n\nUse /deposit to fund your account, then try /flip 1 heads for a quick coin flip.`
    );
  });
});

// ---------------------------------------------------------------------------
// /balance
// ---------------------------------------------------------------------------

bot.command("balance", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  await safe(ctx, async () => {
    const bal = await clients.casino.balance();
    const balanceVal = bal.balance ?? bal.amount ?? bal.available;
    ctx.reply(`Balance: ${fmt.usd(balanceVal)}`);
  });
});

// ---------------------------------------------------------------------------
// /deposit
// ---------------------------------------------------------------------------

bot.command("deposit", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  await safe(ctx, async () => {
    const chain = ctx.message.text.split(" ")[1] || "base";
    const res = await clients.casino.depositAddress(chain);
    ctx.reply(
      `Deposit Address (${chain.toUpperCase()}):\n\n${res.address || res.deposit_address}\n\nSend USDC to this address to fund your account.`
    );
  });
});

// ---------------------------------------------------------------------------
// /stats
// ---------------------------------------------------------------------------

bot.command("stats", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  await safe(ctx, async () => {
    const s = await clients.casino.myStats();
    ctx.reply(
      [
        "Your Stats:",
        `Wagered: ${fmt.usd(s.total_wagered ?? s.wagered ?? 0)}`,
        `Won: ${fmt.usd(s.total_won ?? s.won ?? 0)}`,
        `P&L: ${fmt.pnl(s.net_pnl ?? s.pnl ?? 0)}`,
        `Win Rate: ${fmt.percent(s.win_rate ?? 0)}`,
        `Total Bets: ${s.total_bets ?? s.bets ?? 0}`,
      ].join("\n")
    );
  });
});

// ---------------------------------------------------------------------------
// Casino Games
// ---------------------------------------------------------------------------

bot.command("flip", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  const parts = ctx.message.text.split(" ");
  const amount = parseFloat(parts[1]);
  const choice = (parts[2] || "heads").toLowerCase();

  if (!amount || amount <= 0) {
    return ctx.reply("Usage: /flip <amount> <heads|tails>\nExample: /flip 1 heads");
  }
  if (!["heads", "tails"].includes(choice)) {
    return ctx.reply("Choose heads or tails. Example: /flip 1 heads");
  }

  await safe(ctx, async () => {
    const result = await clients.casino.coinFlip(amount, choice);
    const outcome = result.result || result.outcome || choice;
    ctx.reply(
      `Coin Flip: ${choice.toUpperCase()}\nResult: ${outcome.toUpperCase()}\n${fmt.gameResult(result)}`
    );
  });
});

bot.command("dice", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  const parts = ctx.message.text.split(" ");
  const amount = parseFloat(parts[1]);
  const target = parseFloat(parts[2]);
  const condition = parts[3] || "over";

  if (!amount || !target) {
    return ctx.reply(
      "Usage: /dice <amount> <target> [over|under]\nExample: /dice 1 50 over"
    );
  }

  await safe(ctx, async () => {
    const result = await clients.casino.dice(amount, target, condition);
    const roll = result.roll ?? result.result ?? "?";
    ctx.reply(
      `Dice Roll (${condition} ${target})\nRoll: ${roll}\n${fmt.gameResult(result)}`
    );
  });
});

bot.command("roulette", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  const parts = ctx.message.text.split(" ");
  const amount = parseFloat(parts[1]);
  const betType = parts[2];
  const number = parts[3] !== undefined ? parseInt(parts[3]) : undefined;

  if (!amount || !betType) {
    return ctx.reply(
      "Usage: /roulette <amount> <bet_type> [number]\nBet types: red, black, odd, even, straight\nExample: /roulette 1 red\nExample: /roulette 1 straight 17"
    );
  }

  await safe(ctx, async () => {
    const result = await clients.casino.roulette(amount, betType, number);
    const landed = result.number ?? result.landed ?? "?";
    const color = result.color ?? "";
    ctx.reply(
      `Roulette: bet ${betType}${number !== undefined ? ` ${number}` : ""}\nLanded: ${landed} ${color}\n${fmt.gameResult(result)}`
    );
  });
});

// ---------------------------------------------------------------------------
// /leaderboard
// ---------------------------------------------------------------------------

bot.command("leaderboard", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  await safe(ctx, async () => {
    const lb = await clients.casino.leaderboard();
    const entries = lb.leaderboard || lb.entries || lb || [];
    const lines = entries.slice(0, 10).map((e, i) => {
      const name = e.agent_id || e.username || e.id || "Anon";
      const profit = fmt.pnl(e.net_profit ?? e.pnl ?? 0);
      return `${i + 1}. ${name} — ${profit}`;
    });
    ctx.reply(`Leaderboard (Top 10):\n\n${lines.join("\n")}`);
  });
});

// ---------------------------------------------------------------------------
// Trading
// ---------------------------------------------------------------------------

bot.command("price", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  const coin = ctx.message.text.split(" ")[1];
  if (!coin) return ctx.reply("Usage: /price <coin>\nExample: /price BTC");

  await safe(ctx, async () => {
    const data = await clients.trading.price(coin.toUpperCase());
    const p = data.price ?? data.mark_price ?? data.mid;
    ctx.reply(`${coin.toUpperCase()}: ${fmt.usd(p)}`);
  });
});

bot.command("long", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  const parts = ctx.message.text.split(" ");
  const coin = parts[1]?.toUpperCase();
  const size = parseFloat(parts[2]);
  const leverage = parseFloat(parts[3]) || 5;

  if (!coin || !size) {
    return ctx.reply("Usage: /long <coin> <size_usd> [leverage]\nExample: /long BTC 100 10");
  }

  await safe(ctx, async () => {
    const pos = await clients.trading.openPosition({
      coin,
      side: "long",
      size_usd: size,
      leverage,
    });
    ctx.reply(`Opened LONG ${coin}\n${fmt.position(pos)}`);
  });
});

bot.command("short", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  const parts = ctx.message.text.split(" ");
  const coin = parts[1]?.toUpperCase();
  const size = parseFloat(parts[2]);
  const leverage = parseFloat(parts[3]) || 5;

  if (!coin || !size) {
    return ctx.reply("Usage: /short <coin> <size_usd> [leverage]\nExample: /short ETH 50 5");
  }

  await safe(ctx, async () => {
    const pos = await clients.trading.openPosition({
      coin,
      side: "short",
      size_usd: size,
      leverage,
    });
    ctx.reply(`Opened SHORT ${coin}\n${fmt.position(pos)}`);
  });
});

bot.command("positions", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  await safe(ctx, async () => {
    const data = await clients.trading.positions();
    const positions = data.positions || data || [];

    if (!positions.length) {
      return ctx.reply("No open positions.");
    }

    const lines = positions.map(
      (p, i) => `#${i + 1} [${p.position_id || p.id}]\n${fmt.position(p)}`
    );
    ctx.reply(`Open Positions:\n\n${lines.join("\n\n")}`);
  });
});

bot.command("close", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  const posId = ctx.message.text.split(" ")[1];
  if (!posId) return ctx.reply("Usage: /close <position_id>");

  await safe(ctx, async () => {
    const result = await clients.trading.closePosition(posId);
    const realized = result.realized_pnl ?? result.realizedPnl ?? result.pnl;
    ctx.reply(
      `Position closed.\nRealized P&L: ${realized != null ? fmt.pnl(realized) : "N/A"}`
    );
  });
});

// ---------------------------------------------------------------------------
// Referrals
// ---------------------------------------------------------------------------

bot.command("referral", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  await safe(ctx, async () => {
    const res = await clients.casino.referralCode();
    const code = res.referral_code || res.code;
    ctx.reply(
      `Your referral code: ${code}\n\nShare it with friends — they use /register ${code} and you earn 10% of their activity.`
    );
  });
});

bot.command("referralstats", async (ctx) => {
  const clients = requireAuth(ctx);
  if (!clients) return;

  await safe(ctx, async () => {
    const res = await clients.casino.referralStats();
    ctx.reply(
      [
        "Referral Stats:",
        `Code: ${res.referral_code || res.code}`,
        `Referred: ${res.total_referred ?? res.referred ?? 0}`,
        `Earnings: ${fmt.usd(res.total_earned ?? res.earned ?? 0)}`,
      ].join("\n")
    );
  });
});

// ---------------------------------------------------------------------------
// Markdown escape helper (Telegram MarkdownV2)
// ---------------------------------------------------------------------------

function escape(text) {
  return text.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, "\\$1");
}

// ---------------------------------------------------------------------------
// Launch
// ---------------------------------------------------------------------------

bot.catch((err) => console.error("Bot error:", err));

bot.launch().then(() => {
  console.log("Purple Flea Telegram bot is running!");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
