// ═══════════════════════════════════════════════════════════════
// alarms.js — REAL offline medicine alarms
//
// On native Android (Capacitor build): uses @capacitor/local-notifications
// which registers with Android's AlarmManager. This fires even when:
//   - The app is fully closed
//   - The phone has no internet connection
//   - The phone screen is off / locked
// This is what PWA / TWA wrappers (like PWABuilder) CANNOT do.
//
// On web/PWA (browser, not installed as native app): falls back to
// a JS timer + Web Notification API — works without internet, but
// only while the browser tab/app is open and not suspended.
// ═══════════════════════════════════════════════════════════════
import { Capacitor } from "@capacitor/core";

const isNative = Capacitor.isNativePlatform();

// Convert any string ID into a stable 32-bit positive integer
// (Local Notifications requires numeric IDs)
function hashId(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 2147483647;
}

export async function requestAlarmPermission() {
  if (isNative) {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const result = await LocalNotifications.requestPermissions();
    return result.display === "granted";
  } else {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission !== "denied") {
      const perm = await Notification.requestPermission();
      return perm === "granted";
    }
    return false;
  }
}

export async function checkAlarmPermission() {
  if (isNative) {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const result = await LocalNotifications.checkPermissions();
    return result.display;
  }
  if (!("Notification" in window)) return "unsupported";
  return Notification.permission;
}

// 12hr -> 24hr conversion
function to24h(hour12, ampm) {
  let h = parseInt(hour12, 10);
  if (ampm === "AM") { if (h === 12) h = 0; }
  else { if (h !== 12) h += 12; }
  return h;
}

// Schedule (or reschedule) a daily repeating native alarm for one medicine
export async function scheduleMedAlarm(med) {
  if (!med.reminderEnabled) return;
  const id = hashId(med.id);
  const hour = to24h(med.reminderHour, med.reminderAmPm);
  const minute = parseInt(med.reminderMin, 10);

  if (isNative) {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    // Cancel any existing alarm with this ID first (so edits update cleanly)
    await LocalNotifications.cancel({ notifications: [{ id }] });
    await LocalNotifications.schedule({
      notifications: [{
        id,
        title: "💊 Medicine Reminder — Life Care",
        body: `Time to take ${med.name} (${med.dose}) — ${med.foodTiming}`,
        schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
        sound: undefined,
        smallIcon: "ic_stat_icon",
        channelId: "medicine-reminders",
      }],
    });
  }
  // Web fallback handled by the polling checker in App.jsx (checkWebAlarms)
}

export async function cancelMedAlarm(medId) {
  if (!isNative) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.cancel({ notifications: [{ id: hashId(medId) }] });
}

// Re-sync ALL active medicine alarms (call on app start, and whenever the list changes)
export async function syncAllAlarms(medicines) {
  if (!isNative) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  // Cancel everything first to avoid stale duplicates
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length > 0) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
  }
  // Re-schedule all active, reminder-enabled medicines
  const active = medicines.filter(m => m.status === "active" && m.reminderEnabled);
  for (const med of active) {
    await scheduleMedAlarm(med);
  }
}

export async function createNotificationChannel() {
  if (!isNative) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.createChannel({
    id: "medicine-reminders",
    name: "Medicine Reminders",
    description: "Daily medicine alarm notifications",
    importance: 5, // MAX importance — heads-up + sound, shows even when locked
    visibility: 1,
    vibration: true,
  });
}

// ── Web-only fallback: best-effort alarm while the PWA tab/app is open ──
export function fireWebNotification(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    try { new Notification(title, { body, icon: "/icons/icon-192x192.png" }); }
    catch (e) { alert(`🔔 ${title}\n${body}`); }
  } else {
    alert(`🔔 ${title}\n${body}`);
  }
}

export function startWebAlarmPoller(getMedicines) {
  if (isNative) return () => {}; // native handles this via OS, no JS polling needed
  return setInterval(() => {
    const now = new Date();
    const h24 = now.getHours(), min = now.getMinutes();
    const ampm = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 > 12 ? h24 - 12 : h24 === 0 ? 12 : h24;
    const minStr = String(min).padStart(2, "0");
    getMedicines().filter(m => m.status === "active" && m.reminderEnabled).forEach(med => {
      if (parseInt(med.reminderHour) === h12 && med.reminderMin === minStr && med.reminderAmPm === ampm) {
        fireWebNotification("💊 Medicine Reminder — Life Care", `Time to take ${med.name} (${med.dose}) — ${med.foodTiming}`);
      }
    });
  }, 30000);
}

export { isNative };
