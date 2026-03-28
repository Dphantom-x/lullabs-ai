export default function BookCover({ book, onClick, index = 0, mode = 'bedtime' }) {
  const delay = Math.min(index * 0.06, 0.5);

  if (mode === 'practice') {
    return (
      <div
        className="book-cover practice-card"
        onClick={onClick}
        style={{ animationDelay: `${delay}s`, cursor: 'pointer' }}
      >
        <div style={{ position: 'relative' }}>
          <div
            className="cover-image"
            style={{
              backgroundImage: book.coverImage ? `url("${book.coverImage}")` : 'none',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              width: '100%',
              borderRadius: '12px',
              border: '3px solid #333',
              boxShadow: '0 4px 0 #333'
            }}
          ></div>
          {/* Small book icon badge from mockup */}
          <div style={{
            position: 'absolute',
            bottom: '8px',
            left: '8px',
            background: '#8A6F54',
            borderRadius: '6px',
            padding: '4px',
            border: '2px solid #333'
          }}>
            <span style={{ color: 'white', fontSize: '10px' }}>📖</span>
          </div>
        </div>
        <div style={{ 
          textAlign: 'center', 
          marginTop: '12px', 
          fontFamily: 'var(--font-heading)',
          fontWeight: '700',
          color: '#333'
        }}>
          {book.progress || '0% Read'}
        </div>
        {book.badge && <div className="badge">{book.badge}</div>}
      </div>
    );
  }

  // Bedtime mode
  return (
    <div
      className="book-cover"
      onClick={onClick}
      style={{ animationDelay: `${delay}s` }}
    >
      <div
        className="cover-image"
        style={{
          backgroundColor: book.coverColor || '#2D2B55',
          backgroundImage: book.coverImage ? `url("${book.coverImage}")` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        {!book.coverImage && (
          <span style={{ fontSize: '3.5rem' }}>{book.coverEmoji || '📖'}</span>
        )}
      </div>
      <div className="cover-info">
        <div className="cover-title">{book.title}</div>
        <div className="cover-meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{book.author || book.dateCreated}</span>
        </div>
      </div>
      {/* progress bar thin line at bottom */}
      <div style={{ height: '3px', background: 'rgba(255,255,255,0.1)', width: '100%', position: 'absolute', bottom: 0 }}>
        <div style={{ height: '100%', width: book.progress || '40%', background: 'var(--accent)' }}></div>
      </div>
      {book.badge && <div className="badge">{book.badge}</div>}
    </div>
  );
}
