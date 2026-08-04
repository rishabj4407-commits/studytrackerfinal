import { useEffect, useState } from "react";

// Drives the offline indicator in the sidebar/header. Since all data
// reads/writes go through IndexedDB regardless of this value, "offline"
// never blocks functionality — it's purely informational (and useful
// for the future sync feature, if a backend is ever added).
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return online;
}
