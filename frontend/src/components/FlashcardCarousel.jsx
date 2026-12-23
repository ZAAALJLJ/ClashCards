import React, { useState, useEffect } from 'react';
import Flashcard from './Flashcard';
import { getVisibleIndices } from '../utils/progressHelpers';
import '../css/FlashcardCarousel.css';

// `index` and `onIndexChange` are optional: pass them to let the page control which card shows.
function FlashcardCarousel({ cards, index: controlledIndex, onIndexChange }) {
  const [innerIndex, setInnerIndex] = useState(0);
  const currentIndex = controlledIndex ?? innerIndex;
  const setCurrentIndex = (value) => {
    setInnerIndex(value);
    onIndexChange?.(value);
  };

  // if the list shrinks or is reshuffled, never point past the end
  const index = Math.min(currentIndex, cards.length - 1);

  const goToPrev = () => setCurrentIndex(index === 0 ? cards.length - 1 : index - 1);
  const goToNext = () => setCurrentIndex(index === cards.length - 1 ? 0 : index + 1);

  // arrow keys move between cards
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea')) return;
      if (e.key === 'ArrowLeft') goToPrev();
      if (e.key === 'ArrowRight') goToNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const visibleIndices = getVisibleIndices(cards.length, index, 6);

  return (
    <div className="fcc">
      <div className="fcc__row">
        <button type="button" className="fcc__arrow" onClick={goToPrev} aria-label="Previous card">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* key makes the card start on its question side for every new card */}
        <div className="fcc__viewport">
          <Flashcard key={index} front={cards[index].question} back={cards[index].answer} />
        </div>

        <button type="button" className="fcc__arrow" onClick={goToNext} aria-label="Next card">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="fcc__progress">
        <span className="fcc__count">{index + 1} / {cards.length}</span>
        <div className="fcc__dots">
          {visibleIndices.map((i) => (
            <button
              type="button"
              key={i}
              className={`fcc__dot ${i === index ? 'active' : ''}`}
              onClick={() => setCurrentIndex(i)}
              aria-label={`Go to card ${i + 1}`}
              aria-current={i === index}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default FlashcardCarousel;