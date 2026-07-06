import { useEffect, useState } from "react";

export function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const shortTz = tz.split("/").pop()?.replace(/_/g, " ") ?? "LOCAL";
  if (!now) return <span className="label-tactical w-32 inline-block">--:--:--</span>;
  const time = now.toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return (
    <span className="label-tactical text-bone tabular-nums">
      {time}<span className="text-muted-foreground"> {shortTz}</span>
    </span>
  );
}
