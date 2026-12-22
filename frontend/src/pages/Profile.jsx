import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { FaDownload } from 'react-icons/fa';
import '../css/ProfilePage.css';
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
        e.target.className = "pf-avatar__img";
    };

    const downloadPDF = () => {
        const input = statsRef.current;
        if (!input) return;
        // paint the PDF with the panel's own theme colour
        const background = getComputedStyle(input).backgroundColor;

        html2canvas(input, { scale: 2, backgroundColor: background }).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save('profile-stats.pdf');
        });
    };

    if (!isLoading && !profile) {
        return (
            <div className="pf-page">
                <h1 className="pf-title">Profile</h1>
                <div className="pf-panel pf-error">Could not load this profile.</div>
            </div>
        );
    }

    const statColors = ['lime', 'violet', 'pink', 'orange', 'green'];

    return (
        <div className="pf-page">
            <h1 className="pf-title">Profile</h1>

            <div className="pf-layout">
                <section className="pf-panel pf-identity" aria-label="Player info">
                    <div className="pf-avatar">
                        {isLoading ? (
                            <div className="pf-skel pf-skel--circle" />
                        ) : (
                            <img
                                src={profile.profilePic}
                                alt={`${profile.username}'s profile`}
                                className="pf-avatar__img"
                                onError={handleImageError}
                            />
                        )}
                    </div>

                    {isLoading ? (
                        <div className="pf-skel pf-skel--chip" />
                    ) : (
                        <span className="pf-rank">{profile.title}</span>
                    )}

                    <dl className="pf-details">
                        {[
                            { label: 'Name', content: profile?.username },
                            { label: 'Email', content: profile?.email },
                        ].map(({ label, content }) => (
                            <div className="pf-detail" key={label}>
                                <dt>{label}</dt>
                                <dd>{isLoading ? <span className="pf-skel pf-skel--line" /> : content}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className="pf-panel pf-stats" ref={statsRef} aria-label="Performance statistics">
                    <div className="pf-stats__head">
                        <h2>Performance statistics</h2>
                        <button type="button" onClick={downloadPDF} className="cc-btn pf-download" aria-label="Download PDF" title="Download as PDF">
                            <FaDownload aria-hidden="true" /> PDF
                        </button>
                    </div>

                    <div className="pf-chart">
                        {isLoading ? (
                            <div className="pf-skel pf-skel--circle pf-skel--chart" />
                        ) : (
                            <RadarChart
                                userData={profile.progressArr}
                                labels={labels}
                                fullLabels={fullLabels}
                            />
                        )}
                    </div>

                    <ul className="pf-bars">
                        {fullLabels.map((label, i) => (
                            <li className="pf-bar" key={label}>
                                <span className="pf-bar__label">{label}</span>
                                {isLoading ? (
                                    <span className="pf-skel pf-skel--line pf-bar__skel" />
                                ) : (
                                    <>
                                        <ProgressBarStatistics progressPercentage={profile.progressArr[i]} color={statColors[i]} />
                                        <span className="pf-bar__value">{profile.progressArr[i]}%</span>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}

export default Profile;