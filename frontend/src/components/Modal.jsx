import React, { useState } from 'react';
import { Link } from "react-router-dom";
import '../css/Modal.css';

const ModalInner = ({ 
  onClose, 
  onSubmit, 
  title, 
  bodyText, 
  inputField, 
  cancelText, 
  submitText, 
  placeholder, 
  type,
  onChange, 
  client_id, 
  errorText
}) => {
    const [inputValue, setInputValue] = useState('');
    const [isReady, setIsReady] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (inputField && !inputValue.trim()) {
            return;
        } else {
            if (inputField) {
                onSubmit(inputValue);
                setInputValue('');
            } else {
                onSubmit();
            }
        }
    };

    const handleReadyClick = () => {
        setIsReady(true); 
        onSubmit(); 
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && inputValue.trim() === '') {
            e.preventDefault();
        }
    };

    return (
        <div 
            className="modal-overlay" 
            onClick={(e) => {
                if (type !== 'confirm' && !e.target.closest('.modal-leave')) {
                    onClose();
                }
            }} 
        >

            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h3>{title}</h3>
                {bodyText && bodyText.split('\n').map((line, idx) => (
                    <p key={idx}>{line}</p>
                ))}
                {inputField && (
                    <form onSubmit={handleSubmit}>
                        <input
                            type="text"
                            autoFocus
                            placeholder={placeholder || "Enter study set name"} 
                            value={inputValue}
                            onChange={(e) => {
                                setInputValue(e.target.value);
                                if (onChange) onChange(e.target.value); // Notify parent
                            }}     
                            onKeyDown={handleKeyDown}                   
                        />
                    </form>
                )}

                {errorText && (<div className="modal-error-text">{errorText}</div>)}

                <div className="modal-buttons">
                    {type === 'leave' ? (
                        <>
                            <button className="modal-continue" onClick={onSubmit}>
                                Continue Battle
                            </button>
                            <Link to={`/${client_id}`} className="modal-leave">
                                Leave Battle
                            </Link>
                        </>
                    ) : type === 'delete' ? (
                        <>
                           <button className="modal-continue" onClick={onClose}>
                                {cancelText || 'Cancel'}
                            </button>
                            <button className="modal-delete" onClick={onSubmit}>
                                {submitText || 'Delete'}
                            </button>
                        </>
                    ) : type === 'confirm' ? (
                        <>
                             {cancelText && (
                                <Link to={`/${client_id}`} className="modal-leave">
                                    {cancelText}
                                </Link>
                            )}
                            <button 
                                className={`modal-submit ${isReady ? 'ready' : ''}`} 
                                onClick={handleReadyClick} 
                                disabled={isReady}
                            >
                                {isReady ? 'Ready' : submitText || 'Start'}
                            </button>

                        </>
                    ) :  (
                        <>
                            <button className="modal-cancel" onClick={onClose}>
                                {cancelText || 'Cancel'}
                            </button>
                            <button 
                              className="modal-submit" 
                              onClick={() => onSubmit(inputValue)} 
                            >
                                {submitText || 'Submit'}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// Hooks must not come after an early return, so the open/closed check lives
// in this wrapper and the form state resets every time the modal opens.
const Modal = (props) => (props.show ? <ModalInner {...props} /> : null);

export default Modal;