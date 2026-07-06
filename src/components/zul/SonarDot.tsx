type Status = "live" | "dead";

export function SonarDot({ status, size = 6 }: { status: Status; size?: number }) {
  const color = status === "live" ? "text-phosphor" : "text-blood";
  return (
    <span className={`relative inline-flex items-center justify-center ${color}`} style={{ width: size, height: size }}>
      <span className="block rounded-full bg-current breathe" style={{ width: size, height: size }} />
      {status === "live" && <span className="sonar-ring" />}
    </span>
  );
}
