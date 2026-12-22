import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import '../css/BattleResult.css';
import { FaCrown } from 'react-icons/fa';
import api from '../api';
import getUsername from '../services/getUsername';



function BattleResult (){
  const location = useLocation();
  const navigate = useNavigate();
  // const { score, totalQuestions, client_id, players } = location.state || {};
  const [currentUser, setCurrentUser] = useState('');
  const [rankItems, setRankItems] = useState([]);
  const [rankOne, setRankOne] = useState(null);
  const recordedRef = useRef(false); // wins/losses must be saved only once

  const { score, totalQuestions, client_id, players, studyset_id, rank1 } = location.state || {
    score: 0, 
    totalQuestions: 0, 
    client_id: '', 
    players: [],
    studyset_id: '',
    rank1: ''
  };

  useEffect(() => {
    const fetchUsername = async () => {
      const username = await getUsername(client_id);
      setCurrentUser(username);
    };
  
    fetchUsername();
  }, [client_id]);
  

  useEffect(() => {
    if (!client_id) return;

    const initialLeaderboard = players || [
      { name: 'Just Donatello', score: 100 },
      { name: 'Idunno Mann', score: 90 },
      { name: 'Jackie Butter', score: 80 },
    ];

    const updatedList = initialLeaderboard
      .sort((a, b) => b.score - a.score) 
      .map((item, index) => ({
        ...item,
        rank: index + 1,
        highlight: item.name === client_id, 
      }));

    setRankOne(rank1);

    const timer = setTimeout(() => {
      setRankItems(updatedList);
    }, 1000);
    return () => clearTimeout(timer);
  }, [score, client_id, players]);

  useEffect(() => {
        // Only count wins/losses when there was an opponent
    if (!recordedRef.current && rankOne && client_id && studyset_id && players && players.length > 1) {
      recordedRef.current = true;
      updateWinner();
      updateWins();
    }
  }, [rankOne, client_id, studyset_id]);

  // UPDATE WINNER
  const updateWinner = async () => {
    if (rankOne === client_id) {
      try {
        const winnerUsername = await getUsername(rankOne);
        await api.put(`/studysets/${studyset_id}/add-winner?name=${winnerUsername}`);
      } catch (error) {
          console.error('Error adding winner:', error);
      }      
    }
  };

  // UPDATE WINS
  const updateWins = async () => {
    if (String(rankOne) === String(client_id)) {
      try {
        await api.put(`/users/${client_id}`);
      } catch (error) {
        console.error('Error adding wins:', error);
      }
    } else {
      try {
        await api.put(`/users/${client_id}/lose`);
      } catch (error) {
        console.error('Error adding lose:', error);
      }
    }
  };

  if (!location.state) {
    return (
      <div className="br-page">
        <div className="br-card br-card--small">
          <h1 className="br-title">No result to show</h1>
          <p className="br-sub">Finish a battle to see your results here.</p>
          <button type="button" className="cc-btn cc-btn--primary" onClick={() => navigate('/')}>Go to library</button>
        </div>
      </div>
    );
  }

  const meIndex = rankItems.findIndex((p) => p.name === currentUser);
  const myRank = meIndex === -1 ? null : meIndex + 1;
  const correct = Math.round((score || 0) / 10);
  const podium = rankItems.slice(0, 3);
  // show 2nd | 1st | 3rd
  const podiumOrder = [podium[1], podium[0], podium[2]].filter(Boolean);
  const rest = rankItems.slice(3);
  const ordinal = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
  const solo = rankItems.length === 1;

  return (
    <div className="br-page">
      <div className="br-card">
        <h1 className="br-title">
          {rankItems.length === 0
            ? 'Counting the scores...'
            : solo
              ? 'Practice run complete!'
              : myRank === 1
                ? 'You won!'
                : `You placed ${ordinal(myRank || rankItems.length)}`}
        </h1>
        <p className="br-sub">
          {correct} of {totalQuestions} correct
          <span className="br-pill">{score} pts</span>
        </p>

        {rankItems.length > 0 && (
          <div className="br-podium" role="list" aria-label="Top players">
            {podiumOrder.map((p) => (
              <div
                key={p.rank}
                role="listitem"
                className={`br-place br-place--${p.rank} ${p.name === currentUser ? 'is-me' : ''}`}
              >
                {p.rank === 1 && <span className="cc-hex br-crown"><FaCrown aria-hidden="true" /></span>}
                <span className="br-place__name">{p.name || 'Player'}{p.name === currentUser && ' (you)'}</span>
                <div className="br-place__block">
                  <span className="br-place__rank">{p.rank}</span>
                  <span className="br-place__score">{p.score}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {rest.length > 0 && (
          <ol className="br-rest" start={4}>
            {rest.map((p) => (
              <li key={p.rank} className={`br-row ${p.name === currentUser ? 'is-me' : ''}`}>
                <span className="br-row__rank">{p.rank}</span>
                <span className="br-row__name">{p.name || 'Player'}{p.name === currentUser && ' (you)'}</span>
                <span className="br-row__score">{p.score}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="br-actions">
          <button type="button" className="cc-btn cc-btn--primary" onClick={() => navigate(`/${client_id}`)}>Return to library</button>
        </div>
      </div>
    </div>
  );
}

export default BattleResult