import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaPaperPlane, FaCrown } from 'react-icons/fa';
import '../css/LiveBattle.css';
import Modal from '../components/Modal.jsx';
import BattleTimer from '../components/BattleTimer'; 
import Confetti from 'react-confetti';
import useStudysetTitle from '../hooks/useStudysetTitle';
import useCards from '../hooks/useCards';
import { updateRanking } from '../services/updateRanking.js';
import { getUpdatedScoreList } from '../services/getUpdatedScoreList.js';
import { getVisibleIndices } from '../utils/progressHelpers';
import api from '../api.js';

// Base WebSocket URL (ws:// for local HTTP, wss:// for HTTPS in production)
const WS_BASE = import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8002';
function LiveBattle (){
    
    const { user_id, livebattle_id, battle_id  } = useParams('');
    const client_id = user_id;

    const title = useStudysetTitle(livebattle_id);
    const { cards: flashcards, status: cardsStatus } = useCards(livebattle_id);
    const [rankItems, setRankItems] = useState([]);
    const rankItemsRef = useRef([]);
    rankItemsRef.current = rankItems; // always holds the latest leaderboard
    const [message, setMessage] = useState('');
    const [isTimeUp, setIsTimeUp] = useState(false);
    const [isQuizFinished, setIsQuizFinished] = useState(false);
    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(180);
    const totalTime = 30;
    const totalflashcards = flashcards.length;
    const progressTrackerRef = useRef(null);
    const [score, setScore] = useState(0);
    const [showConfetti, setShowConfetti] = useState(false);
    const [hasGameStarted, setHasGameStarted] = useState(false);
    const [showStartModal, setShowStartModal] = useState(true);
    const [playerCount, setPlayerCount] = useState(1); 
    const [beststreak, setbeststreak] = useState(0); 
    const [currentstreak, setcurrentstreak] = useState(0); 
    const [rankOne, setRankOne] = useState();
    const [currentUser, setCurrentUser] = useState('');
    const [, setIsReady] = useState(false);
    const [startModalText, setStartModalText] = useState("You will have limited time to answer all flashcards. Ready to start?");
    const [startModalTitle, setStartModalTitle] = useState("Waiting for Players...");
    const [isStartModalError, setIsStartModalError] = useState(false);



    const navigate = useNavigate();

    // websocket
    const [ws, setWs] = useState(null);

    //start modal 
    useEffect(() => {
        setShowStartModal(true);
    }, []);
    
    //Fetch the current user
    useEffect(() => {
        const fetchUsername = async () => {
          const username = await getUsername(client_id);
          setCurrentUser(username);
        };
      
        fetchUsername();
      }, [client_id]);
      

    

    //timer
    useEffect(() => {
        if (isQuizFinished || isTimeUp) return;
    
        if (timeLeft > 0) {
            const timer = setInterval(() => {
                setTimeLeft((prevTime) => {
                    if (prevTime > 0) {
                        return prevTime - 1; 
                    } else {
                        clearInterval(timer);
                        setIsTimeUp(true);
                        return 0; 
                    }
                });
            }, 1000);
    
            return () => clearInterval(timer); 
        }
    
    }, [timeLeft, isQuizFinished, isTimeUp]);

    // TO BATTLERESULT
    const goBattleResult = async () => {
        updateConsistency((beststreak / flashcards.length) * 100);
        // Decide the winner from the FINAL scores, not from who joined first
        const finalRanking = [...rankItemsRef.current].sort((a, b) => b.score - a.score);
        navigate("/battleresult", { state: {
            score: score,
            totalQuestions: flashcards.length,
            client_id: user_id,
            players: finalRanking.map(({ name, score }) => ({ name, score })),
            studyset_id: livebattle_id,
            rank1: finalRanking[0]?.clientId ?? rankOne
          }
        });
    }

    useEffect(() => {
        if (isTimeUp) {
            setTimeout(() => {
                if (!livebattle_id) {
                console.warn('livebattle_id is undefined!');
                return; // or fallback/handle error
                }
                goBattleResult();
            }, 2000);
        }
    }, [isTimeUp, navigate]);
    
    //form submission
    const handleSubmit = (e) => {
        e.preventDefault();

        if (!hasGameStarted || isTimeUp || isQuizFinished) {
            return; 
        }
        setMessage('');

        // IF THE ANSWER IS CORRECT
        if (
            flashcards[currentQuestionIndex]?.answer?.trim().toLowerCase() ===
            message.trim().toLowerCase()
        ) {
        const newScore = score + 10;
        console.log(newScore)
        setScore(newScore);
        sendToServer(newScore);
        updateRight();
        setcurrentstreak(prevStreak => {
            const newStreak = prevStreak + 1;
            console.log("Current Streak", newStreak);
    
            if (newStreak > beststreak) {
                setbeststreak(newStreak);
                console.log("Best Streak PERFECT", newStreak);
            }
            return newStreak;
        });
        } else {
            updateWrong();
            if (currentstreak > beststreak) {
                setbeststreak(currentstreak);
                console.log("Best Streak NOT PERFECT:", currentstreak);
            }
            setcurrentstreak(0);
        }
    

        const nextIndex = currentQuestionIndex + 1;
        if (nextIndex >= flashcards.length) {
        setIsQuizFinished(true);
        setShowConfetti(true);
        setTimeout(() => {
            setShowConfetti(false);
        }, 5000);
        updateTime(((totalTime - timeLeft) / totalTime) * 100)
        updateFinished();

        } else {
        setCurrentQuestionIndex(nextIndex);
        }
        
      };
      

    const sendToServer = (scoreToSend) => {
        if (ws && scoreToSend !== null) {
            console.log("Sending to server:", scoreToSend);
            ws.send(JSON.stringify({ score: scoreToSend }));
        }
    };

    // websocket set button READY
    const sendReady = () => {
        if (ws) {
            ws.send("ready");
            setIsReady(true);
        }
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey  && !isTimeUp) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    const getUsername = async (user) => {
        try {
            console.log("ETO KASI USER:", user);
            const response = await api.get(`/users/${user}/username`);
            console.log("username:", response.data.username);
            return response.data.username;
        } catch (error) {
            console.error('Faied to get username:', error);
        }
    }

    const fetchAndSetRankItems = async (clients_ready) => {
        const formattedRankItems = await Promise.all(
          clients_ready.map(async (clientId, index) => {
            const username = await getUsername(clientId);
            return {
              clientId,
              rank: index + 1,
              name: username,
              score: 0
            };
          })
        );
      
        setRankItems(formattedRankItems);
        setRankOne(formattedRankItems[0].clientId);
    };

    // websocket connection
    useEffect(() => {
    
        let token = '';
        try {
            token = JSON.parse(localStorage.getItem('user'))?.token || '';
        } catch { /* ignore */ }
        const socket = new WebSocket(
            `${WS_BASE}/ws/${battle_id}/${client_id}/${livebattle_id}?token=${encodeURIComponent(token)}`
        );

        // socketRef.current = socket;
        
        socket.onmessage = (event) => {


            try {
                const data = JSON.parse(event.data);
                console.log("ONMESSAGE", data);

                if (data.message === "All players ready") {
                    console.log("ONMESSAGE WORKED");
                    setHasGameStarted(true);
                    setShowStartModal(false);
                    setTimeLeft(totalTime); 
                    return;
                }

                if ('updated_score' in data) {
                    console.log("SCORE IS UPDATINGGGG")
                    console.log(data)

                    const handleScoreUpdate = async () => {
                        const username = await getUsername(data.name);
                        updateScore(username, data.updated_score);
                        updatePlayerRanks();
                    };
                
                    handleScoreUpdate();
                }

                if ('ready_clients' in data) {
                    const clients_ready = data.ready_clients;
                    fetchAndSetRankItems(clients_ready);
                }

                if ('battle_finished' in data) {
                    setIsTimeUp(true); // everyone is done, so end the battle early
                    return;
                }

                if ('player_count' in data) {
                    const player_count = data.player_count;
                    console.log("Player count", player_count);
                    setPlayerCount(player_count);
                }

                if ('error' in data) {
                    const eror = data;
                    console.log("ERROR", eror);
                    if (data.error?.toLowerCase().includes("battle already")) {
                        setStartModalTitle("Battle Already in Progress");
                        setStartModalText("This battle has already started. Please try joining another one.");
                        setIsStartModalError(true);
                        setShowStartModal(true);
                    }
                    return;
                }

                

            } catch (error) {

                
            if (event.data === "All players ready") {
                console.log("ONMESSAGE WORKED");
                setHasGameStarted(true);
                setShowStartModal(false);
                setTimeLeft(totalTime); 
                return;
            } else if (event.data === "battle already in progress") {
                setStartModalTitle("Battle Already in Progress");
                setStartModalText("This battle has already started. Please try joining another one.");
                setIsStartModalError(true);
                setShowStartModal(true);
            } else {
                console.error('Error:', error);  
            }
                   
            }
            
        };

        socket.onopen = () => {
        console.log("WebSocket Connected!");
        };

        socket.onerror = (err) => {
        console.error("WebSocket Error", err);
        };

        socket.onclose = () => {
        console.log("WebSocket Disconnected!");
        };

        setWs(socket); 

        
        return () => {
            socket.close();
        };
    }, []);

    // Tell the server when this player has answered every card
    useEffect(() => {
        if (isQuizFinished && ws && ws.readyState === WebSocket.OPEN) {
            ws.send("finished");
        }
    }, [isQuizFinished, ws]);

    const updateScore = (nameToUpdate, newScore) => {
        setRankItems(prevPlayers => 
            getUpdatedScoreList(prevPlayers, nameToUpdate, newScore)
        );    
    }

    const updatePlayerRanks = () => {
        setRankItems(prevPlayers => updateRanking(prevPlayers));
    };

const handleLeaveBattle = () => {
  console.log('User is leaving the battle...');
  setShowLeaveModal(false); 
};
    
    //confetti effect when quiz is finished
    useEffect(() => {
        if ((currentQuestionIndex >= totalflashcards) && (totalflashcards > 0)) {
            setIsQuizFinished(true);
            setShowConfetti(true);
            setTimeout(() => {
                setShowConfetti(false);
            }, 5000);
        }
    }, [currentQuestionIndex]);

    //confetti when time runs out
    useEffect(() => {
        if (isTimeUp && !isQuizFinished) {
            setShowConfetti(true);
            updateUnfinished();
            updateTime(100);
            setTimeout(() => {
                setShowConfetti(false);
            }, 5000);
        }
    }, [isTimeUp, isQuizFinished]); 
    

    //score fetching
    useEffect(() => {
        setTimeout(() => {
        }, 1500);
    }, []); 


    const getVisibleTrackers = () => getVisibleIndices(flashcards.length, currentQuestionIndex, 6);

    
    useEffect(() => {
        const handleEsc = (e) => {
          if (e.key === "Escape") setShowLeaveModal(false);
        };
        window.addEventListener("keydown", handleEsc);
        return () => window.removeEventListener("keydown", handleEsc);
      }, []);

    if (cardsStatus === 'loading') {
        return (
            <div className='lb-page lb-page--center'>
                <p className='lb-notice__text'>Loading flashcards...</p>
            </div>
        );
    }

    if (flashcards.length === 0) {
        return (
            <div className='lb-page lb-page--center'>
                <div className='lb-notice'>
                    <h1 className='lb-notice__title'>
                        {cardsStatus === 'error' ? "Couldn't load this set" : 'This set has no cards yet'}
                    </h1>
                    <p className='lb-notice__text'>
                        {cardsStatus === 'error'
                            ? 'Something went wrong while loading the flashcards. Please try again.'
                            : 'Add at least one flashcard before starting a battle.'}
                    </p>
                    <button
                        type='button'
                        className='cc-btn cc-btn--primary'
                        onClick={() => navigate(`/studyset/${user_id}/${livebattle_id}`)}
                    >
                        Back to study set
                    </button>
                </div>
            </div>
        );
    }

    const updateRight = async () => {
        try {
            await api.put(`/users/${client_id}/right`);
        } catch (error) {
            console.error('Error adding right:', error);
        }
    }

    const updateWrong = async () => {
        try {
            await api.put(`/users/${client_id}/wrong`);
        } catch (error) {
            console.error('Error adding wrong:', error);
        }
    }

    const updateFinished = async () => {
        try {
            await api.put(`/users/${client_id}/finished_battle`);
        } catch (error) {
            console.error('Error adding finished_battle:', error);
        }
    }

    const updateUnfinished = async () => {
        try {
            await api.put(`/users/${client_id}/unfinished_battle`);
        } catch (error) {
            console.error('Error adding unfinished_battle:', error);
        }
    }

    const updateTime = async (time) => {
        try {
            await api.put(`/users/${client_id}/average_time`, null, {
                params: { time: time }
            });
        } catch (error) {
            console.error('Error adding unfinished_battle:', error);
        }
    }

    const updateConsistency = async (best) => {
        try {
            console.log(`/users/${client_id}/consistentcy/best`)
            await api.put(`/users/${client_id}/consistency`, null, {
                params: { correct: best }
            });
        } catch (error) {
            console.error('Error adding consistency:', error);
        }
    }

    // const sampleData = {
    //     score: 85, 
    //     totalQuestions: 10, 
    //     client_id: 'You', 
    //     players: [
    //       { name: 'Just Donatello', score: 100 },
    //       { name: 'Idunno Mann', score: 90 },
    //       { name: 'Jackie Butter', score: 80 },
    //       { name: 'You', score: 85 },
    //       { name: 'Mister X', score: 60 },
    //     ]
    //   };

    // useEffect(() => {
    //     if ((isQuizFinished || isTimeUp) && hasGameStarted) {
    //       const timeout = setTimeout(() => {
    //         navigate(`/battleresult`, {
    //           state: {
    //             score,
    //             totalQuestions: flashcards.length, 
    //             client_id: client_id, 
    //             players: rankItems
    //           }
    //         });
    //       }, 5000);
      
    //       return () => clearTimeout(timeout);
    //     }
    //   }, [isQuizFinished, isTimeUp, hasGameStarted, navigate, battle_id, score, flashcards.length]);
      
    
    const isOver = isTimeUp || isQuizFinished;
    const questionText = !hasGameStarted
        ? "Waiting to start..."
        : isQuizFinished
            ? "Done!"
            : isTimeUp
                ? "Time is up!"
                : flashcards[currentQuestionIndex]?.question || "";
    const maxScore = Math.max(1, totalflashcards * 10);
    const isMe = (name) =>
        !!currentUser && !!name && name.toLowerCase() === currentUser.toLowerCase();

    return(
        <div className='lb-page'>
            {showConfetti && (
                <Confetti
                    width={window.innerWidth}
                    height={window.innerHeight}
                    numberOfPieces={300}
                    gravity={0.2}
                    recycle={false}
                    style={{ position: 'fixed', top: 0, left: 0, zIndex: 9999 }}
                />
            )}

            <header className='lb-top'>
                <button
                    type='button'
                    className='lb-back'
                    onClick={() => setShowLeaveModal(true)}
                    aria-label='Leave battle'
                >
                    <FaArrowLeft aria-hidden='true' />
                </button>
                <h1 className='lb-title'>{title}</h1>
                {hasGameStarted && (
                    <div className='lb-timer'>
                        <BattleTimer totalTime={totalTime} onTimeUp={() => setIsTimeUp(true)} />
                    </div>
                )}
            </header>

            <main className='lb-main'>
                <section className='lb-stage' aria-label='Question'>
                    <div className={`lb-question ${isQuizFinished ? 'is-done' : ''} ${isTimeUp && !isQuizFinished ? 'is-up' : ''}`}>
                        <span className='lb-badge'>
                            {hasGameStarted && !isOver ? `Question ${currentQuestionIndex + 1} of ${totalflashcards}` : 'Question'}
                        </span>
                        <p className='lb-question__text'>{questionText}</p>
                        {isOver && <div className='lb-final'>Score: {score}</div>}
                    </div>

                    {/* cable joining the question block to the answer block */}
                    <svg className='lb-cable' viewBox='0 0 40 64' aria-hidden='true'>
                        <path d='M20 6 C 2 22, 38 42, 20 58' fill='none' stroke='#F28A55' strokeWidth='6' strokeLinecap='round' />
                        <ellipse cx='20' cy='6' rx='11' ry='5' fill='var(--cc-plug)' />
                        <ellipse cx='20' cy='58' rx='11' ry='5' fill='var(--cc-plug)' />
                    </svg>

                    <form onSubmit={handleSubmit} className='lb-answer'>
                        <label className='lb-badge lb-badge--lime' htmlFor='lb-answer-input'>Your answer</label>
                        <div className='lb-answer__row'>
                            <textarea
                                id='lb-answer-input'
                                value={message}
                                onChange={(e) => !isTimeUp && !isQuizFinished && hasGameStarted && setMessage(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={
                                    !hasGameStarted
                                        ? 'Waiting to start...'
                                        : isOver
                                            ? 'Quiz over!'
                                            : 'Type your answer here...'
                                }
                                required
                                className='lb-input'
                                rows={2}
                                disabled={!hasGameStarted || isOver}
                            />
                            <button
                                type='submit'
                                className='lb-send'
                                disabled={isOver || !hasGameStarted}
                                aria-label={isOver ? 'Quiz over' : 'Send answer'}
                            >
                                {isOver ? 'Over' : <><FaPaperPlane aria-hidden='true' /> Send</>}
                            </button>
                        </div>
                        {!isOver && <div className='lb-hint'>Enter to send, Shift + Enter for a new line</div>}
                    </form>

                    <div className='lb-dots' ref={progressTrackerRef} aria-hidden='true'>
                        {getVisibleTrackers().map((index) => (
                            <span
                                key={index}
                                className={`lb-dot ${index < currentQuestionIndex ? 'answered' : ''} ${index === currentQuestionIndex ? 'active' : ''}`}
                            />
                        ))}
                    </div>
                </section>

                <aside className='lb-lanes' aria-label='Live ranking'>
                    <h2 className='lb-lanes__title'>
                        <span className='cc-hex lb-lanes__crown'><FaCrown aria-hidden='true' /></span>
                        Live ranking
                    </h2>
                    {rankItems.length === 0 ? (
                        <p className='lb-lanes__empty'>Waiting for players to get ready...</p>
                    ) : (
                        <ol className='lb-lanes__list'>
                            {rankItems.map((item) => (
                                <li key={item.clientId || item.rank} className={`lb-lane ${isMe(item.name) ? 'is-me' : ''}`}>
                                    <div className='lb-lane__head'>
                                        <span className={`lb-lane__rank lb-lane__rank--${item.rank <= 3 ? item.rank : 'x'}`}>{item.rank}</span>
                                        <span className='lb-lane__name'>{item.name || 'Player'}{isMe(item.name) && ' (you)'}</span>
                                        <span className='lb-lane__score'>{item.score}</span>
                                    </div>
                                    <div className='lb-lane__track'>
                                        <div
                                            className='lb-lane__fill'
                                            style={{ width: `${Math.min(100, (item.score / maxScore) * 100)}%` }}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ol>
                    )}
                </aside>
            </main>

            <div>
            <Modal
                key={isStartModalError ? 'error' : 'waiting'}
                show={showStartModal}
                onClose={() => {
                    if (isStartModalError) navigate(`/${client_id}`);
                }}
                onSubmit={() => {
                    // wait until all players are ready
                    if (!isStartModalError) sendReady();
                    else navigate(`/${client_id}`);
                }}
                title={startModalTitle}
                bodyText={
                    isStartModalError
                        ? "This battle has already started. Please try joining another one."
                        : hasGameStarted
                        ? "" // Leave body text empty if the game has already started.
                        : `${playerCount} player${playerCount !== 1 ? 's' : ''} in lobby.\n ${startModalText}`
                }
                cancelText={isStartModalError ? null : "Cancel"}
                submitText={isStartModalError ? "OK" : "Ready"}
                client_id={client_id} 
                type="confirm"
            />

                <Modal
                    show={showLeaveModal}
                    onClose={() => setShowLeaveModal(false)}
                    onSubmit={handleLeaveBattle}
                    title="Leave the Battle?"
                    bodyText="Your progress will be lost if you leave now. Are you sure?"
                    cancelText="Continue Battle"
                    submitText="Leave Battle"
                    type="leave" 
                    client_id={client_id} 
                />
            </div>
        </div>
    )
}

export default LiveBattle;