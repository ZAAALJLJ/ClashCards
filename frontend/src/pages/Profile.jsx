import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { FaDownload } from 'react-icons/fa';
import '../css/Profile.css';
import defaultProfilePic from '../assets/fallback-profile-image.jpg';
import ProgressBarStatistics from '../components/ProgressBarStatistics.jsx';
import RadarChart from '../components/RadarChart.jsx';
import { useParams } from 'react-router-dom';
import getUsername from '../services/getUsername.js';
import profilePic from '../assets/profilepic.png';
import api from '../api.js';
import getEmail from '../services/getEmail.js';

const labels = ['WIN', 'ACC', 'PER', 'SPD', 'CON'];
const fullLabels = ['Winrate', 'Accuracy', 'Perseverance', 'Speed', 'Consistency'];

const performanceTitles = {
    0: "Fresh Recruit",
    10: "Barely Trying",
    20: "Rookie in Training",
    30: "Persistent Learner",
    40: "Improving Apprentice",
    50: "Consistent Striver",
    60: "Resilient Achiever",
    70: "Reliable Performer",
    80: "Elite Competitor",
    90: "Master Strategist",
    100: "Flashcard Champion"
};

// a / (a + b) as a whole-number percentage; 0 when there is no data yet
const percent = (a, b) => (a + b > 0 ? Math.round((a / (a + b)) * 100) : 0);
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

// Turn the raw numbers from the server into the five chart values and a title
const buildStats = (data) => {
    const hasBattles = data.finish + data.unfinish > 0;

    const progressArr = [
        percent(data.wins, data.lose),         // Winrate
        percent(data.right, data.wrong),       // Accuracy
        percent(data.finish, data.unfinish),   // Perseverance
        // data.avg is the % of the time limit used, so faster play = higher Speed
        hasBattles ? clamp(100 - data.avg) : 0,
        clamp(data.cons),                      // Consistency
    ];

    const average = progressArr.reduce((sum, n) => sum + n, 0) / progressArr.length;
    const tier = hasBattles ? Math.max(10, Math.floor(average / 10) * 10) : 0;

    return { progressArr, title: performanceTitles[tier] };
};

function Profile() {
    const { user_id } = useParams();
    const [profile, setProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const statsRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setIsLoading(true);
            try {
                const [username, email, response] = await Promise.all([
                    getUsername(user_id),
                    getEmail(user_id),
                    api.get(`/users/${user_id}`),
                ]);
                if (cancelled) return;

                const { progressArr, title } = buildStats(response.data);
                setProfile({
                    username: username || 'Unknown User',
                    email: email || 'No Email',
                    profilePic,
                    title,
                    progressArr,
                });
            } catch (error) {
                console.error('Error fetching profile:', error);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        load();
        return () => { cancelled = true; };
    }, [user_id]);

    const handleImageError = (e) => {
        e.target.onerror = null;
        e.target.src = defaultProfilePic;
        e.target.className = "profile-pic fallback-pic";
    };

    const downloadPDF = () => {
        const input = statsRef.current;
        const originalBackground = input.style.backgroundColor;

        input.style.backgroundColor = '#11234b';

        html2canvas(input, { scale: 2 }).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save('profile-stats.pdf');

            input.style.backgroundColor = originalBackground;
        });
    };

    if (!isLoading && !profile) {
        return (
            <div className="profile-page">
                <div className="profile-nav-bar">
                    <div className="profile-title">Profile</div>
                </div>
                <div className="profile-content">Could not load this profile.</div>
            </div>
        );
    }

    return (
        <div className="profile-page">
            <div className="profile-nav-bar">
                <div className="profile-title">
                    Profile
                </div>
            </div>
            <div className='profile-content'>
                <div className="profile-info-container">
                    <div className='user-profile-container'>
                        <div className='user-profile'>
                            <div className='profile-pic-container'>
                                {isLoading ? (
                                    <div className="skeleton" style={{ width: '100%', height: '100%', borderRadius: '50%' }}>
                                        <div className="skeleton-shimmer" />
                                    </div>
                                ) : (
                                    <img
                                        src={profile.profilePic}
                                        alt={`${profile.username}'s profile`}
                                        className="profile-pic"
                                        onError={handleImageError}
                                    />
                                )}
                            </div>
                            <div className='username-display'>
                                {isLoading ? (
                                    <div className="skeleton" style={{ width: '60%', height: '20px', borderRadius: '4px', marginTop: '1rem' }}>
                                        <div className="skeleton-shimmer" />
                                    </div>
                                ) : (
                                    <h2>{profile.title}</h2>
                                )}
                            </div>
                        </div>
                        <div className='user-details-container'>
                            {[
                                { label: 'Name', content: profile?.username },
                                { label: 'Email', content: profile?.email }
                            ].map(({ label, content }) => (
                                <div className='user-info-container' key={label}>
                                    <span className='user-details-label'>{label}</span>
                                    {isLoading ? (
                                        <div className="skeleton" style={{ width: '80%', height: '16px', marginTop: '0.5rem' }}>
                                            <div className="skeleton-shimmer" />
                                        </div>
                                    ) : (
                                        <span className='user-detail-content'>{content}</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="profile-stats" ref={statsRef}>
                    <div className='stats-label-container'>
                        <span className='profile-stats-label'>Performance Statistics</span>
                        <button onClick={downloadPDF} className="download-btn" aria-label="Download PDF">
                            <FaDownload size={20} />
                        </button>
                    </div>

                    <div className='user-chart-container'>
                        {isLoading ? (
                            <div className="skeleton" style={{ height: '200px', width: '200px' }}>
                                <div className="skeleton-shimmer"></div>
                            </div>
                        ) : (
                            <RadarChart
                                userData={profile.progressArr}
                                labels={labels}
                                fullLabels={fullLabels}
                            />
                        )}
                    </div>
                    <div className='user-statistics-progress'>
                        {fullLabels.map((label, i) => (
                            <div className='statistics-container' key={label}>
                                <div className='progress-bar-label'>{label}:</div>
                                <div className='progress-bar-container'>
                                    {isLoading ? (
                                        <div className="skeleton progress-skeleton">
                                            <div className="skeleton-shimmer"></div>
                                        </div>
                                    ) : (
                                        <ProgressBarStatistics progressPercentage={profile.progressArr[i]} />
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Profile;
