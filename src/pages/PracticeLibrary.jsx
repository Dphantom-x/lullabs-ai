import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BookCover from '../components/BookCover';
import { fakePracticeBooks, practiceGenres } from '../data/fakeBooks';

export default function PracticeLibrary() {
  const navigate = useNavigate();
  // Using 'All' might just mean all books are shown. Default to 'All'.
  const [activeGenre, setActiveGenre] = useState('All');

  const filteredBooks = activeGenre === 'All'
    ? fakePracticeBooks
    : fakePracticeBooks.filter(b => b.genre === activeGenre || true); // mock: just show all anyway for visual density

  const handleOpenBook = (book) => {
    if (book.isPlayable) {
      navigate(`/app/practice/${book.id}`);
    }
  };

  return (
    <div className="practice-container">
      {/* Header section with top bar and illustration */}
      <div className="practice-header">
        <div className="status-bar">
          <div className="status-icons">
            {/* simple mock battery/wifi icons using CSS */}
            <div className="battery-icon"></div>
          </div>
        </div>
        
        <div className="scenery-container">
          <img className="scenery-bg" src="/static/practice mode/can_you_show_202603262038.jpg" alt="Scenery" />
        </div>
      </div>

      <div className="practice-body">
        <h2 className="section-title">BOOK GENRES</h2>
        
        {/* Genre map */}
        <div className="genre-scroll">
          {practiceGenres.map(genre => (
            <button
              key={genre.label}
              className={`genre-btn ${activeGenre === genre.label ? 'active' : ''}`}
              onClick={() => setActiveGenre(genre.label)}
            >
              <div className="genre-icon-bg">
                <span className="genre-emoji">{genre.icon}</span>
              </div>
              <span className="genre-label">{genre.label}</span>
            </button>
          ))}
        </div>

        <div className="book-grid">
          {filteredBooks.map((book, i) => (
            <BookCover
              key={book.id}
              book={book}
              onClick={() => handleOpenBook(book)}
              index={i}
              mode="practice"
            />
          ))}
        </div>
      </div>

      {/* Bottom Nav specifically for practice mode */}
      <div className="practice-bottom-nav">
        <button className="nav-pill">
          <span className="icon">🏠</span> Home
        </button>
        <button className="nav-pill secondary">
          Page &lt; &gt;
        </button>
      </div>
    </div>
  );
}
