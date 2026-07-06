// A single horizontal sweep that drifts down the screen occasionally.
// CRT refresh pulse. Pure CSS animation; restarted via key on focus.
export function DriftLine() {
  return <div className="drift-line" aria-hidden />;
}
