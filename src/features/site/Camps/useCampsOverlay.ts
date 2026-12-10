import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CampRecord } from '@/content/schema';

export interface UseCampsOverlayOptions {
  camps: readonly CampRecord[];
  previewMode?: boolean;
}

interface OverlayHistoryState {
  swanOverlay?: 'camps-sheet' | 'camp-story';
}

function getOverlayFromHistoryState(state: unknown): OverlayHistoryState['swanOverlay'] {
  if (typeof state === 'object' && state !== null && 'swanOverlay' in state) {
    const val = (state as OverlayHistoryState).swanOverlay;
    if (val === 'camps-sheet' || val === 'camp-story') return val;
  }
  return undefined;
}

export function useCampsOverlay({ camps, previewMode = false }: UseCampsOverlayOptions) {
  const [allCampsOpen, setAllCampsOpen] = useState(false);
  const [sheetActive, setSheetActive] = useState(false);
  const [sheetOriginY, setSheetOriginY] = useState(0);
  const [selectedCampId, setSelectedCampId] = useState<string | null>(null);
  const [selectedCampFallback, setSelectedCampFallback] = useState<CampRecord | null>(null);

  const returnFocusRef = useRef<HTMLButtonElement>(null);
  const sheetHistoryPushedRef = useRef(false);
  const storyHistoryPushedRef = useRef(false);

  const selectedCamp = useMemo(() => {
    if (!selectedCampId) return null;
    return camps.find((item) => item.id === selectedCampId) ?? selectedCampFallback;
  }, [camps, selectedCampFallback, selectedCampId]);

  const openAllCamps = useCallback(() => {
    const scrollTop = typeof window !== 'undefined' ? window.scrollY : 0;
    setSheetOriginY(scrollTop);
    setSheetActive(true);
    setAllCampsOpen(true);

    if (!previewMode && typeof window !== 'undefined' && !sheetHistoryPushedRef.current) {
      const currentState =
        typeof window.history.state === 'object' && window.history.state !== null
          ? (window.history.state as Record<string, unknown>)
          : {};
      window.history.pushState(
        { ...currentState, swanOverlay: 'camps-sheet' },
        '',
        window.location.href,
      );
      sheetHistoryPushedRef.current = true;
    }
  }, [previewMode]);

  const closeAllCamps = useCallback(() => {
    setSelectedCampId(null);
    setSelectedCampFallback(null);
    setAllCampsOpen(false);

    if (!previewMode && typeof window !== 'undefined') {
      const stepsToPop =
        (storyHistoryPushedRef.current ? 1 : 0) + (sheetHistoryPushedRef.current ? 1 : 0);
      storyHistoryPushedRef.current = false;
      sheetHistoryPushedRef.current = false;
      if (stepsToPop === 1) {
        window.history.back();
      } else if (stepsToPop > 1) {
        window.history.go(-stepsToPop);
      }
    }
  }, [previewMode]);

  const openCampStory = useCallback(
    (camp: CampRecord) => {
      setSelectedCampId(camp.id);
      setSelectedCampFallback(camp);

      if (!previewMode && typeof window !== 'undefined' && !storyHistoryPushedRef.current) {
        const currentState =
          typeof window.history.state === 'object' && window.history.state !== null
            ? (window.history.state as Record<string, unknown>)
            : {};
        window.history.pushState(
          { ...currentState, swanOverlay: 'camp-story' },
          '',
          window.location.href,
        );
        storyHistoryPushedRef.current = true;
      }
    },
    [previewMode],
  );

  const closeCampStory = useCallback(() => {
    setSelectedCampId(null);
    setSelectedCampFallback(null);

    if (!previewMode && typeof window !== 'undefined' && storyHistoryPushedRef.current) {
      storyHistoryPushedRef.current = false;
      window.history.back();
    }
  }, [previewMode]);

  const handleSheetExitComplete = useCallback(() => {
    setSheetActive(false);
  }, []);

  useEffect(() => {
    if (allCampsOpen || !sheetActive) return;
    const fallbackTimer = window.setTimeout(() => {
      setSheetActive(false);
    }, 700);
    return () => window.clearTimeout(fallbackTimer);
  }, [allCampsOpen, sheetActive]);

  useEffect(() => {
    if (previewMode || typeof window === 'undefined') return;

    const handlePopState = (event: PopStateEvent) => {
      const layer = getOverlayFromHistoryState(event.state);

      if (storyHistoryPushedRef.current && layer !== 'camp-story') {
        storyHistoryPushedRef.current = false;
        setSelectedCampId(null);
        setSelectedCampFallback(null);
        return;
      }

      if (sheetHistoryPushedRef.current && layer !== 'camps-sheet' && layer !== 'camp-story') {
        sheetHistoryPushedRef.current = false;
        setAllCampsOpen(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [previewMode]);

  return {
    allCampsOpen,
    sheetActive,
    sheetOriginY,
    selectedCamp,
    returnFocusRef,
    openAllCamps,
    closeAllCamps,
    openCampStory,
    closeCampStory,
    handleSheetExitComplete,
  };
}
