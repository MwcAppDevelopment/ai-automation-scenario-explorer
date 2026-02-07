import { useState, useRef, useEffect } from "react";

export default function Tooltip({ text, children }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);

  useEffect(() => {
    if (show && triggerRef.current && tooltipRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const tt = tooltipRef.current.getBoundingClientRect();

      // Position above by default, shift right if it would go off-screen
      let left = rect.left + rect.width / 2 - tt.width / 2;
      let top = rect.top - tt.height - 6;

      // Keep within viewport
      if (left < 8) left = 8;
      if (left + tt.width > window.innerWidth - 8) left = window.innerWidth - tt.width - 8;
      if (top < 8) top = rect.bottom + 6; // flip below if no room above

      setPos({ top, left });
    }
  }, [show]);

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
      >
        {children}
      </span>
      {show && (
        <div
          ref={tooltipRef}
          className="fixed z-50 px-3 py-2 text-xs leading-relaxed text-slate-200 bg-slate-800 border border-slate-600 rounded-lg shadow-xl max-w-64 pointer-events-none"
          style={{ top: pos.top, left: pos.left }}
        >
          {text}
        </div>
      )}
    </>
  );
}
