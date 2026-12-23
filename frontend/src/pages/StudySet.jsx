import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import '../css/StudySetPage.css';
import FlashcardCarousel from '../components/FlashcardCarousel';
import api from '../api';
import Modal from '../components/Modal';
import { FaRandom, FaCrown, FaArrowLeft } from 'react-icons/fa';

function StudySet() {
    const { user_id, id } = useParams();
    const navigate = useNavigate();

    const [unshuffled, setUnshuffled] = useState([]);
    const [isShuffled, setIsShuffled] = useState(false);
    const [flashcards, setCards] = useState([]);
    const [title, setTitle] = useState('');
    const [currentUser, setCurrentUser] = useState('');
    const [rankItems, setRankItems] = useState([]);
    const [boardState, setBoardState] = useState('loading'); // loading | ready | empty | error
    const [cardsLoaded, setCardsLoaded] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [cardIndex, setCardIndex] = useState(0);

    const getUsername = async (user) => {
        try {
            const response = await api.get(`/users/${user}/username`);
            return response.data.username;
        } catch (error) {
            console.error('Failed to get username:', error);
        }
    };

    // current user's name, to highlight them on the leaderboard
    useEffect(() => {
        if (!user_id) return;
        getUsername(user_id).then((name) => name && setCurrentUser(name));
    }, [user_id]);

    // cards + title
    useEffect(() => {
        const load = async () => {
            try {
                const response = await api.get(`/flashcards/${id}`);
                setCards(response.data);
                setUnshuffled(response.data);
            } catch (error) {
                console.error('Error fetching cards:', error);
            } finally {
                setCardsLoaded(true);
            }
            try {
                const response = await api.get(`/studysets/${id}`);
                setTitle(response.data.title);
            } catch (error) {
                console.error('Error fetching study set title:', error);
            }
        };
        if (id) load();
    }, [id]);

    // leaderboard
    useEffect(() => {
        const loadBoard = async () => {
            try {
                const response = await api.get(`/studysets/${id}`);
                const winners = response.data.winners;
                if (winners && winners.length > 0) {
                    const ranked = await Promise.all(
                        [...winners].map(async (item, index) => ({
                            rank: index + 1,
                            // winners are usually stored as usernames; older entries may be user IDs
                            name: /^[0-9a-f]{24}$/i.test(item.name)
                                ? ((await getUsername(item.name)) || item.name)
                                : item.name,
                            score: item.wins,
                        }))
                    );
                    setRankItems(ranked);
                    setBoardState('ready');
                } else {
                    setBoardState('empty');
                }
            } catch (error) {
                console.error('Failed to fetch leaderboard:', error);
                setBoardState('error');
            }
        };
        if (id) loadBoard();
    }, [id]);

    const shuffleFC = () => {
        if (isShuffled) {
            setCards(unshuffled);
        } else {
            const shuffled = [...unshuffled];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            setCards(shuffled);
        }
        setIsShuffled(!isShuffled);
        setCardIndex(0);
    };

    const goCreateFC = () => navigate(`/createflashcard/${user_id}/${id}`);
    const goBattle = (battle_id) => navigate(`/livebattle/${user_id}/${battle_id}/${id}`);

    const isMe = (name) =>
        !!currentUser && !!name && name.toLowerCase() === currentUser.toLowerCase();

    const myPlace = rankItems.find((item) => isMe(item.name));
    const jumpToCard = (i) => {
        setCardIndex(i);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="ss-page">
            <header className="ss-header">
                <div className="ss-header__main">
                    <Link to={`/${user_id}`} className="ss-back"><FaArrowLeft aria-hidden="true" /> Library</Link>
                    <h1 className="ss-title">{title || 'Study set'}</h1>
                </div>
                <div className="ss-actions">
                    <button
                        type="button"
                        className={`cc-btn ss-shuffle ${isShuffled ? 'is-on' : ''}`}
                        onClick={shuffleFC}
                        disabled={flashcards.length < 2}
                        aria-pressed={isShuffled}
                        aria-label="Shuffle cards"
                        title="Shuffle cards"
                    >
                        <FaRandom aria-hidden="true" />
                    </button>
                    <button type="button" className="cc-btn" onClick={goCreateFC}>+ Create flashcard</button>
                    <button type="button" className="cc-btn cc-btn--violet" onClick={() => setShowModal(true)}>Battle</button>
                </div>
            </header>

            <div className="ss-layout">
                <section className="ss-study" aria-label="Flashcards">
                    {flashcards.length > 0 ? (
                        <>
                            <FlashcardCarousel cards={flashcards} index={Math.min(cardIndex, flashcards.length - 1)} onIndexChange={setCardIndex} />

                            <div className="ss-tiles">
                                <div className="ss-tile ss-tile--lime">
                                    <span className="ss-tile__num">{flashcards.length}</span>
                                    <span className="ss-tile__label">Cards in this set</span>
                                </div>
                                <div className="ss-tile ss-tile--pink">
                                    <span className="ss-tile__num">{rankItems.length}</span>
                                    <span className="ss-tile__label">Players on the leaderboard</span>
                                </div>
                                <div className="ss-tile ss-tile--orange">
                                    <span className="ss-tile__num">{myPlace ? `#${myPlace.rank}` : '-'}</span>
                                    <span className="ss-tile__label">{myPlace ? `Your rank (${myPlace.score} wins)` : 'Win a battle to get ranked'}</span>
                                </div>
                            </div>

                            <h2 className="ss-all__title">All cards</h2>
                            <div className="ss-all">
                                {flashcards.map((card, i) => (
                                    <button
                                        type="button"
                                        key={card.id || i}
                                        className={`ss-mini ${i === cardIndex ? 'is-active' : ''}`}
                                        onClick={() => jumpToCard(i)}
                                        aria-label={`Go to card ${i + 1}`}
                                    >
                                        <span className="ss-mini__num">{i + 1}</span>
                                        <span className="ss-mini__q">{card.question}</span>
                                    </button>
                                ))}
                            </div>
                        </>
                    ) : cardsLoaded ? (
                        <div className="ss-empty">
                            <h2>No flashcards yet</h2>
                            <p>Add your first card to start studying and battling.</p>
                            <button type="button" className="cc-btn cc-btn--primary" onClick={goCreateFC}>+ Create flashcard</button>
                        </div>
                    ) : null}
                </section>

                <aside className="ss-board" aria-label="Leaderboard">
                    <h2 className="ss-board__title">
                        <span className="cc-hex ss-board__crown"><FaCrown aria-hidden="true" /></span>
                        Leaderboard
                    </h2>
                    {boardState === 'loading' && <p className="ss-board__msg">Loading...</p>}
                    {boardState === 'empty' && <p className="ss-board__msg">No battles yet. Win one to take the top spot!</p>}
                    {boardState === 'error' && <p className="ss-board__msg">Leaderboard unavailable. Please try again later.</p>}
                    {boardState === 'ready' && (
                        <ol className="ss-board__list">
                            {rankItems.map((item) => (
                                <li
                                    key={item.rank}
                                    className={`ss-rank ${isMe(item.name) ? 'is-me' : ''}`}
                                >
                                    <span className={`ss-rank__num ss-rank__num--${item.rank <= 3 ? item.rank : 'x'}`}>{item.rank}</span>
                                    <span className="ss-rank__name">{item.name || 'Unknown'}{isMe(item.name) && ' (you)'}</span>
                                    <span className="ss-rank__score">{item.score}</span>
                                </li>
                            ))}
                        </ol>
                    )}
                </aside>
            </div>

            <Modal
                show={showModal}
                onClose={() => setShowModal(false)}
                onSubmit={goBattle}
                title="Lobby code"
                bodyText="Enter a lobby code to create or join a lobby"
                inputField={true}
                cancelText="Cancel"
                submitText="Enter"
                placeholder="Enter lobby code"
            />
        </div>
    );
}

export default StudySet;