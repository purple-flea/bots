/**
 * Shared formatting helpers for bot messages.
 */
const fmt = {
  usd(amount) {
    return `$${Number(amount).toFixed(2)}`;
  },

  pnl(amount) {
    const n = Number(amount);
    const sign = n >= 0 ? "+" : "";
    return `${sign}${fmt.usd(n)}`;
  },

  percent(value) {
    return `${(Number(value) * 100).toFixed(1)}%`;
  },

  truncAddr(addr, chars = 6) {
    if (!addr) return "N/A";
    return `${addr.slice(0, chars)}...${addr.slice(-4)}`;
  },

  gameResult(result) {
    if (!result) return "";
    const won = result.won || result.win;
    const emoji = won ? "\u2705" : "\u274C";
    const payout = result.payout != null ? ` | Payout: ${fmt.usd(result.payout)}` : "";
    return `${emoji} ${won ? "WIN" : "LOSS"}${payout}`;
  },

  position(pos) {
    const side = (pos.side || "").toUpperCase();
    const pnl = pos.unrealized_pnl != null ? pos.unrealized_pnl : pos.unrealizedPnl;
    return [
      `${side} ${pos.coin || pos.marketId || "?"} @ ${pos.leverage || "?"}x`,
      `Size: ${fmt.usd(pos.size_usd || pos.size)}`,
      `Entry: ${fmt.usd(pos.entry_price || pos.entryPrice)}`,
      pnl != null ? `P&L: ${fmt.pnl(pnl)}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  },
};

module.exports = { fmt };
