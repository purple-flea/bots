require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const { CasinoAPI, TradingAPI, UserStore, fmt } = require("@purpleflea/bot-shared");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const store = new UserStore("./data/users.json");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getClients(userId) {
  const user = store.get(userId);
  if (!user) return null;
  return {
    casino: new CasinoAPI(user.casinoKey),
    trading: new TradingAPI(user.tradingKey),
  };
}

function embed(title, description, color = 0x7c3aed) {
  return new EmbedBuilder().setTitle(title).setDescription(description).setColor(color);
}

function winColor(won) {
  return won ? 0x22c55e : 0xef4444;
}

// ---------------------------------------------------------------------------
// Interaction handler
// ---------------------------------------------------------------------------

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, user, options } = interaction;

  // Helper to require auth
  const auth = () => {
    const c = getClients(user.id);
    if (!c) {
      interaction.reply({
        content: "You haven't registered yet. Use `/register` to get started.",
        ephemeral: true,
      });
      return null;
    }
    return c;
  };

  try {
    // ------------------------------------------------------------------
    // /register
    // ------------------------------------------------------------------
    if (commandName === "register") {
      if (store.has(user.id)) {
        return interaction.reply({
          content: "You're already registered! Use `/balance` to check your account.",
          ephemeral: true,
        });
      }

      await interaction.deferReply({ ephemeral: true });

      const referral = options.getString("referral_code") || undefined;
      const casino = new CasinoAPI(process.env.PF_CASINO_API_KEY);
      const trading = new TradingAPI(process.env.PF_TRADING_API_KEY);

      const [casinoRes, tradingRes] = await Promise.all([
        casino.register(referral),
        trading.register(referral),
      ]);

      store.set(user.id, {
        casinoKey: casinoRes.api_key || process.env.PF_CASINO_API_KEY,
        tradingKey: tradingRes.api_key || process.env.PF_TRADING_API_KEY,
        registeredAt: new Date().toISOString(),
      });

      return interaction.editReply({
        embeds: [
          embed(
            "Account Created",
            "You're registered for Casino and Trading!\n\nUse `/deposit` to fund your account, then try `/flip` for a quick game."
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /balance
    // ------------------------------------------------------------------
    if (commandName === "balance") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply({ ephemeral: true });
      const bal = await clients.casino.balance();
      const balanceVal = bal.balance ?? bal.amount ?? bal.available;

      return interaction.editReply({
        embeds: [embed("Balance", fmt.usd(balanceVal))],
      });
    }

    // ------------------------------------------------------------------
    // /deposit
    // ------------------------------------------------------------------
    if (commandName === "deposit") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply({ ephemeral: true });
      const chain = options.getString("chain") || "base";
      const res = await clients.casino.depositAddress(chain);
      const addr = res.address || res.deposit_address;

      return interaction.editReply({
        embeds: [
          embed(
            `Deposit (${chain.toUpperCase()})`,
            `\`\`\`\n${addr}\n\`\`\`\nSend USDC to this address to fund your account.`
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /stats
    // ------------------------------------------------------------------
    if (commandName === "stats") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const s = await clients.casino.myStats();

      return interaction.editReply({
        embeds: [
          embed(
            "Your Stats",
            [
              `**Wagered:** ${fmt.usd(s.total_wagered ?? s.wagered ?? 0)}`,
              `**Won:** ${fmt.usd(s.total_won ?? s.won ?? 0)}`,
              `**P&L:** ${fmt.pnl(s.net_pnl ?? s.pnl ?? 0)}`,
              `**Win Rate:** ${fmt.percent(s.win_rate ?? 0)}`,
              `**Total Bets:** ${s.total_bets ?? s.bets ?? 0}`,
            ].join("\n")
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /flip
    // ------------------------------------------------------------------
    if (commandName === "flip") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const amount = options.getNumber("amount");
      const choice = options.getString("choice");

      const result = await clients.casino.coinFlip(amount, choice);
      const outcome = result.result || result.outcome || choice;
      const won = result.won ?? result.win ?? false;

      return interaction.editReply({
        embeds: [
          embed(
            `Coin Flip — ${choice.toUpperCase()}`,
            [
              `**Result:** ${outcome.toUpperCase()}`,
              fmt.gameResult(result),
            ].join("\n"),
            winColor(won)
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /dice
    // ------------------------------------------------------------------
    if (commandName === "dice") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const amount = options.getNumber("amount");
      const target = options.getNumber("target");
      const condition = options.getString("condition") || "over";

      const result = await clients.casino.dice(amount, target, condition);
      const roll = result.roll ?? result.result ?? "?";
      const won = result.won ?? result.win ?? false;

      return interaction.editReply({
        embeds: [
          embed(
            `Dice Roll — ${condition} ${target}`,
            [`**Roll:** ${roll}`, fmt.gameResult(result)].join("\n"),
            winColor(won)
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /roulette
    // ------------------------------------------------------------------
    if (commandName === "roulette") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const amount = options.getNumber("amount");
      const betType = options.getString("bet_type");
      const number = options.getInteger("number");

      const result = await clients.casino.roulette(
        amount,
        betType,
        number !== null ? number : undefined
      );
      const landed = result.number ?? result.landed ?? "?";
      const color = result.color ?? "";
      const won = result.won ?? result.win ?? false;

      return interaction.editReply({
        embeds: [
          embed(
            `Roulette — ${betType}${number !== null ? ` ${number}` : ""}`,
            [
              `**Landed:** ${landed} ${color}`,
              fmt.gameResult(result),
            ].join("\n"),
            winColor(won)
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /leaderboard
    // ------------------------------------------------------------------
    if (commandName === "leaderboard") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const lb = await clients.casino.leaderboard();
      const entries = lb.leaderboard || lb.entries || lb || [];

      const lines = entries.slice(0, 10).map((e, i) => {
        const name = e.agent_id || e.username || e.id || "Anon";
        const profit = fmt.pnl(e.net_profit ?? e.pnl ?? 0);
        return `**${i + 1}.** ${name} — ${profit}`;
      });

      return interaction.editReply({
        embeds: [embed("Leaderboard", lines.join("\n") || "No data yet.")],
      });
    }

    // ------------------------------------------------------------------
    // /price
    // ------------------------------------------------------------------
    if (commandName === "price") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const coin = options.getString("coin").toUpperCase();
      const data = await clients.trading.price(coin);
      const p = data.price ?? data.mark_price ?? data.mid;

      return interaction.editReply({
        embeds: [embed(coin, fmt.usd(p))],
      });
    }

    // ------------------------------------------------------------------
    // /long & /short
    // ------------------------------------------------------------------
    if (commandName === "long" || commandName === "short") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const coin = options.getString("coin").toUpperCase();
      const size = options.getNumber("size");
      const leverage = options.getNumber("leverage") || 5;
      const side = commandName;

      const pos = await clients.trading.openPosition({
        coin,
        side,
        size_usd: size,
        leverage,
      });

      return interaction.editReply({
        embeds: [
          embed(
            `${side.toUpperCase()} ${coin}`,
            fmt.position(pos),
            side === "long" ? 0x22c55e : 0xef4444
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /positions
    // ------------------------------------------------------------------
    if (commandName === "positions") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const data = await clients.trading.positions();
      const positions = data.positions || data || [];

      if (!positions.length) {
        return interaction.editReply({
          embeds: [embed("Positions", "No open positions.")],
        });
      }

      const lines = positions.map((p) => {
        const id = p.position_id || p.id;
        return `**${id}**\n${fmt.position(p)}`;
      });

      return interaction.editReply({
        embeds: [embed("Open Positions", lines.join("\n\n"))],
      });
    }

    // ------------------------------------------------------------------
    // /close
    // ------------------------------------------------------------------
    if (commandName === "close") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply();
      const posId = options.getString("position_id");
      const result = await clients.trading.closePosition(posId);
      const realized = result.realized_pnl ?? result.realizedPnl ?? result.pnl;

      return interaction.editReply({
        embeds: [
          embed(
            "Position Closed",
            `Realized P&L: ${realized != null ? fmt.pnl(realized) : "N/A"}`,
            realized >= 0 ? 0x22c55e : 0xef4444
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /referral
    // ------------------------------------------------------------------
    if (commandName === "referral") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply({ ephemeral: true });
      const res = await clients.casino.referralCode();
      const code = res.referral_code || res.code;

      return interaction.editReply({
        embeds: [
          embed(
            "Your Referral Code",
            `\`${code}\`\n\nShare it with friends — they use \`/register referral_code:${code}\` and you earn 10% of their activity.`
          ),
        ],
      });
    }

    // ------------------------------------------------------------------
    // /referralstats
    // ------------------------------------------------------------------
    if (commandName === "referralstats") {
      const clients = auth();
      if (!clients) return;

      await interaction.deferReply({ ephemeral: true });
      const res = await clients.casino.referralStats();

      return interaction.editReply({
        embeds: [
          embed(
            "Referral Stats",
            [
              `**Code:** ${res.referral_code || res.code}`,
              `**Referred:** ${res.total_referred ?? res.referred ?? 0}`,
              `**Earnings:** ${fmt.usd(res.total_earned ?? res.earned ?? 0)}`,
            ].join("\n")
          ),
        ],
      });
    }
  } catch (err) {
    console.error(`Command /${commandName} error:`, err);
    const reply = { content: `Error: ${err.message}`, ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      interaction.editReply(reply);
    } else {
      interaction.reply(reply);
    }
  }
});

// ---------------------------------------------------------------------------
// Launch
// ---------------------------------------------------------------------------

client.once("ready", () => {
  console.log(`Purple Flea Discord bot is running as ${client.user.tag}`);
});

client.login(process.env.DISCORD_TOKEN);
