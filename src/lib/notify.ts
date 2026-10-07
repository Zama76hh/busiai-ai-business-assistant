export function canNotify() {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function askNotifyPermission() {
  if (!canNotify()) return "unsupported" as const;
  return await Notification.requestPermission();
}

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.4);
  } catch {
    /* ignore */
  }
}

export function notify(title: string, body: string) {
  beep();
  if (!canNotify() || Notification.permission !== "granted") return;
  try {
    const n = new Notification(title, { body, tag: "busiai-msg" });
    n.onclick = () => { window.focus(); n.close(); };
  } catch {
    /* some phones only allow notifications from installed apps */
  }
}
