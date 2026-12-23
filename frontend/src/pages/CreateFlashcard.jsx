import { useEffect, useState, useRef } from 'react';
import '../css/CreateCardPage.css';
import api from '../api';
import CreatedFlashcard from '../components/CreatedFlashcard';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';

const MAX_LEN = 500;

function CreateFlashcard() {
    const { studyset_id, user_id } = useParams();
    const navigate = useNavigate();
    const emptyCard = { studyset_id: studyset_id, question: '', answer: '' };

    const [flashcards, setCards] = useState([]);
    const [flashcard, setCard] = useState(emptyCard);
    const [currentId, setCurrentId] = useState('');   // id of the card being edited ('' = new card)
    const [title, setTitle] = useState('');
    const [errors, setErrors] = useState({ question: '', answer: '' });
    const [toast, setToast] = useState({ text: '', type: '' });
    const toastTimer = useRef(null);
    const questionRef = useRef(null);

    const isUpdating = currentId !== '';

    const showToast = (text, type) => {
        clearTimeout(toastTimer.current);
        setToast({ text, type });
        toastTimer.current = setTimeout(() => setToast({ text: '', type: '' }), 3000);
    };
    useEffect(() => () => clearTimeout(toastTimer.current), []);

    // GET all cards
    const fetchCards = async () => {
        try {
            const response = await api.get(`/flashcards/${studyset_id}`);
            setCards(response.data);
        } catch (error) {
            console.error('Error fetching cards:', error);
        }
    };

    // GET title + cards once
    useEffect(() => {
        const load = async () => {
            fetchCards();
            try {
                const response = await api.get(`/studysets/${studyset_id}`);
                setTitle(response.data.title);
            } catch (error) {
                console.error('Error fetching study set title:', error);
            }
        };
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [studyset_id]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setCard((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    };

    // back to an empty form (new card)
    const resetForm = () => {
        setCard(emptyCard);
        setCurrentId('');
        setErrors({ question: '', answer: '' });
    };

    const handleNew = () => {
        resetForm();
        questionRef.current?.focus();
    };

    const validate = () => {
        const newErrors = { question: '', answer: '' };
        if (!flashcard.question.trim()) newErrors.question = 'Question is required.';
        else if (flashcard.question.length > MAX_LEN) newErrors.question = `Question cannot be longer than ${MAX_LEN} characters.`;
        if (!flashcard.answer.trim()) newErrors.answer = 'Answer is required.';
        else if (flashcard.answer.length > MAX_LEN) newErrors.answer = `Answer cannot be longer than ${MAX_LEN} characters.`;
        setErrors(newErrors);
        return !newErrors.question && !newErrors.answer;
    };

    // ADD or UPDATE (the Save button and Enter both end up here)
    const handleSave = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        const body = { ...flashcard, question: flashcard.question.trim(), answer: flashcard.answer.trim() };

        try {
            if (isUpdating) {
                await api.put(`/flashcards/${currentId}/`, body);
                showToast('Flashcard updated!', 'success');
            } else {
                await api.post('/flashcards/', body);
                showToast('Flashcard added!', 'success');
            }
            resetForm();
            questionRef.current?.focus();
        } catch (error) {
            console.error('Error saving card:', error);
            showToast(`Error ${isUpdating ? 'updating' : 'adding'} flashcard. Please try again.`, 'error');
        }
        fetchCards();
    };

    // DELETE card
    const deleteCard = async () => {
        try {
            await api.delete(`/flashcards/${currentId}/`);
            resetForm();
            showToast('Flashcard deleted.', 'success');
        } catch (error) {
            console.error('Error deleting card:', error);
            showToast('Error deleting flashcard. Please try again.', 'error');
        }
        fetchCards();
    };

    // a card in the list was clicked: load it into the form
    const createdClicked = (cardData) => {
        setCard({ studyset_id: studyset_id, question: cardData.question, answer: cardData.answer });
        setCurrentId(cardData.id);
        setErrors({ question: '', answer: '' });
    };

    const goBackToStudyset = () => navigate(`/studyset/${user_id}/${studyset_id}`);

    return (
        <div className="cp-page">
            <header className="cp-header">
                <button type="button" className="cp-back" onClick={goBackToStudyset} aria-label="Back to study set">
                    <FaArrowLeft aria-hidden="true" />
                </button>
                <div className="cp-header__text">
                    <span className="cp-eyebrow">Editing cards</span>
                    <h1 className="cp-title">{title || 'Study set'}</h1>
                </div>
            </header>

            <div className="cp-layout">
                <form className="cp-editor" onSubmit={handleSave} noValidate>
                    <h2 className="cp-editor__title">{isUpdating ? 'Edit flashcard' : 'New flashcard'}</h2>

                    <div className="cp-field cp-field--q">
                        <label htmlFor="question" className="cp-label">Question</label>
                        <textarea
                            ref={questionRef}
                            id="question"
                            name="question"
                            rows={4}
                            className={`cp-input ${errors.question || flashcard.question.length > MAX_LEN ? 'is-error' : ''}`}
                            placeholder="Type question here"
                            value={flashcard.question}
                            onChange={handleInputChange}
                        />
                        <div className="cp-meta">
                            <span className="cp-error" role="alert">{errors.question}</span>
                            <span className={`cp-count ${flashcard.question.length > MAX_LEN ? 'is-over' : ''}`}>{flashcard.question.length}/{MAX_LEN}</span>
                        </div>
                    </div>

                    <svg className="cp-cable" viewBox="0 0 40 44" aria-hidden="true">
                        <path d="M20 5 C 4 15, 36 29, 20 39" fill="none" stroke="#F28A55" strokeWidth="6" strokeLinecap="round" />
                        <ellipse cx="20" cy="5" rx="11" ry="5" fill="var(--cc-plug)" />
                        <ellipse cx="20" cy="39" rx="11" ry="5" fill="var(--cc-plug)" />
                    </svg>

                    <div className="cp-field cp-field--a">
                        <label htmlFor="answer" className="cp-label">Answer</label>
                        <input
                            id="answer"
                            name="answer"
                            type="text"
                            className={`cp-input ${errors.answer || flashcard.answer.length > MAX_LEN ? 'is-error' : ''}`}
                            placeholder="Type answer here"
                            value={flashcard.answer}
                            onChange={handleInputChange}
                        />
                        <div className="cp-meta">
                            <span className="cp-error" role="alert">{errors.answer}</span>
                            <span className={`cp-count ${flashcard.answer.length > MAX_LEN ? 'is-over' : ''}`}>{flashcard.answer.length}/{MAX_LEN}</span>
                        </div>
                    </div>

                    <div className="cp-buttons">
                        <button type="submit" className="cc-btn cc-btn--primary">{isUpdating ? 'Save changes' : 'Add card'}</button>
                        <button type="button" className="cc-btn" onClick={resetForm}>Clear</button>
                        {isUpdating && (
                            <button type="button" className="cc-btn cp-delete" onClick={deleteCard}>Delete</button>
                        )}
                    </div>
                </form>

                <aside className="cp-list" aria-label="Cards in this set">
                    <div className="cp-list__head">
                        <h2>Cards <span className="cp-list__count">{flashcards.length}</span></h2>
                        <button type="button" className="cc-btn cc-btn--violet" onClick={handleNew}>+ New card</button>
                    </div>
                    {flashcards.length === 0 ? (
                        <p className="cp-list__empty">No cards yet. Fill in the form to add your first one.</p>
                    ) : (
                        <div className="cp-list__items">
                            {flashcards.map((card) => (
                                <CreatedFlashcard
                                    card={card}
                                    key={card.id}
                                    selected={card.id === currentId}
                                    sendDataToParent={createdClicked}
                                />
                            ))}
                        </div>
                    )}
                </aside>
            </div>

            <div className="cp-toast-wrap" role="status" aria-live="polite">
                {toast.text && <div className={`cp-toast cp-toast--${toast.type}`}>{toast.text}</div>}
            </div>
        </div>
    );
}

export default CreateFlashcard;