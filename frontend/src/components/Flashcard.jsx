import { useState } from "react";
import '../css/Flashcard.css';

function Flashcard({ front, back }) {
    const [flipped, setFlipped] = useState(false);

    return (
        <button
            type="button"
            className={`fc-scene ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped(!flipped)}
            aria-label={flipped ? 'Showing answer. Press to show the question.' : 'Showing question. Press to show the answer.'}
        >
            <span className="fc-card">
                <span className="fc-face fc-front">
                    <span className="fc-label">Question</span>
                    <span className="fc-text">{front}</span>
                    <span className="fc-hint">Tap to flip</span>
                </span>
                <span className="fc-face fc-back">
                    <span className="fc-label">Answer</span>
                    <span className="fc-text">{back}</span>
                    <span className="fc-hint">Tap to flip</span>
                </span>
            </span>
        </button>
    );
}

export default Flashcard;