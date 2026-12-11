import axios from 'axios';

// Use environment variable for API base URL so it works locally and in deployment.
const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8002',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    },
    withCredentials: false
});

const getToken = () => {
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        return user?.token || null;
    } catch {
        return null;
    }
};

// Attach the login token to every request
api.interceptors.request.use(request => {
    const token = getToken();
    if (token) {
        request.headers.Authorization = `Bearer ${token}`;
    }
    return request;
});

// If the server says our token is bad or expired, log out
api.interceptors.response.use(
    response => response,
    error => {
        const url = error.config?.url || '';
        const isAuthPage = url.includes('/login') || url.includes('/signup');
        if (error.response?.status === 401 && !isAuthPage) {
            try { localStorage.removeItem('user'); } catch { /* ignore */ }
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;