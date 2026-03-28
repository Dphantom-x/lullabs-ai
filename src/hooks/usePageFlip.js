import { useState, useCallback, useRef } from 'react';

export function usePageFlip(totalPages) {
  const [currentPage, setCurrentPage] = useState(0);
  const [direction, setDirection] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const touchStartRef = useRef(null);

  const goToPage = useCallback((pageIndex) => {
    if (isAnimating || pageIndex < 0 || pageIndex >= totalPages) return;
    setDirection(pageIndex > currentPage ? 'next' : 'prev');
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentPage(pageIndex);
      setIsAnimating(false);
    }, 400);
  }, [currentPage, totalPages, isAnimating]);

  const nextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const prevPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const onTouchStart = useCallback((e) => {
    touchStartRef.current = e.touches[0].clientX;
  }, []);

  const onTouchEnd = useCallback((e) => {
    if (touchStartRef.current === null) return;
    const diff = touchStartRef.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) nextPage();
      else prevPage();
    }
    touchStartRef.current = null;
  }, [nextPage, prevPage]);

  const onKeyDown = useCallback((e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') nextPage();
    if (e.key === 'ArrowLeft') prevPage();
  }, [nextPage, prevPage]);

  return {
    currentPage,
    direction,
    isAnimating,
    goToPage,
    nextPage,
    prevPage,
    onTouchStart,
    onTouchEnd,
    onKeyDown,
    isFirstPage: currentPage === 0,
    isLastPage: currentPage === totalPages - 1,
    totalPages
  };
}
