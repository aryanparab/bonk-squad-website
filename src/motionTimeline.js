// Shared clocks keep the 3D action, captions, and HUD on the same frame.
export function clockTime(clock, now) {
  return clock.time + (clock.running ? Math.max(0, now - clock.at) / 1000 : 0);
}

function reflectedPosition(distance, bound) {
  const width = bound * 2;
  const wrapped =
    (((distance + bound) % (width * 2)) + width * 2) % (width * 2);
  return wrapped <= width ? wrapped - bound : width * 2 - wrapped - bound;
}

export function ricochetAt(time) {
  const x = reflectedPosition(-2.4 + time * 3.8, 2.8);
  const z = reflectedPosition(-0.7 + time * 1.15, 1.25);
  return {
    x,
    z,
    impact: Math.max(
      0,
      1 - Math.min(2.8 - Math.abs(x), 1.25 - Math.abs(z)) / 0.22,
    ),
  };
}

export function dizzinessFrame(time) {
  const phase = time % 8;
  const stopped = phase >= 3.4 && phase < 4.8;
  const recovering = phase >= 4.8;
  const value =
    phase < 2.8
      ? (phase / 2.8) * 100
      : phase < 4.8
        ? 100
        : Math.max(0, 100 - (phase - 4.8) * 50);
  return {
    phase,
    stopped,
    recovering,
    value,
    warning: phase >= 2.8 && phase < 3.4,
    motionTime: Math.min(phase, 3.4),
    status:
      phase < 2.8
        ? "BUILD SPEED. LAND BONKS."
        : phase < 3.4
          ? "DIZZINESS FULL"
          : stopped
            ? "STUNNED. BALL STOPPED."
            : phase < 6.8
              ? "ROBOT RECOVERY"
              : "READY TO ROLL AGAIN",
  };
}

export function dashFrame(time) {
  const phase = time % 7.5;
  const travel = Math.max(0, Math.min(1, (phase - 0.8) / 0.3));
  const hit = phase >= 1.1 && phase < 1.85;
  return {
    phase,
    travel,
    hit,
    cooldown: phase >= 0.8 ? Math.max(0, 5 - (phase - 0.8)) : 0,
    x:
      phase < 0.8
        ? -2.8
        : phase < 1.1
          ? -2.8 + 5.2 * travel * travel
          : phase < 1.85
            ? 2.4 + Math.min(0.45, (phase - 1.1) * 0.6)
            : -2.8,
    playerVisible: phase < 1.85 || phase >= 2.1,
    targetVisible: phase < 1.1 || phase >= 6.5,
    status:
      phase < 0.8
        ? "LOCK ON"
        : phase < 1.1
          ? "Q — DASH!"
          : phase < 1.85
            ? "BONK! +50"
            : phase < 5.8
              ? "RECHARGING"
              : "READY FOR THE NEXT ONE",
  };
}

function healthPlayerX(phase) {
  if (phase < 1) return -2.4;
  if (phase < 1.35) {
    const travel = (phase - 1) / 0.35;
    return -2.4 + 3 * travel * travel;
  }
  if (phase < 6.5) return 0.6 + (phase - 1.35) * (1.4 / 5.15);
  return Math.min(2.7, 2 + (phase - 6.5) * 0.35);
}

export function healthFrame(time) {
  const phase = time % 10;
  const base = Math.floor(time / 10) * 100;
  const score = base + (phase >= 1.35 ? 50 : 0) + (phase >= 6.5 ? 50 : 0);
  return {
    phase,
    score,
    playerX: healthPlayerX(phase),
    targetX: phase < 4 ? 0.6 : 2,
    targetVisible: phase < 1.35 || (phase >= 4 && phase < 6.5),
    pickupX: healthPlayerX(5),
    damageX: healthPlayerX(3),
    dashing: phase >= 1 && phase < 1.35,
    bonked: (phase >= 1.35 && phase < 1.7) || (phase >= 6.5 && phase < 6.85),
    health: phase >= 3 && phase < 5 ? 80 : 100,
    charges: phase >= 1 && phase < 6.5 ? 3 : 4,
    cooldown: phase >= 1 ? Math.max(0, 6 - phase) : 0,
    progress: phase >= 1.35 && phase < 6.5 ? 50 : 0,
    hit: phase >= 3 && phase < 3.55,
    healed: phase >= 5 && phase < 5.8,
    earned: phase >= 6.5 && phase < 7.5,
    status:
      phase < 1
        ? "FRESH RUN. FOUR CHARGES."
        : phase < 1.35
          ? "Q DASH — ONE CHARGE USED"
          : phase < 3
            ? "BONK! +50 POINTS"
            : phase < 5
              ? "OUCH. −20 HEALTH"
              : phase < 6.5
                ? "PICKUP! +25 HEALTH"
                : phase < 8
                  ? "+50 POINTS. DASH CHARGE RESTORED."
                  : "FULL HEARTS. READY TO GO.",
  };
}
