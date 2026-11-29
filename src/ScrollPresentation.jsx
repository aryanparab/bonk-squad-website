import React, {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useRef,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

const ease = [0.22, 1, 0.36, 1];
const chapters = {
  about: ["01", "THE GAME", "#4568ff"],
  forms: ["02", "MASTER THE SWITCH", "#4568ff"],
  dizziness: ["03", "FIND YOUR BALANCE", "#e1ae70"],
  enemies: ["04", "KNOW YOUR ENEMY", "#f46a59"],
  dash: ["05", "MAKE YOUR MOVE", "#4568ff"],
  health: ["06", "KEEP IT GOING", "#a4e98d"],
};
const lineVariants = {
  hidden: { y: "108%", opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.8, ease } },
};
const copyVariants = {
  hidden: { y: 14, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease } },
};

function revealContent(children) {
  return Children.map(children, (child) => {
    if (!isValidElement(child) || typeof child.type !== "string") return child;
    if (child.type === "h2") {
      const lines = [[]];
      Children.forEach(child.props.children, (part) => {
        if (isValidElement(part) && part.type === "br") lines.push([]);
        else lines[lines.length - 1].push(part);
      });
      return (
        <motion.h2
          {...child.props}
          className={`${child.props.className || ""} reveal-heading`}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
        >
          {lines.map((line, index) => (
            <span className="reveal-line" key={index}>
              <motion.span
                className="reveal-line-inner"
                variants={lineVariants}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </motion.h2>
      );
    }
    if (child.type === "p")
      return <motion.p {...child.props} variants={copyVariants} />;
    if (child.type === "span" && child.props.className?.includes("eyebrow")) {
      return <motion.span {...child.props} variants={copyVariants} />;
    }
    if (child.props.children)
      return cloneElement(child, {}, revealContent(child.props.children));
    return child;
  });
}

export function Reveal({ children, className = "", targetRef, delay = 0 }) {
  const reducedMotion = useReducedMotion();
  const panel =
    /form-card|dizziness-demo|hud-playground|dash-demonstration/.test(
      className,
    );
  const horizontal = className.includes("ball-card")
    ? -20
    : className.includes("robot-card")
      ? 20
      : 0;
  const staggerDelay = delay + (className.includes("robot-card") ? 0.12 : 0);
  return (
    <motion.div
      ref={targetRef}
      className={className}
      initial={reducedMotion ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: false, amount: 0.12, margin: "0px 0px -32px 0px" }}
      variants={{
        hidden: {
          opacity: 0,
          y: panel ? 40 : 20,
          x: horizontal,
          scale: panel ? 0.985 : 1,
          clipPath: panel ? "inset(7% 0% 0% 0% round 8px)" : undefined,
        },
        visible: {
          opacity: 1,
          y: 0,
          x: 0,
          scale: 1,
          clipPath: panel ? "inset(0% 0% 0% 0% round 8px)" : undefined,
          transition: {
            duration: panel ? 0.9 : 0.65,
            ease,
            delay: staggerDelay,
            delayChildren: staggerDelay + 0.06,
            staggerChildren: 0.08,
          },
        },
      }}
    >
      {reducedMotion ? children : revealContent(children)}
    </motion.div>
  );
}

// Motion follows the scroll position while the browser keeps native scrolling.
export const ScrollSection = forwardRef(function ScrollSection(
  { children, className = "", style, ...props },
  forwardedRef,
) {
  const target = useRef(null);
  const reducedMotion = useReducedMotion();
  const setRef = useCallback(
    (node) => {
      target.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const { scrollYProgress } = useScroll({
    target,
    offset: ["start end", "end start"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.3,
  });
  const y = useTransform(
    progress,
    [0, 0.28, 0.75, 1],
    reducedMotion ? [0, 0, 0, 0] : [32, 0, 0, -18],
  );
  const line = useTransform(progress, [0.04, 0.3], [0, 1]);
  const wash = useTransform(progress, [0, 0.25, 0.7, 1], [0, 0.8, 0.45, 0]);
  const chapter = chapters[props.id];
  return (
    <motion.section
      {...props}
      ref={setRef}
      className={`${className} scroll-chapter`}
      style={{ ...style, y, "--chapter-accent": chapter?.[2] || "#4568ff" }}
    >
      <motion.span
        className="chapter-divider"
        aria-hidden="true"
        style={{ scaleX: reducedMotion ? 1 : line }}
      />
      {chapter && (
        <>
          <motion.span
            className="chapter-wash"
            aria-hidden="true"
            style={{ opacity: reducedMotion ? 0.45 : wash }}
          />
          <div className="chapter-identity" aria-hidden="true">
            <span>
              {chapter[0]} / {chapter[1]}
            </span>
            <span>BONK SQUAD</span>
          </div>
        </>
      )}
      {children}
    </motion.section>
  );
});
