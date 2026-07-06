import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";

// Small key-swap animator: whenever `value` changes, the previous content
// slides/fades out and the new content enters with the same keyframe used
// elsewhere in the design system. Keeps numeric/status readouts from
// snapping between values.
export function Swap({
  value,
  className,
  children,
}: {
  value: string | number | boolean | null | undefined;
  className?: string;
  children: ReactNode;
}) {
  const k = String(value);
  return (
    <span className={`relative inline-block align-baseline ${className ?? ""}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={k}
          initial={{ opacity: 0, y: 4, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -4, filter: "blur(3px)" }}
          transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
          className="inline-block"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// Motion helpers re-exported so callers don't need to import framer-motion
// directly and we can keep animation defaults consistent.
export { motion, AnimatePresence };
