import { useEffect, useState } from "react";
import api from "../api";

// Loads the flashcards of a study set. Returns [] until they arrive.
const useCards = (studyset_id) => {
    const [flashcards, setFlashcards] = useState([]);

    useEffect(() => {
        if (!studyset_id) return;
        let cancelled = false;

        const fetchCards = async () => {
            try {
                const response = await api.get(`/flashcards/${studyset_id}`);
                if (!cancelled) setFlashcards(response.data);
            } catch (error) {
                console.error('Error fetching cards:', error);
            }
        };

        fetchCards();
        return () => { cancelled = true; };
    }, [studyset_id]);

    return flashcards;
};

export default useCards;