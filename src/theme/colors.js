// "Light Line": a training club after dark. Graphite and perforated steel (dark), polished
// concrete and brushed aluminium (light). Colour only ever means something:
//   line   = action / now (infrared)      cold   = recovery / rest
//   lit    = done (white light)           record = personal records (gold)
//   danger = destructive only
// Text tokens are contrast-checked against `panel` and `ground` (>= 4.5:1).
export const palettes = {
  dark: {
    ground: "#111316",
    panel: "#1A1D21",
    raised: "#24282D",
    seam: "#2E3338",
    perf: "#0B0D0F",
    ink: "#F3F4F5",
    ink2: "#A1A8B0",
    ink3: "#858C93",
    line: "#FF5A36",
    lineText: "#FF6A49",
    onLine: "#111316",
    cold: "#8FD3FF",
    coldText: "#8FD3FF",
    onCold: "#0B1A24",
    lit: "#F3F4F5",
    onLit: "#111316",
    record: "#FFCB47",
    recordText: "#FFCB47",
    onRecord: "#1A1404",
    danger: "#FF6B78",
  },
  light: {
    ground: "#E4E5E2",
    panel: "#F7F7F5",
    raised: "#EBECE9",
    seam: "#D2D4D0",
    perf: "#D8D9D5",
    ink: "#141619",
    ink2: "#4A5057",
    ink3: "#687077",
    line: "#D93C17",
    lineText: "#B8320F",
    onLine: "#FFFFFF",
    cold: "#1C6FA3",
    coldText: "#1C6FA3",
    onCold: "#FFFFFF",
    lit: "#1B1E22",
    onLit: "#F7F7F5",
    record: "#F2B630",
    recordText: "#8A6100",
    onRecord: "#1A1404",
    danger: "#C21F35",
  },
};
