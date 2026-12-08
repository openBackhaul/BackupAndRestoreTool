import { useState, useCallback } from "react";

/**
 * Custom hook for managing filter state with localStorage persistence.
 * Mirrors usePaginationState pattern for consistency.
 *
 * @param {string} pageKey - Unique key for this page (e.g., 'ne-restore-job-management')
 * @param {Object} defaultFilters - Default filter values
 * @returns {Object} { filters, setFilters, clearFilters }
 */
export const useFilterState = (pageKey, defaultFilters = {}) => {

  const [filters, setFiltersState] = useState(()=>({
    ...defaultFilters
  }));

  const setFilters = useCallback(updater => {
      setFiltersState(prev => typeof updater === "function" ? updater(prev) : updater);
    },[]);

  const clearFilters = useCallback(() => {
    setFiltersState({ ...defaultFilters });
  }, [defaultFilters]);

  return { filters, setFilters, clearFilters };
};
