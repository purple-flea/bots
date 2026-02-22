const { SlashCommandBuilder } = require("discord.js");

/**
 * All slash command definitions for the Purple Flea Discord bot.
 */
const commands = [
  // --- Account ---
  new SlashCommandBuilder()
    .setName("register")
    .setDescription("Register a Purple Flea account")
    .addStringOption((o) =>
      o.setName("referral_code").setDescription("Optional referral code")
    ),

  new SlashCommandBuilder()
    .setName("balance")
    .setDescription("Check your casino balance"),

  new SlashCommandBuilder()
    .setName("deposit")
    .setDescription("Get a deposit address")
    .addStringOption((o) =>
      o
        .setName("chain")
        .setDescription("Blockchain (default: base)")
        .addChoices(
          { name: "Base", value: "base" },
          { name: "Ethereum", value: "ethereum" },
          { name: "Solana", value: "solana" },
          { name: "Arbitrum", value: "arbitrum" },
          { name: "Bitcoin", value: "bitcoin" }
        )
    ),

  new SlashCommandBuilder()
    .setName("stats")
    .setDescription("View your lifetime casino stats"),

  // --- Casino ---
  new SlashCommandBuilder()
    .setName("flip")
    .setDescription("Coin flip — 50/50, 1.96x payout")
    .addNumberOption((o) =>
      o.setName("amount").setDescription("Bet amount in USD").setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("choice")
        .setDescription("Heads or tails")
        .setRequired(true)
        .addChoices(
          { name: "Heads", value: "heads" },
          { name: "Tails", value: "tails" }
        )
    ),

  new SlashCommandBuilder()
    .setName("dice")
    .setDescription("Dice roll — pick over/under a target")
    .addNumberOption((o) =>
      o.setName("amount").setDescription("Bet amount in USD").setRequired(true)
    )
    .addNumberOption((o) =>
      o.setName("target").setDescription("Target number (1-99)").setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("condition")
        .setDescription("Over or under (default: over)")
        .addChoices(
          { name: "Over", value: "over" },
          { name: "Under", value: "under" }
        )
    ),

  new SlashCommandBuilder()
    .setName("roulette")
    .setDescription("European roulette")
    .addNumberOption((o) =>
      o.setName("amount").setDescription("Bet amount in USD").setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("bet_type")
        .setDescription("Bet type")
        .setRequired(true)
        .addChoices(
          { name: "Red", value: "red" },
          { name: "Black", value: "black" },
          { name: "Odd", value: "odd" },
          { name: "Even", value: "even" },
          { name: "Straight (pick a number)", value: "straight" }
        )
    )
    .addIntegerOption((o) =>
      o.setName("number").setDescription("Number for straight bet (0-36)")
    ),

  new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the top 10 casino players"),

  // --- Trading ---
  new SlashCommandBuilder()
    .setName("price")
    .setDescription("Get live price for a coin")
    .addStringOption((o) =>
      o.setName("coin").setDescription("Coin symbol (e.g. BTC, ETH, SOL)").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("long")
    .setDescription("Open a leveraged long position")
    .addStringOption((o) =>
      o.setName("coin").setDescription("Coin symbol").setRequired(true)
    )
    .addNumberOption((o) =>
      o.setName("size").setDescription("Position size in USD").setRequired(true)
    )
    .addNumberOption((o) =>
      o.setName("leverage").setDescription("Leverage (default: 5)")
    ),

  new SlashCommandBuilder()
    .setName("short")
    .setDescription("Open a leveraged short position")
    .addStringOption((o) =>
      o.setName("coin").setDescription("Coin symbol").setRequired(true)
    )
    .addNumberOption((o) =>
      o.setName("size").setDescription("Position size in USD").setRequired(true)
    )
    .addNumberOption((o) =>
      o.setName("leverage").setDescription("Leverage (default: 5)")
    ),

  new SlashCommandBuilder()
    .setName("positions")
    .setDescription("View your open trading positions"),

  new SlashCommandBuilder()
    .setName("close")
    .setDescription("Close a trading position")
    .addStringOption((o) =>
      o.setName("position_id").setDescription("Position ID to close").setRequired(true)
    ),

  // --- Referral ---
  new SlashCommandBuilder()
    .setName("referral")
    .setDescription("Get your referral code and share link"),

  new SlashCommandBuilder()
    .setName("referralstats")
    .setDescription("View your referral earnings"),
];

module.exports = { commands };
