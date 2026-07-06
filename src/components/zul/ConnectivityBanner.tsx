import { useEffect, useState } from "react";
import { subscribeConn } from "../../lib/connectivity";

export function ConnectivityBanner() {
  const [online, setOnline] = useState(true);
  useEffect(() => subscribeConn(setOnline), []);
  if (online) return null;
  return (
    <div className="relative z-30 border-b border-rust/40 bg-rust/10 px-4 py-1.5 text-center label-tactical text-rust">
      ● backend unreachable — showing cached data
    </div>
  );
}
