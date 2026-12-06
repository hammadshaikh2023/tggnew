import React, { useState, useEffect, useCallback, useRef } from 'react';

interface UseSidebarResizeOptions {
  storageKey: string;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  collapsed?: boolean;
}

export function useSidebarResize({
  storageKey,
  defaultWidth = 280,
  minWidth = 200,
  maxWidth = 440,
  collapsed = false,
}: UseSidebarResizeOptions) {
  const clampWidth = useCallback(
    (w: number) => Math.min(maxWidth, Math.max(minWidth, Math.round(w))),
    [minWidth, maxWidth]
  );

  const [width, setWidth] = useState<number>(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = Number(raw);
          if (Number.isFinite(parsed) && parsed > 0) {
            return Math.min(maxWidth, Math.max(minWidth, Math.round(parsed)));
          }
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return clampWidth(defaultWidth);
  });

  const [isResizing, setIsResizing] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(width);
  const latestWidthRef = useRef(width);

  useEffect(() => {
    latestWidthRef.current = width;
  }, [width]);

  const persistWidth = useCallback(
    (nextWidth: number) => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(storageKey, String(nextWidth));
        }
      } catch {
        // Ignore storage write errors
      }
    },
    [storageKey]
  );

  const resetWidth = useCallback(() => {
    const next = clampWidth(defaultWidth);
    setWidth(next);
    persistWidth(next);
  }, [clampWidth, defaultWidth, persistWidth]);

  useEffect(() => {
    if (!isResizing) return;

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handleMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - startXRef.current;
      const next = clampWidth(startWidthRef.current + delta);
      latestWidthRef.current = next;
      setWidth(next);
    };

    const stopResizing = () => {
      setIsResizing(false);
      persistWidth(latestWidthRef.current);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopResizing);
    window.addEventListener('blur', stopResizing);

    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopResizing);
      window.removeEventListener('blur', stopResizing);
    };
  }, [isResizing, clampWidth, persistWidth]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (collapsed || e.button !== 0) return;
      e.preventDefault();
      startXRef.current = e.clientX;
      startWidthRef.current = width;
      setIsResizing(true);
    },
    [collapsed, width]
  );

  return {
    width,
    isResizing,
    resetWidth,
    handleProps: {
      onMouseDown: handleMouseDown,
      onDoubleClick: resetWidth,
      role: 'separator' as const,
      'aria-orientation': 'vertical' as const,
      'aria-label': 'Resize sidebar width',
      'aria-valuemin': minWidth,
      'aria-valuemax': maxWidth,
      'aria-valuenow': width,
      title: 'Drag to resize sidebar • Double-click to reset width',
    },
  };
}
