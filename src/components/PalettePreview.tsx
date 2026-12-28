// Development-only preview of the colour palette, so it can be judged on screen.
const swatches = [
  ['Indigo (trust)', '#1E1B4B'],
  ['Teal, buttons', '#0F766E'],
  ['Teal, highlights', '#14B8A6'],
  ['Coral (fun)', '#FF7A59'],
  ['Paper', '#FAF8F5'],
];

export function PalettePreview() {
  return (
    <section style={{ marginTop: 48 }}>
      <h2 style={{ fontSize: 16, color: 'var(--ink-soft)' }}>Palette preview (only shown while developing)</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {swatches.map(([name, hex]) => (
          <div key={hex} style={{ width: 120 }}>
            <div style={{ height: 56, borderRadius: 12, background: hex, border: '1px solid var(--line)' }} />
            <div style={{ fontSize: 12, marginTop: 4 }}>{name}<br /><code>{hex}</code></div>
          </div>
        ))}
      </div>
      <div
        style={{
          marginTop: 20, background: 'var(--indigo-950)', color: '#fff', borderRadius: 20,
          padding: '32px 24px', maxWidth: 320, aspectRatio: '9 / 16', display: 'flex',
          flexDirection: 'column', justifyContent: 'center',
        }}
      >
        <div style={{ color: 'var(--teal-300)', fontSize: 13, fontWeight: 600, letterSpacing: '.08em' }}>
          STORY CARD SAMPLE
        </div>
        <div style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.15, margin: '10px 0' }}>
          You're a <span style={{ color: 'var(--coral-500)' }}>3 AM Thinker</span>.
        </div>
        <div style={{ color: 'var(--indigo-100)', fontSize: 15 }}>
          62% of your messages were sent after midnight.
        </div>
      </div>
    </section>
  );
}
