import { useState, useCallback, useEffect } from "react";

/**
 * Custom hook for managing pagination state with localStorage persistence
 * Both page number and rows per page are saved and restored across navigation
 *
 * @param {string} pageKey - Unique key for this page (e.g., 'backup-scheduler', 'schedule-details')
 * @param {number} defaultSize - Default rows per page (e.g., 10 or 5)
 * @returns {Object} { page, rowsPerPage, setPage, setRowsPerPage }
 */

const isPositiveInteger = value => Number.isInteger(value) && value > 0;

export const usePaginationState = (pageKey, defaultSize = 10, {persistPage = false} = {}) => {
  const storageKey = `pagination_${pageKey}`;
  const getInitialState = () => {
    const stored = {};
    try {
      const value = localStorage.getItem(storageKey);
      if (value) {
        // const { page, rowsPerPage } = JSON.parse(stored);
        stored = JSON.parse(stored) || {};
        
        // return {
        //   page: page || 1,
        //   rowsPerPage: rowsPerPage || defaultSize,
        // };

      }
    } catch (error) {}
    return { 
      page: persistPage && isPositiveInteger(stored.page) ? stored.page : 1, 
      rowsPerPage: isPositiveInteger(stored.rowsPerPage) ? stored.rowsPerPage : defaultSize 
    };
  };

  const [state, setState] = useState(getInitialState());

  useEffect(()=>{
    try {
      const storedState = {
        rowsPerPage: state.rowsPerPage
      }
      if(persistPage){
        storedState.page = state.page
      }
      localStorage.setItem(storageKey, JSON.stringify(storedState));

    } catch (error) {
      
    }
  }, [
    storageKey, 
    persistPage, 
    state.page, 
    state.rowsPerPage]);

  const setPage = useCallback(newPage => {
      if(!isPositiveInteger(newPage)) return;
      setState(prevState => prevState.page === newPage ? prevState : {...prevState, page: newPage});  
    },[]);

  const setRowsPerPage = useCallback(newSize => {
        if(!isPositiveInteger(newSize)) return; 

        setState({
          page: 1,
          rowsPerPage: newSize,
        })
      },[]);

  return {
    page: state.page,
    rowsPerPage: state.rowsPerPage,
    setPage,
    setRowsPerPage,
  };
};
