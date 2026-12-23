import { Navigate, useParams } from 'react-router-dom';

// Reads the saved login. Returns null when there is none or it is unusable.
const readUser = () => {
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        return user && user.token && user.userId ? user : null;
    } catch {
        return null;
    }
};

// A JWT is three base64 parts; the middle one holds the expiry time (exp, in seconds).
// This only reads it so we can send people to login early. The server still checks it for real.
const isExpired = (token) => {
    try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
    } catch {
        return true; // not a readable token, treat as logged out
    }
};

// Wrap any page that needs a logged-in user:  <ProtectedRoute><Home /></ProtectedRoute>
function ProtectedRoute({ children }) {
    const { user_id } = useParams();
    const user = readUser();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (isExpired(user.token)) {
        try { localStorage.removeItem('user'); } catch { /* ignore */ }
        return <Navigate to="/login" replace state={{ notice: 'Your session expired. Please log in again.' }} />;
    }

    // Someone else's page: send them to their own library instead.
    if (user_id && user_id !== user.userId) {
        return <Navigate to={`/${user.userId}`} replace />;
    }

    return children;
}

export default ProtectedRoute;