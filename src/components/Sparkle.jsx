import { useId } from "react";

export default function Sparkle({ size = 16, white = false }) {
  const id = useId();
  const fill = white ? "#fff" : `url(#${id})`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      {!white && (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e2b56" />
            <stop offset="100%" stopColor="#0f766e" />
          </linearGradient>
        </defs>
      )}
      <path fill={fill} d="M10 3c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7z" />
      <path fill={fill} d="M18 14.5c.25 1.9 1.1 2.75 3 3-1.9.25-2.75 1.1-3 3-.25-1.9-1.1-2.75-3-3 1.9-.25 2.75-1.1 3-3z" />
    </svg>
  );
}
