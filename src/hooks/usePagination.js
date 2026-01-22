import { useState, useCallback } from 'react';

export const usePagination = (initialPage = 1, initialLimit = 20) => {
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);
    const [recordsPerPage] = useState(initialLimit);

    const updatePagination = useCallback((pagination) => {
        if (pagination) {
            setCurrentPage(pagination.currentPage || 1);
            setTotalPages(pagination.totalPages || 1);
            setTotalRecords(pagination.totalRecords || 0);
        }
    }, []);

    const goToPage = useCallback((page) => {
        setCurrentPage(page);
    }, []);

    const resetPagination = useCallback(() => {
        setCurrentPage(1);
    }, []);

    return {
        currentPage,
        totalPages,
        totalRecords,
        recordsPerPage,
        updatePagination,
        goToPage,
        resetPagination
    };
};
