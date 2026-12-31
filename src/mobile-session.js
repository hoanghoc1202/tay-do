// A WebKit process can be killed without firing an error or unload handler.
// Remember only the short transition into play, never the player's save data.
export function mobileSession(store, ios, requestedSafe = false) {
  const recovered = ios && store.get('ios-starting', false) === true;
  let armed = false, elapsed = 0;
  return {
    recovered,
    safe: requestedSafe || recovered,
    begin() {
      if (!ios) return;
      elapsed = 0; armed = true;
      store.set('ios-starting', true);
    },
    frame(dt) {
      if (!armed) return;
      elapsed += Math.max(0, Math.min(dt, .1));
      if (elapsed < 8) return;
      armed = false;
      store.set('ios-starting', false);
    }
  };
}
