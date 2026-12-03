import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const WIDTH = 264;

// Rendered in a portal so scrolling tables and cards with overflow can't clip it.
export default function InfoTip({ text, label = "What does this mean?" }) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  const id = useId();

  const show = () => {
    const r = ref.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left + r.width / 2 - WIDTH / 2), window.innerWidth - WIDTH - 8);
    const above = r.top > 160;
    setPos({ left, top: above ? r.top - 8 : r.bottom + 8, above });
  };
  const hide = () => setPos(null);

  useEffect(() => {
    if (!pos) return;
    const onKey = (e) => e.key === "Escape" && hide();
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
      window.removeEventListener("keydown", onKey);
    };
  }, [pos]);

  return (
    <>
      <button type="button" ref={ref} className="info-tip" aria-label={label} aria-describedby={pos ? id : undefined}
        onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); show(); }}>
        i
      </button>
      {pos && createPortal(
        <div id={id} role="tooltip" className={`info-tip-pop ${pos.above ? "above" : ""}`}
          style={{ left: pos.left, top: pos.top, width: WIDTH }}>
          {text}
        </div>,
        document.body,
      )}
    </>
  );
}
