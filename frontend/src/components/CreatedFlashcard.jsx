import '../css/CreateCardPage.css';

function CreatedFlashcard({ card, selected, sendDataToParent }) {
    return (
        <button
            type="button"
            className={`cf-item ${selected ? 'is-selected' : ''}`}
            aria-pressed={selected}
            onClick={() => sendDataToParent({ id: card.id, question: card.question, answer: card.answer })}
        >
            <span className="cf-item__q">{card.question}</span>
            <span className="cf-item__a">{card.answer}</span>
        </button>
    );
}

export default CreatedFlashcard;