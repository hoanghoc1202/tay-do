// Only the pilot advances a plane. Remember its last parking place for late joiners.
const count = 3, leaseMs = 20000;
export const planeStand = ride => /^airplane[0-2]$/.test(ride?.[0]) ? Number(ride[0].at(-1)) : null;
const reserve = `
  local owner = redis.call('HGET', KEYS[1], 'pilot')
  if owner and owner ~= ARGV[1] and tonumber(redis.call('HGET', KEYS[1], 'until')) > tonumber(ARGV[2]) then return 0 end
  redis.call('HSET', KEYS[1], 'pilot', ARGV[1], 'until', ARGV[3])
  return 1`;
const release = `
  if redis.call('HGET', KEYS[1], 'pilot') ~= ARGV[1] then return 0 end
  redis.call('HDEL', KEYS[1], 'pilot', 'until')
  redis.call('HSET', KEYS[1], 'park', ARGV[2])
  return 1`;

export class Airframes {
  constructor(room, redis) {
    this.room = room;
    this.redis = redis;
    this.slots = Array.from({ length: count }, () => ({ park: null }));
  }
  key(i) { return this.room + ':plane:' + i; }
  async parked() {
    const db = this.redis();
    return db ? Promise.all(this.slots.map(async (_, i) => JSON.parse(await db.hGet(this.key(i), 'park'))))
      : this.slots.map(slot => slot.park);
  }
  async claim(i, pilot, now) {
    const db = this.redis();
    if (db) return !!await db.eval(reserve, { keys: [this.key(i)], arguments: [pilot, String(now), String(now + leaseMs)] });
    const s = this.slots[i];
    if (s.pilot && s.pilot !== pilot && s.until > now) return false;
    s.pilot = pilot;
    s.until = now + leaseMs;
    return true;
  }
  async release(i, pilot, park) {
    const db = this.redis();
    if (db) return !!await db.eval(release, { keys: [this.key(i)], arguments: [pilot, JSON.stringify(park)] });
    const s = this.slots[i];
    if (s.pilot !== pilot) return false;
    s.park = park;
    s.pilot = null;
    return true;
  }
}
