// ═══════════════════════════════════════════════════════════════
// network.js — Online/offline detection (native + web)
// ═══════════════════════════════════════════════════════════════
import { Capacitor } from "@capacitor/core";

const isNative = Capacitor.isNativePlatform();

export async function getNetworkStatus() {
  if (isNative) {
    const { Network } = await import("@capacitor/network");
    const status = await Network.getStatus();
    return status.connected;
  }
  return navigator.onLine;
}

export function watchNetworkStatus(onChange) {
  if (isNative) {
    let handle;
    import("@capacitor/network").then(({ Network }) => {
      Network.addListener("networkStatusChange", (status) => onChange(status.connected));
      handle = Network;
    });
    return () => { /* Capacitor cleans up listeners on app destroy */ };
  } else {
    const on = () => onChange(true);
    const off = () => onChange(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }
}
