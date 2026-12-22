import React, { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import '../css/theme.css';
import '../css/Auth.css';
import api from '../api';
import AuthShowcase from '../components/AuthShowcase';

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const [showPassword, setShowPassword] = useState(false);
    const [user, setUser] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Message passed from the sign up page ("Account created!")
    const notice = location.state?.notice || '';

    const isFormValid =
        user.username.length >= 3 &&
        user.username.length <= 50 &&
        user.password.length >= 6;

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
            const response = await api.post('/login/', user);

            if (response.data && response.data.message === 'Login successful') {
                localStorage.setItem('user', JSON.stringify({
                    username: response.data.username,
                    email: response.data.email,
                    userId: response.data.user_id,
                    token: response.data.access_token
                }));
                navigate(`/${response.data.user_id}`);
            } else {
                setError('Unexpected response from the server. Please try again.');
            }
        } catch (err) {
            const detail = err.response?.data?.detail;
            if (err.response) {
                setError(typeof detail === 'string' ? detail : 'Invalid username or password');
            } else {
                setError('Error connecting to server. Please try again.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-page">
            <AuthShowcase tagline="Turn your flashcards into live head-to-head battles. Make a set, invite friends, race for the top." />

            <section className="auth-form-wrap">
                <form className="cc-panel auth-form" onSubmit={handleSubmit} noValidate>
                    <div className="auth-form__head">
                        <h1>Welcome back</h1>
                        <p>Log in to see your sets and battles.</p>
                    </div>

                    {notice && !error && (
                        <div className="auth-alert auth-alert--ok" role="status">{notice}</div>
                    )}
                    {error && (
                        <div className="auth-alert auth-alert--error" role="alert">{error}</div>
                    )}

                    <div className="cc-field">
                        <label htmlFor="username">Username</label>
                        <input
                            className={`cc-input${error ? ' is-error' : ''}`}
                            type="text"
                            id="username"
                            name="username"
                            value={user.username}
                            onChange={handleInputChange}
                            placeholder="your username"
                            autoComplete="username"
                            required
                        />
                    </div>

                    <div className="cc-field">
                        <label htmlFor="password">Password</label>
                        <div className="auth-password">
                            <input
                                className={`cc-input${error ? ' is-error' : ''}`}
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                name="password"
                                value={user.password}
                                onChange={handleInputChange}
                                placeholder="your password"
                                autoComplete="current-password"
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
                    </div>

                    <button
                        type="submit"
                        className="cc-btn cc-btn--primary auth-submit"
                        disabled={!isFormValid || submitting}
                    >
                        {submitting ? 'Logging in...' : 'Log in'}
                    </button>

                    <p className="auth-switch">
                        New here? <Link to="/signup">Create an account</Link>
                    </p>
                </form>
            </section>
        </div>
    );
}

export default Login;
