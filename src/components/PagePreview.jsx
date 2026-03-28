// PagePreview — Thumbnail preview of a composed storybook page
// Shows illustration + text in the correct layout position so you can verify
// text placement without navigating through the full reader.

export default function PagePreview({ page, illustrationUrl, index, onClick }) {
  const layout = page.layout || 'fullBleedOverlay';
  const hasImage = !!illustrationUrl;
  const bgImage = hasImage ? illustrationUrl : null;
  const placeholderBg = 'linear-gradient(135deg, #1A2240, #2D2B55)';

  const containerStyle = {
    flex: '0 0 180px',
    height: 240,
    borderRadius: 10,
    overflow: 'hidden',
    cursor: 'pointer',
    position: 'relative',
    border: '1px solid rgba(255,248,231,0.15)',
    transition: 'transform 0.2s ease',
  };

  const labelStyle = {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    background: 'rgba(0,0,0,0.7)',
    color: '#7A7462',
    fontSize: '0.6rem',
    padding: '3px 6px',
    textAlign: 'center',
    fontFamily: "'Nunito', sans-serif"
  };

  // ===== fullBleedOverlay =====
  if (layout === 'fullBleedOverlay') {
    const pos = page.textPosition || 'bottomLeft';
    const posStyles = {
      topLeft: { top: 8, left: 8 },
      topRight: { top: 8, right: 8, textAlign: 'right' },
      bottomLeft: { bottom: 24, left: 8 },
      bottomRight: { bottom: 24, right: 8, textAlign: 'right' },
      center: { top: '40%', left: 8, right: 8, textAlign: 'center' }
    };
    return (
      <div style={containerStyle} onClick={() => onClick?.(index)}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: bgImage ? `url("${bgImage}")` : 'none',
          backgroundSize: 'cover', backgroundPosition: 'center',
          background: bgImage ? undefined : placeholderBg,
        }} />
        {page.text && (
          <div style={{
            position: 'absolute',
            maxWidth: '80%',
            padding: '4px 6px',
            fontSize: '0.55rem',
            lineHeight: 1.3,
            color: page.textColor || '#FFF8E7',
            fontFamily: "'Lora', serif",
            background: 'rgba(0,0,0,0.3)',
            borderRadius: 4,
            ...posStyles[pos]
          }}>
            {page.text}
          </div>
        )}
        <div style={labelStyle}>P{index + 1} · {layout}</div>
      </div>
    );
  }

  // ===== vignetteCaption =====
  if (layout === 'vignetteCaption') {
    return (
      <div style={{ ...containerStyle, background: '#FFF8E7', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 8 }} onClick={() => onClick?.(index)}>
        <div style={{
          width: '70%', aspectRatio: '3/4', borderRadius: 8,
          backgroundImage: bgImage ? `url("${bgImage}")` : 'none',
          backgroundSize: 'cover', backgroundPosition: 'center',
          background: bgImage ? undefined : '#E8DCC8',
          marginBottom: 6
        }} />
        {page.text && (
          <div style={{ fontSize: '0.5rem', color: '#2D2B55', textAlign: 'center', fontFamily: "'Lora', serif", lineHeight: 1.3, padding: '0 4px' }}>
            {page.text}
          </div>
        )}
        <div style={labelStyle}>P{index + 1} · {layout}</div>
      </div>
    );
  }

  // ===== fullBleedNoText =====
  if (layout === 'fullBleedNoText') {
    return (
      <div style={containerStyle} onClick={() => onClick?.(index)}>
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: bgImage ? `url("${bgImage}")` : 'none',
          backgroundSize: 'cover', backgroundPosition: 'center',
          background: bgImage ? undefined : placeholderBg,
        }} />
        <div style={labelStyle}>P{index + 1} · {layout}</div>
      </div>
    );
  }

  // ===== minimalText =====
  return (
    <div style={{ ...containerStyle, background: '#FFF8E7', display: 'flex', alignItems: 'flex-end', padding: 12 }} onClick={() => onClick?.(index)}>
      {page.text && (
        <div style={{ fontSize: '0.6rem', color: '#2D2B55', fontStyle: 'italic', fontFamily: "'Lora', serif", lineHeight: 1.4 }}>
          {page.text}
        </div>
      )}
      <div style={labelStyle}>P{index + 1} · {layout}</div>
    </div>
  );
}

// ===== Full-screen overlay for viewing a single page =====
export function PagePreviewFullscreen({ page, illustrationUrl, onClose }) {
  const layout = page.layout || 'fullBleedOverlay';
  const hasImage = !!illustrationUrl;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        background: 'rgba(0,0,0,0.9)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', padding: 20
      }}
    >
      <div style={{
        width: '100%', maxWidth: 500, aspectRatio: '3/4',
        borderRadius: 16, overflow: 'hidden', position: 'relative',
        background: layout === 'vignetteCaption' || layout === 'minimalText' ? '#FFF8E7' : '#1A2240'
      }} onClick={e => e.stopPropagation()}>

        {(layout === 'fullBleedOverlay' || layout === 'fullBleedNoText') && hasImage && (
          <img src={illustrationUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        )}

        {layout === 'vignetteCaption' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 30 }}>
            {hasImage && <img src={illustrationUrl} alt="" style={{ width: '65%', borderRadius: 16, marginBottom: 20 }} />}
            {page.text && <div style={{ fontFamily: "'Lora', serif", fontSize: '1.3rem', color: '#2D2B55', textAlign: 'center', lineHeight: 1.6 }}>{page.text}</div>}
          </div>
        )}

        {layout === 'fullBleedOverlay' && page.text && (
          <div style={{
            position: 'absolute',
            [page.textPosition?.includes('top') ? 'top' : 'bottom']: 30,
            [page.textPosition?.includes('Right') ? 'right' : 'left']: 20,
            maxWidth: '60%', padding: '12px 16px',
            background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)', borderRadius: 10,
            fontFamily: "'Lora', serif", fontSize: '1.1rem', lineHeight: 1.5,
            color: page.textColor || '#FFF8E7',
            textAlign: page.textPosition?.includes('Right') ? 'right' : 'left'
          }}>{page.text}</div>
        )}

        {layout === 'minimalText' && page.text && (
          <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%', padding: 40 }}>
            <div style={{ fontFamily: "'Lora', serif", fontSize: '1.5rem', color: '#2D2B55', fontStyle: 'italic', lineHeight: 1.6 }}>{page.text}</div>
          </div>
        )}

        <button onClick={onClose} style={{
          position: 'absolute', top: 12, right: 12,
          background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none',
          width: 32, height: 32, borderRadius: '50%', fontSize: '1rem', cursor: 'pointer'
        }}>×</button>
      </div>
    </div>
  );
}
