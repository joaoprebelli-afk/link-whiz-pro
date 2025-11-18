import { useRef, useEffect, useState } from "react";
import { useMotionValue, useSpring } from "framer-motion";
import { usePinch, useWheel, useDrag } from "@use-gesture/react";

interface UsePinchZoomPanProps {
  isActive: boolean;
  onReset?: () => void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeDown?: () => void;
}

export const usePinchZoomPan = ({ 
  isActive, 
  onReset,
  onSwipeLeft,
  onSwipeRight,
  onSwipeDown
}: UsePinchZoomPanProps) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [lastTap, setLastTap] = useState(0);

  // Motion values for smooth, GPU-accelerated transforms
  const scale = useMotionValue(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Spring animation for smooth reset
  const springConfig = { damping: 25, stiffness: 200 };
  const scaleSpring = useSpring(scale, springConfig);
  const xSpring = useSpring(x, springConfig);
  const ySpring = useSpring(y, springConfig);

  // Reset zoom and position
  const resetZoom = () => {
    scale.set(1);
    x.set(0);
    y.set(0);
    onReset?.();
  };

  // Reset when component becomes inactive
  useEffect(() => {
    if (!isActive) {
      resetZoom();
    }
  }, [isActive]);

  // Calculate boundaries to prevent image from going out of view
  const getBoundaries = (currentScale: number) => {
    if (!imageRef.current || !containerRef.current) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };

    const containerRect = containerRef.current.getBoundingClientRect();
    const imageRect = imageRef.current.getBoundingClientRect();
    
    const baseWidth = imageRect.width / scale.get();
    const baseHeight = imageRect.height / scale.get();
    
    const scaledWidth = baseWidth * currentScale;
    const scaledHeight = baseHeight * currentScale;

    const maxX = Math.max(0, (scaledWidth - containerRect.width) / 2);
    const maxY = Math.max(0, (scaledHeight - containerRect.height) / 2);

    return { minX: -maxX, maxX, minY: -maxY, maxY };
  };

  // Constrain position within boundaries
  const constrainPosition = (currentX: number, currentY: number, currentScale: number) => {
    if (currentScale <= 1) {
      return { x: 0, y: 0 };
    }
    const { minX, maxX, minY, maxY } = getBoundaries(currentScale);
    return {
      x: Math.max(minX, Math.min(maxX, currentX)),
      y: Math.max(minY, Math.min(maxY, currentY))
    };
  };

  // Double tap to zoom - ONLY with 1 finger
  const handleDoubleTap = (event: React.TouchEvent | React.MouseEvent) => {
    // CRITICAL: Ignore if multi-touch (pinch gesture)
    if ('touches' in event && event.touches.length > 1) {
      return;
    }
    
    event.preventDefault();
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (now - lastTap < DOUBLE_TAP_DELAY && now - lastTap > 0) {
      // Double tap detected - reset lastTap to prevent triple tap
      setLastTap(0);
      
      const currentScale = scale.get();
      
      if (currentScale > 1) {
        // Zoom out
        resetZoom();
      } else {
        // Zoom in to 2x at tap position
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;

        const clientX = 'touches' in event ? event.touches[0].clientX : event.clientX;
        const clientY = 'touches' in event ? event.touches[0].clientY : event.clientY;

        const focalX = clientX - rect.left - rect.width / 2;
        const focalY = clientY - rect.top - rect.height / 2;

        const newScale = 2;
        const newX = -focalX * (newScale - 1);
        const newY = -focalY * (newScale - 1);

        const constrained = constrainPosition(newX, newY, newScale);

        scale.set(newScale);
        x.set(constrained.x);
        y.set(constrained.y);
      }
    } else {
      // First tap - just record the time
      setLastTap(now);
    }
  };

  // Pinch gesture with focal point zoom
  usePinch(
    ({ origin: [ox, oy], first, offset: [s], memo }) => {
      if (!isActive) return memo;
      
      if (first) {
        const initialScale = scale.get();
        const initialX = x.get();
        const initialY = y.get();
        return { initialScale, initialX, initialY, initialOriginX: ox, initialOriginY: oy };
      }

      if (!memo || !containerRef.current) return memo;

      const newScale = Math.max(1, Math.min(3, s));
      const containerRect = containerRef.current.getBoundingClientRect();
      
      const focalX = ox - containerRect.left - containerRect.width / 2;
      const focalY = oy - containerRect.top - containerRect.height / 2;

      const scaleDelta = newScale / memo.initialScale;
      const newX = focalX + (memo.initialX - focalX) * scaleDelta;
      const newY = focalY + (memo.initialY - focalY) * scaleDelta;

      const constrained = constrainPosition(newX, newY, newScale);
      
      x.set(constrained.x);
      y.set(constrained.y);
      scale.set(newScale);

      return memo;
    },
    {
      target: containerRef,
      scaleBounds: { min: 1, max: 3 },
      rubberband: true,
      eventOptions: { passive: false },
      enabled: isActive
    }
  );

  // Drag gesture for panning when zoomed OR swiping when not zoomed
  useDrag(
    ({ pinching, cancel, offset: [ox, oy], direction: [dx, dy], movement: [mx, my], velocity: [vx, vy], last, tap }) => {
      if (!isActive) return;
      if (pinching) return cancel();
      
      const currentScale = scale.get();
      
      if (currentScale > 1) {
        // Panning when zoomed
        const constrained = constrainPosition(ox, oy, currentScale);
        x.set(constrained.x);
        y.set(constrained.y);
      } else {
        // Swipe gestures when not zoomed
        if (last && !tap) {
          const SWIPE_THRESHOLD = 50;
          const SWIPE_VELOCITY = 0.3;
          
          const absX = Math.abs(mx);
          const absY = Math.abs(my);

          // Horizontal swipe (change image)
          if (absX > absY && absX > SWIPE_THRESHOLD && Math.abs(vx) > SWIPE_VELOCITY) {
            if (dx > 0) {
              onSwipeRight?.();
            } else {
              onSwipeLeft?.();
            }
          }
          // Vertical swipe down (close modal)
          else if (absY > absX && dy > 0 && absY > SWIPE_THRESHOLD * 2 && vy > SWIPE_VELOCITY) {
            onSwipeDown?.();
          }

          // Reset position
          x.set(0);
          y.set(0);
        } else if (!tap) {
          // Preview swipe movement (but not on tap)
          x.set(ox * 0.3);
          y.set(oy * 0.3);
        }
      }
    },
    {
      target: containerRef,
      from: () => [x.get(), y.get()],
      eventOptions: { passive: false },
      enabled: isActive,
      filterTaps: true
    }
  );

  // Wheel gesture for desktop zoom
  useWheel(
    ({ delta: [, dy] }) => {
      if (!isActive) return;
      
      const currentScale = scale.get();
      const newScale = Math.max(1, Math.min(3, currentScale - dy * 0.01));
      
      if (newScale <= 1) {
        resetZoom();
      } else {
        scale.set(newScale);
        const constrained = constrainPosition(x.get(), y.get(), newScale);
        x.set(constrained.x);
        y.set(constrained.y);
      }
    },
    {
      target: containerRef,
      eventOptions: { passive: false },
      enabled: isActive
    }
  );

  return {
    imageRef,
    containerRef,
    scaleSpring,
    xSpring,
    ySpring,
    resetZoom,
    handleDoubleTap
  };
};
