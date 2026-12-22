import StudySetCard from "../components/StudySetCard";
import { useState, useEffect } from "react";
import '../css/Library.css';
import api from '../api'
import Modal from '../components/Modal.jsx';
import { Doughnut } from 'react-chartjs-2';
import { Chart, ArcElement, Tooltip, Legend } from 'chart.js';
import { useParams } from "react-router-dom";

Chart.register(ArcElement, Tooltip, Legend);

function Home () {
  const { user_id } = useParams('');
  const [studyset_to_add, setStudyset] = useState({owner_ids: [user_id], title: '', winners: []});
  const [chartWinrate, setChartData] = useState();
 
  const [userStats, setUserStats] = useState({
    wins: 0,
    lose: 0,
  });

  const [realStats, setRealStats] = useState({
    wins: 0,
    lose: 0,
  });

  const fetchWinrate = async () => {
    try {
      const response = await api.get(`/users/${user_id}`);
      setChartData({
        wins: response.data.wins,
        lose: response.data.lose
      });
    } catch (error) {
      console.error('Error fetching WINRATE: ', error);
    }
  };

  //ui demo dummy data delete
  // useEffect(() => {
  //   const dummyData = { wins: 8, lose: 4 };
  //   setUserStats(dummyData);
  //   setRealStats(dummyData);

  // }, []); 

  // Fetch the win/lose numbers once when the page loads
  useEffect(() => {
    fetchWinrate();
  }, [user_id]);

  // Turn the numbers into doughnut chart percentages
  useEffect(() => {
    if (!chartWinrate) return;

    const total = chartWinrate.wins + chartWinrate.lose;

    if (total > 0) {
      const winsPercentage = (chartWinrate.wins / total) * 100;
      const losePercentage = (chartWinrate.lose / total) * 100;
      setUserStats({ wins: winsPercentage, lose: losePercentage });
      setRealStats(chartWinrate);
    } else {
      setUserStats({ wins: 50, lose: 50 });
    }
  }, [chartWinrate]);

    // SET cards
    useEffect(() => {
      fetchSets();
    }, []);

  const [showModal, setShowModal] = useState(false);
  const [studysets, setSets] = useState([]);
  const [showModalAdd, setShowModalAdd] = useState(false);
  const [owner_add, setAddOwner] = useState('');
  const [addStudySetError, setAddStudySetError] = useState('');


  // GET studysets
  const fetchSets = async () => {
    try {
      const response = await api.get(`/all_studysets/${user_id}`);

      // flashcardCount: ..... { id: 2, title: "Study Set 2", flashcardCount: 35 }

      setSets(response.data);
    } catch(error) {
      console.error('Error fetching cards:', error);
    }
  }

  // SET
  const handleInputChange = (value) => {
    setStudyset(prevState => ({
      ...prevState,
      title: value, // Update the title property of studyset_to_add
    }));
  }

  const handleInputChangeAdd = (value) => {
    setAddOwner(value);
  }

  // CREATE studysets
  const createStudySet = async () => {
    try {
        await api.post('/studysets/', studyset_to_add);
        setStudyset({owner_ids: [user_id], title: '', winners: []});
        fetchSets();
    } catch (error) {
        console.error('Error adding studyset:', error);
    }
  };

  // CREATE studysets
  const addStudySet = async (id) => {
    try {
        const response = await api.get(`/studysets/${id}`);
        if (!response.data) {
          alert("Study set doesn't exist.");
          console.log("Studyset doesn't exist");
          return;
        }

        await api.put(`/studysets/${owner_add}?user_id=${user_id}`);
        setStudyset({owner_ids: [user_id], title: '', winners: []});
        fetchSets();
        setShowModalAdd(false);
    } catch (error) {
        console.error('Error adding studyset:', error);
        setAddStudySetError("This study set doesn't exist.");
    }
  };

  const handleAddStudySet = async () => {
    setAddStudySetError('');
    await addStudySet(owner_add);
  }

  //api call for study set creation
  const handleCreateStudySet = async () => {
    createStudySet();
    fetchSets();
    setTimeout(() => {
      setShowModal(false);
    }, 1000);
  };
  

  // doughnut chart labels
  const chartData = {
    labels: ['Wins', 'Lose'],
    datasets: [
      {
        data: [
          userStats.wins,
          userStats.lose,
        ],
        // , '#0096c7', '#41b8d5'
        backgroundColor: ['#CDEB5B', '#F28A55'],
        borderWidth: 0, 
        borderRadius: 25,
        spacing: -50,
      }
    ]
  };

  const chartOptions = {
    cutout: '80%',  
    maintainAspectRatio: false, 
    responsive: true,
    plugins: {
      legend: {
        display: false, 
      },
      tooltip: {
        enabled: true,
        callbacks: {
          label: function(tooltipItem) {
            return `${tooltipItem.label}: ${tooltipItem.raw}%`;
          },
          backgroundColor: function(context) {
            return context.dataset.backgroundColor[context.dataIndex];
          }
        }
      }
    }
  };
  
  const winRate = (realStats.wins + realStats.lose > 0) 
  ? Math.round((realStats.wins / (realStats.wins + realStats.lose)) * 100)
  : 50; // Default to 50% if no data

  const hasBattles = realStats.wins !== 0 || realStats.lose !== 0;

  return (
    <div className="lib-page">
      <header className="lib-header">
        <div>
          <h1 className="lib-title">Your library</h1>
          <p className="lib-subtitle">
            {studysets.length} study set{studysets.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="lib-actions">
          <button type="button" className="cc-btn" onClick={() => setShowModalAdd(true)}>
            Add existing
          </button>
          <button type="button" className="cc-btn cc-btn--primary" onClick={() => setShowModal(true)}>
            + New flashcard set
          </button>
        </div>
      </header>

      <div className="lib-layout">
        <section className="lib-grid" aria-label="Study sets">
          {studysets.length === 0 && (
            <div className="lib-empty">
              <h2>No study sets yet</h2>
              <p>Create one or add an existing set with its ID to get started.</p>
            </div>
          )}
          {studysets.map((set) => (
            <StudySetCard key={set.id} userID={user_id} props={set} refreshSets={fetchSets} />
          ))}
        </section>

        <aside className="lib-stats" aria-label="Battle record">
          <h2>Battle record</h2>
          {hasBattles ? (
            <>
              <div className="lib-chart">
                <Doughnut data={chartData} options={chartOptions} />
                <div className="lib-chart__center">{winRate}%</div>
              </div>
              <div className="lib-legend">
                <div className="lib-legend__item">
                  <span className="lib-legend__dot" style={{ background: '#CDEB5B' }} />
                  Wins {realStats.wins}
                </div>
                <div className="lib-legend__item">
                  <span className="lib-legend__dot" style={{ background: '#F28A55' }} />
                  Lose {realStats.lose}
                </div>
              </div>
            </>
          ) : (
            <div className="lib-chart-empty">
              <p>No data available.</p>
              <p>Complete a battle to view your stats!</p>
            </div>
          )}
        </aside>
      </div>
      <Modal
          show={showModal}
          onClose={() => setShowModal(false)}
          onSubmit={handleCreateStudySet}
          title="Create a New Study Set"
          bodyText="Please enter the name for your new study set."
          inputField={true}
          cancelText="Cancel"
          submitText="Create"
          placeholder="Enter Study Set Name"
          onChange={handleInputChange}
      />
      <Modal
          show={showModalAdd}
          onClose={() => {
            setShowModalAdd(false);
            setAddStudySetError('');
          }}
          onSubmit={handleAddStudySet}
          title="Add Existing Study Set"
          bodyText="Please enter the study set ID."
          inputField={true}
          cancelText="Cancel"
          submitText="Add"
          placeholder="Enter Study Set ID"
          onChange={handleInputChangeAdd}
          errorText={addStudySetError}
      />
    </div>
  );
}
export default Home;