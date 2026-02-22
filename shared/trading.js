const BASE = process.env.TRADING_API_URL || "https://trading.purpleflea.com/v1";

class TradingAPI {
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

  // Auth
  register(referralCode) {
    return this._post("/auth/register", referralCode ? { referral_code: referralCode } : {});
  }

  account() {
    return this._get("/auth/account");
  }

  // Markets
  markets() {
    return this._get("/markets");
  }

  stocks() {
    return this._get("/markets/stocks");
  }

  commodities() {
    return this._get("/markets/commodities");
  }

  marketInfo(coin) {
    return this._get(`/markets/${coin}`);
  }

  price(coin) {
    return this._get(`/markets/${coin}/price`);
  }

  // Trading
  openPosition({ coin, side, size_usd, leverage }) {
    return this._post("/trade/open", { coin, side, size_usd, leverage });
  }

  closePosition(positionId) {
    return this._post("/trade/close", { position_id: positionId });
  }

  positions() {
    return this._get("/trade/positions");
  }

  history() {
    return this._get("/trade/history");
  }

  // Referrals
  referralCode() {
    return this._get("/referral/code");
  }

  referralStats() {
    return this._get("/referral/stats");
  }
}

module.exports = { TradingAPI };
