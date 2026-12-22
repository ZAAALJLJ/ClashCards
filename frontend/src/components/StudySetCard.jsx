import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdDelete, MdContentCopy } from 'react-icons/md';
import '../css/StudySetCard.css'; // legacy file: CreateFlashcard still uses its .card-btn
import '../css/Library.css';
import Modal from './Modal';
import api from '../api';

// Picks a colour and a shape from the set id, so a set always looks the same.
function styleFor(id) {
    const text = String(id);
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
        hash = (hash * 31 + text.charCodeAt(i)) % 9973;
    }
    return { tone: hash % 5, shape: Math.floor(hash / 5) % 5 };
}

function StudySetCard({ userID, props, refreshSets }) {
    const navigate = useNavigate();
    const { title } = props;
    const { tone, shape } = styleFor(props.id);

    const [showModal, setShowModal] = useState(false);
    const [copyMessage, setCopyMessage] = useState('');

    const goStudySet = () => {
        navigate(`/studyset/${userID}/${props.id}`);
    };

    const deleteStudyset = async () => {
        setShowModal(false);
        try {
            await api.delete(`studysets/${props.id}`);
            refreshSets();
        } catch (error) {
            console.error('Error deleting studyset:', error);
        }
    };

    const copyStudySetId = () => {
        navigator.clipboard.writeText(props.id)
            .then(() => {
                setCopyMessage('Copied!');
                setTimeout(() => setCopyMessage(''), 2000);
            })
            .catch((error) => {
                console.error('Error copying text: ', error);
            });
    };

    return (
        <article className="lib-card">
            <button type="button" className="lib-card__main" onClick={goStudySet}>
                <span className={`lib-card__cover lib-tone-${tone}`}>
                    <span className={`lib-card__shape lib-shape-${shape}`}>
                        {title ? title.charAt(0).toUpperCase() : '?'}
                    </span>
                </span>
                <span className="lib-card__title">{title}</span>
            </button>

            <div className="lib-card__footer">
                <span className="lib-card__id" title={`Study set ID: ${props.id}`}>
                    ID {String(props.id).slice(0, 8)}
                </span>
                <button
                    type="button"
                    className="lib-icon-btn"
                    onClick={copyStudySetId}
                    aria-label={`Copy ID of ${title}`}
                >
                    <MdContentCopy />
                </button>
                <span className="lib-card__copied" role="status">{copyMessage}</span>
                <button
                    type="button"
                    className="lib-icon-btn lib-icon-btn--danger"
                    onClick={() => setShowModal(true)}
                    aria-label={`Delete ${title}`}
                >
                    <MdDelete />
                </button>
            </div>

            <Modal
                show={showModal}
                onClose={() => setShowModal(false)}
                onSubmit={deleteStudyset}
                title="Delete Study Set?"
                bodyText={`Are you sure you want to delete "${title}"? This action cannot be undone.`}
                cancelText="Cancel"
                submitText="Delete"
                type="delete"
            />
        </article>
    );
}

export default StudySetCard;