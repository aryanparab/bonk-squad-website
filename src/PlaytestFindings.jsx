import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Reveal, ScrollSection } from "./ScrollPresentation.jsx";
import "./playtest.css";

const deck =
  "https://docs.google.com/presentation/d/1hAvz2ePgDzKJkgj8ivrFrK8S9yVDfKyCB7BpmUcKMw4";
const findings = [
  {
    id: "movement",
    title: "Limited Movement Control",
    slides: [4, 5],
    color: "#8aa5ff",
    quotes: [
      "Controlling movement at high speeds, understanding the stun meter, and timing transformations were occasionally confusing.",
      "More control over movement.",
    ],
    takeaway:
      "The feedback points to movement control, stun readability, and transformation timing. The slides pair this with a simulated speed trace and movement examples.",
    captions: [
      "Slide 4 · Simulated speed progression and movement example",
      "Slide 5 · Movement and form-switching example",
    ],
  },
  {
    id: "environment",
    title: "Insufficient Environmental Interactivity",
    slides: [6, 7],
    color: "#b2ed9a",
    quotes: [
      "I would love to see more level/stage variations, interactive environmental elements, and new abilities or mechanics introduced as the difficulty ramps up.",
      "I'd like to see more feedback upon crashing into enemies and colliders.",
    ],
    takeaway:
      "The feedback asks for more interactive environments and clearer collision feedback. These slides show the associated gameplay examples.",
    captions: [
      "Slide 6 · Environmental interaction examples",
      "Slide 7 · Impact feedback example",
    ],
  },
  {
    id: "maps",
    title: "Difficulty Progression: More Interactable Maps",
    slides: [8],
    color: "#ffbf73",
    quotes: [
      "Ball starts going fast and most of what happens just feels random after that.",
      "I want stronger hit confirmation feedback and a couple more maps.",
    ],
    takeaway:
      "The feedback connects high-speed readability with hit confirmation and map variety. The slide presents two arena views alongside those requests.",
    captions: ["Slide 8 · Arena layout and interactive map examples"],
  },
  {
    id: "routes",
    title: "Difficulty Progression: Between Enemies and Maps",
    slides: [9],
    color: "#ff8076",
    observations: [
      "Mine pressure is concentrated in a narrow passage",
      "Breaking the side entrance opens a route around the mine coverage",
    ],
    takeaway:
      "This example connects enemy pressure to route choice: the side entrance provides a way around the mines.",
    captions: ["Slide 9 · Mine-covered passage and breakable side entrance"],
  },
];

export function PlaytestFindings() {
  const [active, setActive] = useState("movement");
  const [showDeck, setShowDeck] = useState(false);
  const reduced = useReducedMotion();
  const finding = findings.find((item) => item.id === active);
  return (
    <ScrollSection id="playtest" className="section playtest-section">
      <Reveal className="playtest-heading">
        <span className="eyebrow">FROM THE GOLD PRESENTATION</span>
        <h2>
          Built on feedback.
          <br />
          <em>Made for the next bonk.</em>
        </h2>
        <p>
          Player feedback, the original speed chart, and map examples from our
          presentation. Explore the findings behind the game’s development.
        </p>
      </Reveal>
      <div className="playtest-source-note">
        <span>PLAYTEST FINDINGS</span>
        <p>
          Quotes are reproduced verbatim. The speed chart is labeled{" "}
          <strong>SIMULATED</strong> in the source; it is not a measured player
          result.
        </p>
        <a href={`${deck}/edit`} target="_blank" rel="noopener noreferrer">
          Open source presentation
        </a>
      </div>
      <div
        className="finding-tabs"
        role="tablist"
        aria-label="Playtest finding categories"
      >
        {findings.map((item, index) => (
          <button
            key={item.id}
            id={`finding-tab-${item.id}`}
            role="tab"
            aria-selected={active === item.id}
            aria-controls="finding-panel"
            tabIndex={active === item.id ? 0 : -1}
            onClick={() => setActive(item.id)}
            onKeyDown={(event) => {
              const offsets = {
                ArrowRight: 1,
                ArrowLeft: -1,
                Home: -index,
                End: findings.length - 1 - index,
              };
              if (!(event.key in offsets)) return;
              event.preventDefault();
              const next =
                findings[
                  (index + offsets[event.key] + findings.length) %
                    findings.length
                ];
              setActive(next.id);
              document.getElementById(`finding-tab-${next.id}`)?.focus();
            }}
            style={{ "--finding-accent": item.color }}
          >
            {item.id === "movement"
              ? "Movement & control"
              : item.id === "environment"
                ? "Environment & feedback"
                : item.id === "maps"
                  ? "Map progression"
                  : "Enemies & routes"}
          </button>
        ))}
      </div>
      <motion.div
        key={active}
        id="finding-panel"
        role="tabpanel"
        aria-labelledby={`finding-tab-${active}`}
        className="finding-panel"
        style={{ "--finding-accent": finding.color }}
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="finding-copy">
          <span className="finding-label">
            {finding.observations
              ? "MAP OBSERVATIONS · SLIDE 9"
              : `PLAYER FEEDBACK · SLIDES ${finding.slides.join("–")}`}
          </span>
          <h3>{finding.title}</h3>
          {finding.quotes?.map((quote) => (
            <blockquote key={quote}>“{quote}”</blockquote>
          ))}
          {finding.observations && (
            <ul>
              {finding.observations.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          )}
          <p className="finding-takeaway">{finding.takeaway}</p>
        </div>
        {active === "movement" && (
          <div
            className="simulated-milestones"
            aria-label="Milestones from the simulated speed chart"
          >
            <span>SIMULATED SPEED PROGRESSION</span>
            <dl>
              <div>
                <dt>10s</dt>
                <dd>First sampled speed ≥ 8</dd>
              </div>
              <div>
                <dt>30s</dt>
                <dd>Stage change</dd>
              </div>
              <div>
                <dt>55s</dt>
                <dd>Stun</dd>
              </div>
            </dl>
            <p>Milestones copied from the chart annotations on slide 4.</p>
          </div>
        )}
        <div
          className={`finding-gallery ${finding.slides.length === 1 ? "single-slide" : ""}`}
        >
          {finding.slides.map((slide, index) => (
            <figure key={slide}>
              <a
                href={`${import.meta.env.BASE_URL}assets/playtest/slide-${slide}.png`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open full-size slide ${slide}`}
              >
                <img
                  src={`${import.meta.env.BASE_URL}assets/playtest/slide-${slide}.png`}
                  alt={finding.captions[index]}
                  loading="lazy"
                  width="1200"
                  height="675"
                />
              </a>
              <figcaption>
                {finding.captions[index]} · <span>View full size</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </motion.div>
      <div className="original-deck">
        <div>
          <h3>See the complete presentation.</h3>
          <p>
            Slide images above are static snapshots. Open the original deck for
            its embedded media and full context.
          </p>
        </div>
        <button
          onClick={() => setShowDeck(!showDeck)}
          aria-expanded={showDeck}
          aria-controls="original-deck-view"
        >
          {showDeck ? "Close presentation" : "View all slides"}
        </button>
      </div>
      {showDeck && (
        <div id="original-deck-view" className="original-deck-frame">
          <iframe
            title="Bonk Squad Gold Presentation — original slides"
            src={`${deck}/embed?start=false&loop=false&delayms=3000`}
            loading="lazy"
            allowFullScreen
          />
        </div>
      )}
    </ScrollSection>
  );
}
