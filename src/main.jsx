import React, { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  Play,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  Gamepad2,
  Menu,
  X,
  MoveUpRight,
} from "lucide-react";
import "./style.css";
import {
  GameplaySection,
  FormsSection,
  DizzinessSection,
  DashHealthSection,
  Reveal,
} from "./Mechanics.jsx";
import "./motion-sections.css";
import { ScrollSection } from "./ScrollPresentation.jsx";
import { EnemyIntroductions } from "./ChapterScenes.jsx";
import { PlaytestFindings } from "./PlaytestFindings.jsx";
const PlayerScene = lazy(() => import("./PlayerScene.jsx"));
const playUrl = "https://victelepa.github.io/BonkSquad/?v=cb994c3";
const enemies = [
  {
    name: "Mortar",
    type: "THE LONG SHOT",
    color: "#ff6338",
    model: "Mortar",
    ability: "Sees where you are. Fires where you were.",
    tip: "Keep moving. Bait the blast, then find your opening.",
    beats: ["MARK", "FIRE", "BOOM"],
  },
  {
    name: "Spawner",
    type: "THE PARTY STARTER",
    color: "#f5147a",
    model: "Spawner",
    ability: "One enemy. A whole lot of company.",
    tip: "Bonk the spawner, then clear its surviving minions.",
    beats: ["WARN", "SPAWN", "REPEAT"],
  },
  {
    name: "Mine layer",
    type: "WATCH YOUR STEP",
    color: "#d88a50",
    model: "MineLayer",
    ability: "Leaves a little surprise on your racing line.",
    tip: "Read the orange rings. Keep clear of the explosion.",
    beats: ["DROP", "ARM", "EXPLODE"],
  },
  {
    name: "Net shooter",
    type: "THE FLOW BREAKER",
    color: "#4f86d7",
    model: "NetShooter",
    ability: "One good shot and your roll is on hold.",
    tip: "Dodge the net or put an obstacle between you.",
    beats: ["AIM", "FIRE", "SNARE"],
  },
  {
    name: "Runner",
    type: "CATCH ME IF YOU CAN",
    color: "#ffc70a",
    model: "Runner",
    ability: "The harder you hit, the faster it gets.",
    tip: "Learn its route. Be where it’s going.",
    beats: ["HIT", "SPEED UP", "INTERCEPT"],
  },
  {
    name: "Basic minion",
    type: "JUST HAPPY TO BE INVOLVED",
    color: "#ff524d",
    model: "Minion",
    ability: "“I’m just here.”",
    tip: "A predictable patrol. One good bonk. Watch your robot form.",
    beats: ["LEFT", "RIGHT", "JUST HERE"],
  },
];
const faqs = [
  [
    "What is Bonk Squad?",
    "A single-player, wave-based pinball action game. Build momentum, bounce into enemies and clear the arena before the timer hits zero or your health runs out.",
  ],
  [
    "Why are there two forms?",
    "Ball form builds speed and delivers bonks. Robot form gives you better directional control and lets you recover from dizziness. Switch with Space to keep your run going.",
  ],
  [
    "How do I play?",
    "Use WASD to move, Space to switch forms and Q to Dash in ball form. Build momentum before hitting enemies. The game introduces its controls before combat.",
  ],
  [
    "What earns more charges?",
    "Defeating enemies and chaining pinball combos earns points. Score rewards refill your green Q charges. Bounce off walls and plan your next hit to keep the combo going.",
  ],
];
function App() {
  const reduce = useReducedMotion();
  const [robot, setRobot] = useState(false),
    [automatic, setAutomatic] = useState(true),
    [menu, setMenu] = useState(false),
    [faq, setFaq] = useState(0),
    [sound, setSound] = useState(false);
  useEffect(() => {
    if (reduce || !automatic) return;
    const id = setInterval(() => setRobot((v) => !v), 5500);
    return () => clearInterval(id);
  }, [reduce, automatic]);
  const switchForm = (value) => {
    setAutomatic(false);
    setRobot(value);
  };
  const clickSound = () => {
    if (!sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.start();
      osc.stop(ctx.currentTime + 0.17);
      osc.onended = () => ctx.close();
    } catch {}
  };
  const { scrollY } = useScroll();
  const titleY = useTransform(scrollY, [0, 900], [0, reduce ? 0 : 140]);
  const artY = useTransform(scrollY, [0, 900], [0, reduce ? 0 : 70]);
  return (
    <>
      <a className="skip" href="#about">
        Skip to game details
      </a>
      <header className="nav">
        <a href="#" className="wordmark" aria-label="Bonk Squad home">
          <span className="brand-icon">✳</span>BONK SQUAD
        </a>
        <nav
          className={menu ? "nav-links open" : "nav-links"}
          aria-label="Main navigation"
        >
          <a onClick={() => setMenu(false)} href="#about">
            The game
          </a>
          <a onClick={() => setMenu(false)} href="#forms">
            Two forms
          </a>
          <a onClick={() => setMenu(false)} href="#enemies">
            The enemies
          </a>
          <a onClick={() => setMenu(false)} href="#playtest">
            Playtest findings
          </a>
        </nav>
        <a className="nav-play" href={playUrl}>
          <Gamepad2 size={17} />
          Play Now
        </a>
        <button
          className="menu-toggle"
          aria-label={menu ? "Close menu" : "Open menu"}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-grid" />
          <div className="atmosphere" />
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="particles" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: `${(i * 17 + 7) % 97}%`,
                  top: `${(i * 23 + 14) % 80}%`,
                  animationDelay: `${i * -0.7}s`,
                }}
              />
            ))}
          </div>
          <div className="hero-kicker">
            <span className="cross">+</span> A LITTLE CONTROL. A LOT OF CHAOS.{" "}
            <span className="cross">+</span>
          </div>
          <motion.h1
            id="hero-title"
            className="hero-title"
            style={{ y: titleY }}
            initial={reduce ? false : { opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            BONK<span>SQUAD</span>
          </motion.h1>
          <motion.div className="hero-model" style={{ y: artY }}>
            <Suspense fallback={<div className="model-fallback" />}>
              <PlayerScene robot={robot} reducedMotion={reduce} />
            </Suspense>
          </motion.div>
          <div className="model-ground" />
          <div className="model-label">
            <span className="line" />
            <span>
              {robot ? "CONTROL, RECOVER, REPEAT." : "BUILT TO BONK."}
            </span>
          </div>
          <div className="hero-side left-side">
            PINBALL ENERGY.
            <br />
            ROBOT INSTINCTS.
          </div>
          <div className="hero-side right-side">
            <span>ONE PLAYER</span>
            <span>TWO FORMS</span>
            <span>ZERO TIME TO WASTE</span>
          </div>
          <div className="hero-bottom">
            <motion.div
              className="hero-copy"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.5 }}
            >
              <h2>
                Get rolling.
                <br /> Wreak havoc.
              </h2>
              <p>
                Build momentum. Switch forms. Bonk everything.
                <br className="desktop-break" /> Clear the arena before time—or
                health—runs out.
              </p>
              <motion.a
                onClick={clickSound}
                whileHover={reduce ? {} : { scale: 1.035 }}
                whileTap={reduce ? {} : { scale: 0.96 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                href={playUrl}
                className="primary"
              >
                <Play fill="currentColor" size={16} /> Play Now{" "}
                <span className="button-note">FREE IN YOUR BROWSER</span>
              </motion.a>
            </motion.div>
            <div className="hero-controls">
              <span className="control-label">
                SAME PLAYER. DIFFERENT ENERGY.
              </span>
              <div className="form-toggle" aria-label="Choose preview form">
                <button
                  onClick={() => switchForm(false)}
                  aria-pressed={!robot}
                  className={!robot ? "selected" : ""}
                >
                  <span className="ball-icon" />
                  Ball form
                </button>
                <button
                  onClick={() => switchForm(true)}
                  aria-pressed={robot}
                  className={robot ? "selected" : ""}
                >
                  <span className="robot-icon" />
                  Robot form
                </button>
              </div>
              <p>Switch it up. See what happens.</p>
            </div>
          </div>
          <div className="hero-footer">
            <span>
              <span className="small-spark">✳</span> SINGLE-PLAYER PINBALL
              ACTION
            </span>
            <a href="#about">
              SCROLL TO GET THE HANG OF IT <span className="scroll-line" />
            </a>
            <button
              className="sound-toggle"
              onClick={() => setSound(!sound)}
              aria-pressed={sound}
              aria-label={
                sound ? "Mute interaction sounds" : "Enable interaction sounds"
              }
            >
              {sound ? <Volume2 size={16} /> : <VolumeX size={16} />} SOUND{" "}
              {sound ? "ON" : "OFF"}
            </button>
          </div>
        </section>
        <div className="ticker" aria-hidden="true">
          <div>
            {Array.from({ length: 4 }, (_, i) => (
              <React.Fragment key={i}>
                BUILD MOMENTUM <span>✳</span> BREAK THE WAVE <span>✳</span>{" "}
                MAKE IT BONK <span>✳</span>{" "}
              </React.Fragment>
            ))}
          </div>
        </div>
        <GameplaySection />
        <FormsSection />
        <DizzinessSection />
        <ScrollSection id="enemies" className="section enemies motion-enemies">
          <Reveal className="enemy-heading">
            <div>
              <span className="eyebrow">MEET YOUR NEXT PROBLEM</span>
              <h2>
                They don’t
                <br />
                <em>make it easy.</em>
              </h2>
            </div>
            <p>
              Every wave brings a new kind of trouble.
              <br />
              Learn their moves. Make yours count.
            </p>
          </Reveal>
          <EnemyIntroductions enemies={enemies} />
        </ScrollSection>
        <DashHealthSection />
        <PlaytestFindings />
        <ScrollSection className="section faq">
          <Reveal>
            <span className="eyebrow">BEFORE YOU BONK</span>
            <h2>
              A few good
              <br />
              <em>questions.</em>
            </h2>
          </Reveal>
          <div className="faq-list">
            {faqs.map(([q, a], i) => (
              <div className="faq-item" key={q}>
                <button
                  aria-expanded={faq === i}
                  aria-controls={`answer-${i}`}
                  onClick={() => setFaq(faq === i ? -1 : i)}
                >
                  {q}
                  {faq === i ? <Minus size={20} /> : <Plus size={20} />}
                </button>
                <motion.div
                  id={`answer-${i}`}
                  aria-hidden={faq !== i}
                  initial={false}
                  animate={{
                    height: faq === i ? "auto" : 0,
                    opacity: faq === i ? 1 : 0,
                  }}
                  transition={{
                    duration: reduce ? 0 : 0.3,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ overflow: "hidden" }}
                >
                  <p>{a}</p>
                </motion.div>
              </div>
            ))}
          </div>
        </ScrollSection>
        <ScrollSection className="closing">
          <div className="closing-orb" />
          <Reveal>
            <span className="eyebrow">YOUR NEXT GREAT BONK IS WAITING.</span>
            <h2>
              Ready.
              <br />
              Set.<em> Bonk.</em>
            </h2>
            <motion.a
              href={playUrl}
              className="primary"
              whileHover={reduce ? {} : { scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              <Play fill="currentColor" size={17} />
              Play Now<span className="button-note">LET’S MAKE A MESS</span>
            </motion.a>
            <p>Free to play. Straight from your browser.</p>
          </Reveal>
        </ScrollSection>
      </main>
      <footer className="footer">
        <a href="#" className="wordmark">
          <span className="brand-icon">✳</span>BONK SQUAD
        </a>
        <span>BUILT FOR THE JOY OF THE BONK.</span>
        <a
          href="https://github.com/victelepa/BonkSquad"
          target="_blank"
          rel="noreferrer"
        >
          Find us on GitHub <MoveUpRight size={14} />
        </a>
        <span>© {new Date().getFullYear()} BONK SQUAD</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
