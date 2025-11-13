import { motion, useInView } from "framer-motion";
import { useRef, ReactNode } from "react";

interface MotionWrapperProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  disableOnMobile?: boolean;
}

export const MotionWrapper = ({
  children,
  delay = 0,
  className = "",
  disableOnMobile = true,
}: MotionWrapperProps) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  // Detect mobile/slow devices
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const shouldAnimate = !disableOnMobile || !isMobile;

  if (!shouldAnimate) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.35, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const MotionStagger = ({
  children,
  className = "",
  staggerDelay = 0.1,
}: {
  children: ReactNode[];
  className?: string;
  staggerDelay?: number;
}) => {
  return (
    <div className={className}>
      {children.map((child, index) => (
        <MotionWrapper key={index} delay={index * staggerDelay}>
          {child}
        </MotionWrapper>
      ))}
    </div>
  );
};
