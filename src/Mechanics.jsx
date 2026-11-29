import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  useSpring,
} from "motion/react";
import {
  Play,
  Pause,
  Maximize2,
  RotateCcw,
  Heart,
  Zap,
  Crosshair,
  ShieldCheck,
} from "lucide-react";
import {
  ricochetAt,
  dizzinessFrame,
  dashFrame,
  healthFrame,
} from "./motionTimeline.js";
import { Reveal, ScrollSection } from "./ScrollPresentation.jsx";
export { Reveal } from "./ScrollPresentation.jsx";
const AssetStage = lazy(() => import("./AssetStage.jsx"));

function useStoryClock(ref) {
  const inView = useInView(ref, { amount: 0.15 });
  const reducedMotion = useReducedMotion();
  const elapsed = useRef(0);
  const [clock, setClock] = useState({ time: 0, at: 0, running: false });
  useEffect(() => {
    const running = inView && !reducedMotion && !document.hidden;
    let previous = performance.now();
    setClock({ time: elapsed.current, at: previous, running });
    if (!inView || reducedMotion) return;
    const id = setInterval(() => {
      const now = performance.now();
      if (!document.hidden)
        elapsed.current += Math.min((now - previous) / 1000, 0.2);
      previous = now;
      setClock({ time: elapsed.current, at: now, running: !document.hidden });
    }, 50);
    return () => clearInterval(id);
  }, [inView, reducedMotion]);
  return clock;
}

function Stage(props) {
  return (
    <Suspense
      fallback={<div className="stage-loading">LOADING GAME ASSET</div>}
    >
      <AssetStage {...props} />
    </Suspense>
  );
}

export function GameplaySection() {
  const section = useRef(null);
  const video = useRef(null);
  const inView = useInView(section, { amount: 0.15 });
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(!!reducedMotion);
  const [blocked, setBlocked] = useState(false);
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start end", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 28,
    mass: 0.35,
  });
  const scale = useTransform(
    smoothProgress,
    [0, 0.45, 1],
    reducedMotion ? [1, 1, 1] : [0.9, 1, 1],
  );
  const rotateX = useTransform(
    smoothProgress,
    [0, 0.45, 1],
    reducedMotion ? [0, 0, 0] : [5, 0, 0],
  );
  useEffect(() => {
    if (!video.current) return;
    if (!inView || paused) video.current.pause();
    else
      video.current
        .play()
        .then(() => setBlocked(false))
        .catch(() => setBlocked(true));
  }, [inView, paused]);
  return (
    <ScrollSection
      id="about"
      ref={section}
      className="section gameplay-section"
    >
      <Reveal className="section-top">
        <span className="eyebrow">WELCOME TO THE SQUAD</span>
        <span className="section-note">
          This is what a good kind of chaos looks like.
        </span>
      </Reveal>
      <Reveal className="gameplay-heading">
        <h2>
          Less talk.
          <br />
          <em>More bonk.</em>
        </h2>
        <div>
          <p className="large-copy">
            You’re the pinball.
            <br />
            The whole arena is your playground.
          </p>
          <p>
            Build a run. Break a wave. Turn a near miss into your next great
            combo.
          </p>
        </div>
      </Reveal>
      <div className="video-perspective">
        <motion.div className="gameplay-film" style={{ scale, rotateX }}>
          <video
            ref={video}
            loop
            muted
            playsInline
            preload="metadata"
            poster={`${import.meta.env.BASE_URL}assets/gameplay-poster.jpg`}
            aria-label="Recorded Bonk Squad gameplay showing form switching, enemies, health and Dash"
          >
            <source src={`${import.meta.env.BASE_URL}assets/gameplay.mp4`} type="video/mp4" />
          </video>
          <div className="film-corner top-left" />
          <div className="film-corner top-right" />
          <div className="film-corner bottom-left" />
          <div className="film-corner bottom-right" />
          <div className="film-topline">
            <span>THE REAL THING. IN MOTION.</span>
            <span>GAMEPLAY CAPTURE</span>
          </div>
          <div className="film-controls">
            <span className="film-caption">
              YOUR MOMENTUM.
              <br />
              <b>YOUR MAYHEM.</b>
            </span>
            <div>
              <button
                onClick={() => {
                  if (blocked) {
                    video.current
                      .play()
                      .then(() => {
                        setBlocked(false);
                        setPaused(false);
                      })
                      .catch(() => setBlocked(true));
                  } else setPaused(!paused);
                }}
                aria-label={
                  paused || blocked
                    ? "Play gameplay video"
                    : "Pause gameplay video"
                }
              >
                {paused || blocked ? <Play size={18} /> : <Pause size={18} />}
              </button>
              <button
                aria-label="View gameplay fullscreen"
                onClick={() =>
                  video.current?.requestFullscreen?.().catch(() => {})
                }
              >
                <Maximize2 size={18} />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
      <div className="gameplay-footnote">
        <span>SINGLE PLAYER. TWO FORMS. SIX WAVES.</span>
        <span>Clear every enemy before time or health runs out.</span>
      </div>
    </ScrollSection>
  );
}

export function FormsSection() {
  const reducedMotion = useReducedMotion();
  const section = useRef(null);
  const clock = useStoryClock(section);
  return (
    <ScrollSection
      id="forms"
      ref={section}
      className="section forms animated-forms"
    >
      <Reveal className="forms-heading">
        <span className="eyebrow">MASTER THE SWITCH</span>
        <h2>
          Two forms.
          <br />
          <em>Two ways to make a mess.</em>
        </h2>
        <p>Carry your momentum. Change your approach.</p>
      </Reveal>
      <div className="forms-grid">
        <Reveal className="form-card ball-card">
          <div className="motion-card-top">
            <span className="card-label">BALL FORM</span>
            <span className="live-caption">MOMENTUM IN MOTION</span>
          </div>
          <div className="moving-form-stage">
            <div className="ricochet-route" />
            <Stage
              scenario="ball"
              clock={clock}
              label="Ball moving along straight lines, bonking a minion and ricocheting off walls with a red trail"
            />
            <motion.span
              className="motion-callout ball-callout"
              animate={reducedMotion ? {} : { opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              {ricochetAt(clock.time).impact > 0.3
                ? "RICOCHET!"
                : clock.time % 4 > 0.65 && clock.time % 4 < 1.4
                  ? "BONK! +50"
                  : "BUILD MOMENTUM"}
            </motion.span>
          </div>
          <div className="speed-readout">
            <span>MOMENTUM</span>
            <div>
              <motion.i
                initial={false}
                animate={{
                  scaleX: reducedMotion ? 0.85 : [0.25, 0.95, 0.65, 1, 0.25],
                }}
                transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
              />
            </div>
            <Zap size={14} />
          </div>
          <h3>Speed is your superpower.</h3>
          <p>
            Accelerate into a run. Let the bounce carry you. Hit your next
            target with all that built-up energy.
          </p>
          <span className="form-traits">
            ACCELERATE <span>+</span> RICOCHET <span>+</span> BONK
          </span>
        </Reveal>
        <div className="switch-divider">
          <span>⇄</span>
          <kbd>SPACE</kbd>
        </div>
        <Reveal className="form-card robot-card">
          <div className="motion-card-top">
            <span className="card-label">ROBOT FORM</span>
            <span className="live-caption">DIRECTION ON DEMAND</span>
          </div>
          <div className="moving-form-stage">
            <div className="direction-route" />
            <Stage
              scenario="robot"
              label="Actual robot form making controlled right angle turns along a directional route"
            />
            <div className="direction-keys" aria-hidden="true">
              {["W", "A", "S", "D"].map((key, index) => (
                <motion.kbd
                  key={key}
                  animate={
                    reducedMotion
                      ? {}
                      : { backgroundColor: ["#151c2c", "#526ce0", "#151c2c"] }
                  }
                  transition={{
                    duration: 2,
                    delay: index * 2,
                    repeat: Infinity,
                    repeatDelay: 6,
                  }}
                >
                  {key}
                </motion.kbd>
              ))}
            </div>
          </div>
          <div className="direction-readout">
            <Crosshair size={15} />
            <span>CHANGE DIRECTION. KEEP YOUR FLOW.</span>
          </div>
          <h3>Make every turn count.</h3>
          <p>
            Take sharper directional control. Recover your balance, choose a new
            line, and carry your momentum into the next run.
          </p>
          <span className="form-traits">
            STEER <span>+</span> RECOVER <span>+</span> REPOSITION
          </span>
        </Reveal>
      </div>
    </ScrollSection>
  );
}

export function DizzinessSection() {
  const section = useRef(null);
  const clock = useStoryClock(section);
  const state = dizzinessFrame(clock.time);
  return (
    <ScrollSection id="dizziness" className="section dizziness-section">
      <Reveal className="dizzy-copy">
        <span className="eyebrow">KNOW WHEN TO SWITCH</span>
        <h2>
          All that speed.
          <br />
          <em>Until the world spins.</em>
        </h2>
        <p>
          Roll. Ricochet. Bonk. At speed, dizziness builds. When it takes over,
          the ball stops in its tracks.
        </p>
        <p>
          Switch to robot form, recover your balance, and find your next line.
        </p>
        <div className="story-steps">
          <span className={!state.stopped && !state.recovering ? "active" : ""}>
            BUILD MOMENTUM
          </span>
          <span className={state.stopped ? "active warning-step" : ""}>
            DIZZY. STOP.
          </span>
          <span className={state.recovering ? "active" : ""}>RECOVER</span>
        </div>
        <span className="demo-note">
          An accelerated look at the rhythm of a run.
        </span>
      </Reveal>
      <Reveal
        targetRef={section}
        className={`dizziness-demo ${state.warning || state.stopped ? "is-warning" : ""} ${state.recovering ? "is-recovering" : ""}`}
      >
        <div className="demo-topline">
          <span>DIZZINESS IN MOTION</span>
          <span>{state.status}</span>
        </div>
        <Stage
          scenario="dizziness"
          clock={clock}
          label={
            state.stopped
              ? "Dizzy ball fully stopped after a sequence of ricochets and bonks"
              : state.recovering
                ? "Robot recovering from dizziness"
                : "Ball ricocheting with a red trail and bonking minions as dizziness builds"
          }
        />
        <div className="dizzy-meter">
          <div className="meter-description">
            <span>
              {state.stopped
                ? "Momentum lost"
                : state.recovering
                  ? "Balance coming back"
                  : "Dizziness building"}
            </span>
            <span>{Math.round(state.value)}%</span>
          </div>
          <div className="dizzy-track">
            <motion.div
              animate={{ scaleX: state.value / 100 }}
              transition={{ duration: 0.08 }}
            />
          </div>
          <div className="dizzy-stages">
            <span>ROLLING</span>
            <span>WARNING</span>
            <span>STUN</span>
          </div>
        </div>
      </Reveal>
    </ScrollSection>
  );
}

function HudHearts({ health, hit }) {
  return (
    <div className="demo-hearts" aria-label={`${health} out of 100 health`}>
      {Array.from({ length: 5 }, (_, i) => (
        <motion.div
          key={i}
          animate={{ scale: hit ? [1, 0.8, 1] : 1 }}
          transition={{ delay: i * 0.04 }}
        >
          <span className="hud-heart-sprite" aria-hidden="true">
            <img src={`${import.meta.env.BASE_URL}assets/hud/HeartTrack.png`} alt="" />
            <img
              src={`${import.meta.env.BASE_URL}assets/hud/HeartFill.png`}
              alt=""
              style={{
                clipPath: `inset(0 ${100 - Math.max(0, Math.min(1, (health - i * 20) / 20)) * 100}% 0 0)`,
              }}
            />
          </span>
        </motion.div>
      ))}
    </div>
  );
}
function HudCharges({ count }) {
  return (
    <div className="green-charges" aria-label={`${count} of 4 Dash charges`}>
      {Array.from({ length: 4 }, (_, i) => (
        <motion.i
          key={i}
          animate={{ scale: i < count ? 1 : 0.8, opacity: i < count ? 1 : 0.2 }}
          className={`game-orb ${i < count ? "charged" : ""}`}
        >
          <img src={`${import.meta.env.BASE_URL}assets/hud/OrbTrack.png`} alt="" />
          {i < count && <img src={`${import.meta.env.BASE_URL}assets/hud/OrbFill.png`} alt="" />}
        </motion.i>
      ))}
    </div>
  );
}
function HealthStory() {
  const section = useRef(null);
  const clock = useStoryClock(section);
  const state = healthFrame(clock.time);
  return (
    <ScrollSection id="health" className="section health-section">
      <Reveal>
        <span className="eyebrow">KEEP YOUR RUN ALIVE</span>
        <h2>
          Every bonk
          <br />
          <em>gives something back.</em>
        </h2>
        <p>
          Watch a run play out. Land a hit, earn points, take some damage, and
          roll through a health pickup.
        </p>
        <div className="health-instructions">
          <div>
            <Heart size={20} />
            <p>
              An attack takes <strong>20 health.</strong> A healing pickup
              restores <strong>25.</strong>
            </p>
          </div>
          <div>
            <Zap size={20} />
            <p>
              Every <strong>100 points</strong> restores a green Dash charge. A
              spent Dash needs <strong>5 seconds</strong> before you can use the
              next one.
            </p>
          </div>
          <div>
            <ShieldCheck size={20} />
            <p>
              Keep the combo alive. Keep your hearts topped up. Keep rolling.
            </p>
          </div>
        </div>
      </Reveal>
      <Reveal
        targetRef={section}
        className={`hud-playground auto-hud ${state.hit ? "hit-flash" : ""}`}
      >
        <div className="demo-topline">
          <span>A RUN, IN MINIATURE</span>
          <span>AUTOPLAY</span>
        </div>
        <div className="health-mini-stage">
          <Stage
            scenario="health"
            clock={clock}
            label="Automatic miniature run showing a fast Q Dash into a minion, synchronized point and charge updates, damage, and a health pickup"
          />
          <motion.span
            key={state.status}
            className={`health-event ${state.hit ? "damage-event" : state.healed ? "healing-event" : ""}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {state.status}
          </motion.span>
        </div>
        <div className="hud-score">
          <span>SCORE</span>
          <motion.strong
            key={state.score}
            initial={{ scale: 1.15 }}
            animate={{ scale: 1 }}
          >
            {state.score.toString().padStart(4, "0")}
          </motion.strong>
        </div>
        <HudHearts health={state.health} hit={state.hit} />
        <div className="health-numeric">{state.health} / 100 HEALTH</div>
        <HudCharges count={state.charges} />
        <div className="hud-refresh-label">
          <span>{state.cooldown > 0 ? "DASH RECHARGING" : "Q DASH READY"}</span>
          <span>
            {state.cooldown > 0
              ? `${state.cooldown.toFixed(1)}s`
              : `${state.charges} / 4`}
          </span>
        </div>
        <div className="hud-refresh-track">
          <motion.i
            animate={{ scaleX: 1 - state.cooldown / 5 }}
            transition={{ duration: 0.08 }}
          />
        </div>
        <div className="score-progress-label">
          <span>POINTS TO NEXT CHARGE</span>
          <span>{state.progress} / 100</span>
        </div>
        <div className="score-progress-track">
          <motion.i animate={{ scaleX: state.progress / 100 }} />
        </div>
        <div className={`auto-reward ${state.earned ? "reward-visible" : ""}`}>
          +1 DASH CHARGE · KEEP IT GOING
        </div>
      </Reveal>
    </ScrollSection>
  );
}
export function DashHealthSection() {
  const section = useRef(null);
  const clock = useStoryClock(section);
  const state = dashFrame(clock.time);
  return (
    <div className="dash-health-story">
      <ScrollSection id="dash" className="section dash-section">
        <Reveal className="dash-heading">
          <div>
            <span className="eyebrow">CLOSE THE GAP</span>
            <h2>
              Lock on.
              <br />
              <em>Launch. Bonk.</em>
            </h2>
          </div>
          <p>
            One Q. One fast, straight shot.
            <br />
            Your next enemy is closer than it thinks.
          </p>
        </Reveal>
        <Reveal targetRef={section} className="dash-demonstration">
          <div className="demo-topline">
            <span>BALL FORM · NEAREST TARGET</span>
            <span>{state.status}</span>
          </div>
          <Stage
            scenario="dash"
            clock={clock}
            label="Automatic Q Dash locking onto a red minion, launching the ball in a straight line, and bonking it with a red trail"
          />
          <div className={`dash-impact ${state.hit ? "is-impact" : ""}`}>
            BONK! <span>+50</span>
          </div>
          <div
            className={`big-q auto-q ${state.phase >= 0.8 && state.phase < 1.2 ? "q-pressed" : ""}`}
          >
            <kbd>Q</kbd>
            <span>
              {state.cooldown > 0
                ? `Recharging · ${state.cooldown.toFixed(1)}s`
                : "TARGET LOCKED"}
            </span>
          </div>
          <div className="dash-cycle-track">
            <motion.i
              animate={{ scaleX: 1 - state.cooldown / 5 }}
              transition={{ duration: 0.08 }}
            />
          </div>
          <div className="dash-demo-bottom">
            <span>LOCK ON</span>
            <span>STRAIGHT-LINE LAUNCH</span>
            <span>RECHARGE & REPEAT</span>
          </div>
        </Reveal>
      </ScrollSection>
      <HealthStory />
    </div>
  );
}

export { Stage };
