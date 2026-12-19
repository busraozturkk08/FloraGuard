// Basit, süreli (TTL) bellek içi önbellek.
// Gereksinim 6.3: "Aynı bilgi tekrar tekrar istenmemeli (önbellek)".
// Süresi dolan kayıt okunduğunda silinir ve null döner.

class TtlCache {
  constructor(ttlMs) {
    this.ttlMs = ttlMs;
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value) {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}

module.exports = TtlCache;
