import { Pause, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useTimerStore } from "@/store/useTimerStore";

const PRESETS = [25, 45, 60];

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function StudyTimer() {
  const { totalSeconds, remainingSeconds, running, start, pause, resume, reset } = useTimerStore();

  const hasSession = totalSeconds > 0;
  const percentDone = hasSession ? 1 - remainingSeconds / totalSeconds : 0;
  const r = 44;
  const circumference = 2 * Math.PI * r;

  function handleStart(minutes: number) {
    start(minutes, () => {
      toast.success("Focus session complete — nice work.");
    });
  }

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="relative flex h-28 w-28 items-center justify-center">
        <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
          {hasSession && (
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#F5A623"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - percentDone)}
              style={{ transition: "stroke-dashoffset 1s linear" }}
            />
          )}
        </svg>
        <span className="absolute font-mono text-lg font-semibold text-text-primary">
          {hasSession ? formatTime(remainingSeconds) : "--:--"}
        </span>
      </div>

      {!hasSession ? (
        <div className="flex flex-wrap justify-center gap-2">
          {PRESETS.map((m) => (
            <Button key={m} variant="secondary" size="sm" onClick={() => handleStart(m)}>
              {m}m
            </Button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="icon"
            onClick={running ? pause : resume}
            aria-label={running ? "Pause" : "Resume"}
            disabled={remainingSeconds === 0}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={reset} aria-label="Reset timer">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
