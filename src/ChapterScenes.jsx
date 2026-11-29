import React, { useRef, lazy, Suspense } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
const AssetStage = lazy(() => import("./AssetStage.jsx"));
function Stage(props) {
  return (
    <Suspense fallback={<div className="scene-loading">Loading enemy…</div>}>
      <AssetStage {...props} />
    </Suspense>
  );
}

function EnemyScene({ enemy, index }) {
  const ref = useRef(null);
  // Mount nearby scenes only, keeping the six introductions light on GPU memory.
  const nearby = useInView(ref, { margin: "250px 0px" });
  const reduced = useReducedMotion();
  return (
    <motion.article
      ref={ref}
      id={`enemy-${enemy.model}`}
      className={`enemy-episode episode-${enemy.model}`}
      style={{ "--enemy": enemy.color }}
      initial={reduced ? false : { opacity: 0, y: 55 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.15 }}
      transition={{ duration: 0.65 }}
    >
      <div className="episode-header">
        <span>THREAT / 0{index + 1}</span>
        <span>{enemy.type}</span>
      </div>
      <div className="episode-layout">
        <div className="episode-copy">
          <h3>{enemy.name}</h3>
          <p>{enemy.ability}</p>
          <div className="kill-tip">
            <span>HOW TO KILL</span>
            <p>{enemy.tip}</p>
          </div>
        </div>
        <div className="episode-stage">
          <span className="episode-watermark" aria-hidden="true">
            {enemy.beats[1]}
          </span>
          {nearby && (
            <Stage
              scenario={enemy.model}
              label={`${enemy.name}: ${enemy.ability}`}
            />
          )}
          <div className="episode-beats">
            {enemy.beats.map((beat, i) => (
              <span key={beat}>
                <b>0{i + 1}</b>
                {beat}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
export function EnemyIntroductions({ enemies }) {
  return (
    <>
      <nav className="enemy-jump-nav" aria-label="Jump to enemy introduction">
        {enemies.map((enemy) => (
          <a
            key={enemy.model}
            href={`#enemy-${enemy.model}`}
            style={{ "--enemy": enemy.color }}
          >
            <i />
            {enemy.name}
          </a>
        ))}
      </nav>
      <div className="enemy-episodes">
        {enemies.map((enemy, index) => (
          <EnemyScene key={enemy.model} enemy={enemy} index={index} />
        ))}
      </div>
    </>
  );
}
