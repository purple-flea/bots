const BASE = process.env.CASINO_API_URL || "https://api.purpleflea.com/api/v1";

class CasinoAPI {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
  }

  async _get(path) {
    const res = await fetch(`${BASE}${path}`, { headers: this.headers });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || body.message || `API error ${res.status}`);
    }
    return res.json();
  }

  async _post(path, body = {}) {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || data.message || `API error ${res.status}`);
    }
    return res.json();
  }

  // Auth & Account
  register(referralCode) {
    return this._post("/auth/register", referralCode ? { referral_code: referralCode } : {});
  }

  balance() {
    return this._get("/auth/balance");
  }

  depositAddress(chain = "base") {
    return this._post("/auth/deposit-address", { chain });
  }

  supportedChains() {
    return this._get("/auth/supported-chains");
  }

  deposits() {
    return this._get("/auth/deposits");
  }

  withdrawals() {
    return this._get("/auth/withdrawals");
  }

  ledger() {
    return this._get("/auth/ledger");
  }

  // Games
  listGames() {
    return this._get("/games");
  }

  coinFlip(amount, choice) {
    return this._post("/games/coin-flip", { amount, choice });
  }

  dice(amount, target, condition = "over") {
    return this._post("/games/dice", { amount, target, condition });
  }

  roulette(amount, bet_type, number) {
    const body = { amount, bet_type };
    if (number !== undefined) body.number = number;
    return this._post("/games/roulette", body);
  }

  multiplier(amount, cashout_at) {
    return this._post("/games/multiplier", { amount, cashout_at });
  }

  // Stats
  myStats() {
    return this._get("/stats/me");
  }

  sessionStats() {
    return this._get("/stats/session");
  }

  leaderboard() {
    return this._get("/stats/leaderboard");
  }

  // Referrals
  referralCode() {
    return this._get("/auth/referral/code");
  }

  referralStats() {
    return this._get("/auth/referral/stats");
  }

  // Kelly Criterion
  kellyOptimal(game, params) {
    return this._post("/kelly/optimal", { game, ...params });
  }

  kellyLimits() {
    return this._get("/kelly/limits");
  }

  // Fairness
  verifySeedHash() {
    return this._get("/fairness/seed-hash");
  }

  verifyBet(betId) {
    return this._post("/fairness/verify", { bet_id: betId });
  }
}

module.exports = { CasinoAPI };
