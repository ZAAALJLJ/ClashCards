import { useEffect, useState } from "react";
import api from "../api";

// Loads the title of a study set. Returns '' until it arrives.
const useStudysetTitle = (studyset_id) => {
    const [title, setTitle] = useState('');

    useEffect(() => {
        if (!studyset_id) return;
        let cancelled = false;

        const fetchTitle = async () => {
            try {
                const response = await api.get(`/studysets/${studyset_id}`);
                if (!cancelled) setTitle(response.data.title);
            } catch (error) {
                console.error('Error fetching studyset title:', error);
            }
        };

        fetchTitle();
        return () => { cancelled = true; };
    }, [studyset_id]);

    return title;
};

export default useStudysetTitle;