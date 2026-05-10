/**
 * WhistleChain — Primitive visual effect components
 */

/**
 * Renders text with a CSS glitch animation defined in GlobalStyles.
 * @param {{ text: string }} props
 */
export function GlitchText({ text }) {
  return (
    <span className="glitch-text" data-text={text} style={{ position: "relative" }}>
      {text}
    </span>
  );
}

/**
 * Full-viewport CRT scanline overlay. Fixed position, pointer-events: none.
 */
export function ScanlineOverlay() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9999,
        background:
          "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.03) 2px,rgba(0,0,0,0.03) 4px)",
      }}
    />
  );
}
