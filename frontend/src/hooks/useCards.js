import { useEffect, useState } from "react";
import api from "../api";

// Loads the flashcards of a study set.
// Returns { cards, status } where status is 'loading', 'ready' or 'error'.
const useCards = (studyset_id) => {
    const [state, setState] = useState({ cards: [], status: 'loading' });

    useEffect(() => {
        if (!studyset_id) return;
        let cancelled = false;

        const fetchCards = async () => {
            try {
                const response = await api.get(`/flashcards/${studyset_id}`);
                if (!cancelled) setState({ cards: response.data, status: 'ready' });
            } catch (error) {
                console.error('Error fetching cards:', error);
                if (!cancelled) setState({ cards: [], status: 'error' });
            }
        };

        fetchCards();
        return () => { cancelled = true; };
    }, [studyset_id]);

    return state;
};

export default useCards;