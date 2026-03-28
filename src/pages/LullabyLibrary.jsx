import { useNavigate } from 'react-router-dom';
import BookCover from '../components/BookCover';
import { fakeBedtimeBooks } from '../data/fakeBooks';
import { demoBedtimeStory } from '../data/demo';

export default function LullabyLibrary() {
  const navigate = useNavigate();

  const handleNewStory = () => {
    navigate('/app/create');
  };

  const handleOpenStory = (bookId) => {
    if (bookId === demoBedtimeStory.id) {
      navigate(`/app/read/${bookId}`);
    } else {
      // Fake books: also open the demo story for show
      navigate(`/app/read/${demoBedtimeStory.id}`);
    }
  };

  return (
    <div className="library-bg bedtime-container">
      <div className="book-grid bedtime-grid">
        <div className="new-story-card" onClick={handleNewStory}>
          <div className="plus-icon">+</div>
          <span>Add New</span>
        </div>

        {/* Fake book covers for visual density matching the mockup */}
        {fakeBedtimeBooks.map((book, i) => (
          <BookCover
            key={book.id}
            book={book}
            onClick={() => handleOpenStory(book.id)}
            index={i + 1}
            mode="bedtime"
          />
        ))}
      </div>
      
      {/* Bottom Nav specifically for bedtime mode matching the mockup */}
      <div className="bedtime-bottom-nav">
        <div className="nav-icon" onClick={() => navigate('/app/dashboard')} style={{ cursor: 'pointer' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        </div>
        <div className="nav-icon active">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
        </div>
        <div className="nav-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        </div>
        <div className="nav-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
        </div>
      </div>
    </div>
  );
}
