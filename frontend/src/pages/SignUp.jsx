import React, { useState } from 'react';
import { FaCheck, FaEye, FaEyeSlash } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import '../css/theme.css';
import '../css/Auth.css';
import api from '../api';
import AuthShowcase from '../components/AuthShowcase';

function SignUp() {
    const navigate = useNavigate();
    const [user, setUser] = useState({ username: '', email: '', password: '' });
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const rules = [
        { label: '6+ characters', ok: user.password.length >= 6 },
        { label: 'Uppercase letter', ok: /[A-Z]/.test(user.password) },
        { label: 'Lowercase letter', ok: /[a-z]/.test(user.password) },
        { label: 'Number', ok: /[0-9]/.test(user.password) },
    ];
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email);
    const passwordsMatch = user.password === confirmPassword;

    const isFormValid =
        user.username.length >= 3 &&
        user.username.length <= 50 &&
        validEmail &&
        rules.every((r) => r.ok) &&
        passwordsMatch;

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setUser({ ...user, [name]: value });
        if (error) setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormValid || submitting) return;

        setError('');
        setSubmitting(true);
        try {
            await api.post('/signup/', { credentials: user }, {
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });
            // The account exists now; log in to get a session token.
            navigate('/login', { state: { notice: 'Account created! Log in to start battling.' } });
        } catch (err) {
            const detail = err.response?.data?.detail;
            if (err.response) {
                setError(typeof detail === 'string' ? detail : 'Could not create the account. Please check your details.');
            } else {
                setError('Error connecting to server. Please check that the server is running.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-page">
            <AuthShowcase tagline="Create your free account, build a flashcard set, and challenge your friends to a battle." />

            <section className="auth-form-wrap">
                <form className="cc-panel auth-form" onSubmit={handleSubmit} noValidate>
                    <div className="auth-form__head">
                        <h1>Create account</h1>
                        <p>Battles await you, challenger.</p>
                    </div>

                    {error && (
                        <div className="auth-alert auth-alert--error" role="alert">{error}</div>
                    )}

                    <div className="cc-field">
                        <label htmlFor="username">Username (3-50 characters)</label>
                        <input
                            className="cc-input"
                            type="text"
                            id="username"
                            name="username"
                            value={user.username}
                            onChange={handleInputChange}
                            autoComplete="username"
                            minLength={3}
                            maxLength={50}
                            required
                        />
                    </div>

                    <div className="cc-field">
                        <label htmlFor="email">Email</label>
                        <input
                            className="cc-input"
                            type="email"
                            id="email"
                            name="email"
                            value={user.email}
                            onChange={handleInputChange}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="cc-field">
                        <label htmlFor="password">Password</label>
                        <div className="auth-password">
                            <input
                                className="cc-input"
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                name="password"
                                value={user.password}
                                onChange={handleInputChange}
                                autoComplete="new-password"
                                required
                            />
                            <button
                                type="button"
                                className="auth-eye"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>
                        <ul className="auth-rules" aria-label="Password rules">
                            {rules.map((r) => (
                                <li key={r.label} className={r.ok ? 'is-ok' : ''}>
                                    {r.ok && <FaCheck aria-hidden="true" />}
                                    {r.label}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="cc-field">
                        <label htmlFor="confirmpassword">Confirm password</label>
                        <div className="auth-password">
                            <input
                                className={`cc-input${confirmPassword && !passwordsMatch ? ' is-error' : ''}`}
                                type={showConfirmPassword ? 'text' : 'password'}
                                id="confirmpassword"
                                name="confirmpassword"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                autoComplete="new-password"
                                required
                            />
                            <button
                                type="button"
                                className="auth-eye"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                            >
                                {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>
                        {confirmPassword && !passwordsMatch && (
                            <p className="auth-hint" role="status">Passwords do not match</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="cc-btn cc-btn--primary auth-submit"
                        disabled={!isFormValid || submitting}
                    >
                        {submitting ? 'Creating account...' : 'Sign up'}
                    </button>

                    <p className="auth-switch">
                        Already have an account? <Link to="/login">Log in</Link>
                    </p>
                </form>
            </section>
        </div>
    );
}

export default SignUp;