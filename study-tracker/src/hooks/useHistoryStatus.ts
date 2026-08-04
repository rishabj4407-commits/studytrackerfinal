import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";

export function useHistoryStatus() {
  const settings = useLiveQuery(() => db.settings.get("app-settings"), []);
  const latestEntry = useLiveQuery(() => db.commandHistory.orderBy("seq").last(), []);

  const cursor = settings?.historyCursorSeq ?? 0;
  const canUndo = cursor > 0;
  const canRedo = !!latestEntry?.seq && latestEntry.seq > cursor;

  return { canUndo, canRedo, cursor };
}
