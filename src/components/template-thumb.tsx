// Small drawings of the six store designs, so owners can see what they are choosing.
type Look = { bg: string; ink: string; surface: string };
const LOOK: Record<string, Look> = {
  MARKET: { bg: "#ffffff", ink: "#14201a", surface: "#e6efe9" },
  FASHION: { bg: "#ffffff", ink: "#17151a", surface: "#ecebee" },
  COUNTER: { bg: "#f5f5f3", ink: "#1a1a18", surface: "#ffffff" },
  GADGETS: { bg: "#f4f6f8", ink: "#101820", surface: "#ffffff" },
  BEAUTY: { bg: "#ffffff", ink: "#241a1d", surface: "#f5eff0" },
  HOME: { bg: "#ffffff", ink: "#1e211c", surface: "#eef0ea" },
};

const bar = (w: string, c: string, h = 3): React.CSSProperties => ({ width: w, height: h, background: c, borderRadius: 2 });

export function TemplateThumb({ id, accent }: { id: string; accent: string }) {
  const l = LOOK[id] ?? LOOK.MARKET;
  const card = (r: number, ratio: string, key: number, shadow = false) => (
    <div key={key} style={{ flex: 1, minWidth: 0 }}>
      <div style={{ background: shadow ? "#fff" : l.surface, aspectRatio: ratio, borderRadius: r, border: shadow ? "1px solid #dde" : undefined }} />
      <div style={{ ...bar("70%", l.ink, 2), marginTop: 3, opacity: 0.7 }} />
      <div style={{ ...bar("40%", accent, 2), marginTop: 2 }} />
    </div>
  );
  const frame: React.CSSProperties = { background: l.bg, aspectRatio: "4 / 3", borderRadius: 8, overflow: "hidden", display: "flex", flexDirection: "column", border: "1px solid rgba(0,0,0,.12)" };

  if (id === "FASHION") return (
    <div style={frame} aria-hidden>
      <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 6px" }}>
        <div style={bar("22%", l.ink, 4)} /><div style={{ flex: 1, height: 7, borderRadius: 9, background: l.surface }} />
      </div>
      <div style={{ display: "flex", margin: "0 6px", borderRadius: 9, overflow: "hidden", height: "34%" }}>
        <div style={{ flex: 1, background: accent, padding: 5 }}><div style={bar("70%", "#fff", 3)} /><div style={{ ...bar("45%", "#fff", 2), marginTop: 3, opacity: 0.7 }} /></div>
        <div style={{ flex: 1, background: l.surface }} />
      </div>
      <div style={{ display: "flex", gap: 5, padding: "6px" }}>{[0, 1, 2].map(i => card(5, "4 / 5", i))}</div>
    </div>
  );
  if (id === "COUNTER") return (
    <div style={frame} aria-hidden>
      <div style={{ background: accent, padding: "6px", display: "flex", alignItems: "center", gap: 5 }}>
        <div style={{ width: 12, height: 12, borderRadius: 9, background: "#fff" }} />
        <div><div style={bar("34px", "#fff", 4)} /><div style={{ ...bar("26px", "#fff", 2), marginTop: 2, opacity: 0.7 }} /></div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 5, background: "#fff", borderRadius: 6, padding: 3 }}>
            <div style={{ width: 14, height: 14, borderRadius: 4, background: l.bg, border: "1px solid #e4e4e0" }} />
            <div style={{ flex: 1 }}><div style={bar("60%", l.ink, 2)} /><div style={{ ...bar("30%", accent, 2), marginTop: 2 }} /></div>
            <div style={{ width: 16, height: 8, borderRadius: 4, border: `1px solid ${accent}` }} />
          </div>
        ))}
      </div>
    </div>
  );
  if (id === "GADGETS") return (
    <div style={frame} aria-hidden>
      <div style={{ background: l.ink, padding: "6px", display: "flex", alignItems: "center", gap: 5 }}>
        <div style={bar("20%", "#fff", 4)} /><div style={{ flex: 1, height: 7, borderRadius: 3, background: "rgba(255,255,255,.18)" }} />
      </div>
      <div style={{ margin: 6, borderRadius: 5, background: l.ink, height: "28%", borderBottom: `3px solid ${accent}`, padding: 5 }}><div style={bar("55%", "#fff", 3)} /></div>
      <div style={{ display: "flex", gap: 5, padding: "0 6px" }}>{[0, 1, 2].map(i => card(3, "1 / 1", i, true))}</div>
    </div>
  );
  if (id === "BEAUTY") return (
    <div style={frame} aria-hidden>
      <div style={{ margin: "5px 6px 0", background: l.surface, borderRadius: 9, padding: "4px 7px", display: "flex", alignItems: "center", gap: 4 }}>
        <div style={bar("20%", accent, 4)} /><div style={{ flex: 1, height: 6, borderRadius: 9, background: "#fff" }} />
      </div>
      <div style={{ margin: "5px 6px 0", borderRadius: 12, background: l.surface, height: "26%", padding: 6 }}><div style={bar("60%", l.ink, 3)} /><div style={{ width: 24, height: 7, borderRadius: 9, background: accent, marginTop: 4 }} /></div>
      <div style={{ display: "flex", justifyContent: "center", gap: 6, padding: "6px 0 3px" }}>{[0, 1, 2, 3].map(i => <div key={i} style={{ width: 11, height: 11, borderRadius: 9, background: i === 0 ? accent : l.surface }} />)}</div>
      <div style={{ display: "flex", gap: 5, padding: "0 6px" }}>{[0, 1, 2].map(i => card(9, "1 / 1", i))}</div>
    </div>
  );
  if (id === "HOME") return (
    <div style={frame} aria-hidden>
      <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 6px", borderBottom: "1px solid #dcdfd6" }}>
        <div style={bar("24%", l.ink, 4)} /><div style={{ flex: 1, height: 6, borderRadius: 2, border: "1px solid #c8ccbf" }} />
      </div>
      <div style={{ display: "flex", margin: 6, borderRadius: 3, overflow: "hidden", background: l.surface, height: "32%" }}>
        <div style={{ flex: 1, padding: 5 }}><div style={bar("70%", l.ink, 3)} /><div style={{ width: 22, height: 7, background: accent, marginTop: 4, borderRadius: 2 }} /></div>
        <div style={{ flex: 1.2, background: "#cfd4c4" }} />
      </div>
      <div style={{ display: "flex", gap: 6, padding: "0 6px" }}>{[0, 1].map(i => card(3, "4 / 3", i))}</div>
    </div>
  );
  return (
    <div style={frame} aria-hidden>
      <div style={{ background: "#0b3d26", height: 5 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 6px" }}>
        <div style={bar("22%", accent, 4)} /><div style={{ flex: 1, height: 6, borderRadius: 3, border: "1px solid #ccd" }} /><div style={{ width: 12, height: 6, borderRadius: 3, background: accent }} />
      </div>
      <div style={{ display: "flex", gap: 6, padding: "0 6px", flex: 1 }}>
        <div style={{ width: "22%", display: "flex", flexDirection: "column", gap: 4, paddingTop: 2 }}>
          <div style={{ height: 6, borderRadius: 3, background: accent }} />{[0, 1, 2].map(i => <div key={i} style={bar("85%", "#cfd8d2", 3)} />)}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ background: accent, borderRadius: 7, height: 22, padding: 4 }}><div style={bar("50%", "#fff", 3)} /></div>
          <div style={{ display: "flex", gap: 4, marginTop: 5 }}>{[0, 1, 2].map(i => card(4, "1 / 1", i))}</div>
        </div>
      </div>
    </div>
  );
}
