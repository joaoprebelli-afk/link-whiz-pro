import { useRef, useEffect } from "react";
import { useMotionValue, useSpring } from "framer-motion";
import { usePinch, useWheel, useDrag } from "@use-gesture/react";

interface UsePinchZoomPanProps {
  isActive: boolean;
  onReset?: () => void;
}

export const usePinchZoomPan = ({ isActive, onReset }: UsePinchZoomPanProps) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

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

  // Drag gesture for panning when zoomed
  useDrag(
    ({ pinching, cancel, offset: [ox, oy] }) => {
      if (!isActive) return;
      if (pinching) return cancel();
      
      const currentScale = scale.get();
      
      if (currentScale > 1) {
        const constrained = constrainPosition(ox, oy, currentScale);
        x.set(constrained.x);
        y.set(constrained.y);
      }
    },
    {
      target: containerRef,
      from: () => [x.get(), y.get()],
      eventOptions: { passive: false },
      enabled: isActive
    }
  );

  // Mouse wheel zoom with focal point
  useWheel(
    ({ delta: [, dy], event }) => {
      if (!isActive || !containerRef.current) return;
      
      event.preventDefault();
      
      const currentScale = scale.get();
      const currentX = x.get();
      const currentY = y.get();
      
      const newScale = Math.max(1, Math.min(3, currentScale - dy * 0.005));
      
      if (newScale === 1) {
        x.set(0);
        y.set(0);
        scale.set(1);
      } else {
        const containerRect = containerRef.current.getBoundingClientRect();
        const mouseEvent = event as WheelEvent;
        const mouseX = mouseEvent.clientX - containerRect.left - containerRect.width / 2;
        const mouseY = mouseEvent.clientY - containerRect.top - containerRect.height / 2;
        
        const scaleDelta = newScale / currentScale;
        const newX = mouseX + (currentX - mouseX) * scaleDelta;
        const newY = mouseY + (currentY - mouseY) * scaleDelta;
        
        const constrained = constrainPosition(newX, newY, newScale);
        
        x.set(constrained.x);
        y.set(constrained.y);
        scale.set(newScale);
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
    resetZoom
  };
};
