export interface CharSpring {
  x: number;
  vx: number;
  y: number;
  vy: number;
  rot: number;
  vrot: number;
  scale: number;
  vscale: number;
  /** Temporary broken/collapsed physics mode until reassembled. */
  gravity: boolean;
  /** Resting broken pose (stays crooked/collapsed on the floor until reassembly). */
  broken: boolean;
  floorY: number;
}

export interface WordmarkFieldState {
  pointerActive: boolean;
  targetX: number;
  targetY: number;
  spotX: number;
  spotY: number;
  spotRadius: number;
  spotOpacity: number;
  pointerVx: number;
  lastPointerX: number;
  lastPointerTime: number;
  springs: CharSpring[];
}

export const PROXIMITY_RADIUS_PX = 185;
const SPRING_STIFFNESS = 230;
const SPRING_DAMPING = 19;
const GRAVITY_ACCEL = 1650;
const BOUNCE_RESTITUTION = 0.56;
const SETTLE_EPSILON = 0.015;

export function createCharSpring(): CharSpring {
  return {
    x: 0,
    vx: 0,
    y: 0,
    vy: 0,
    rot: 0,
    vrot: 0,
    scale: 1,
    vscale: 0,
    gravity: false,
    broken: false,
    floorY: 0,
  };
}

export function createWordmarkField(count: number): WordmarkFieldState {
  return {
    pointerActive: false,
    targetX: -999,
    targetY: -999,
    spotX: -999,
    spotY: -999,
    spotRadius: 240,
    spotOpacity: 0,
    pointerVx: 0,
    lastPointerX: 0,
    lastPointerTime: 0,
    springs: Array.from({ length: count }, createCharSpring),
  };
}

export function syncSpringCount(state: WordmarkFieldState, count: number): void {
  if (state.springs.length === count) return;
  while (state.springs.length < count) {
    state.springs.push(createCharSpring());
  }
  if (state.springs.length > count) {
    state.springs.length = count;
  }
}

/** Triggers a smooth radial spring shockwave outward from originIdx. */
export function scheduleShockwaveImpulse(
  state: WordmarkFieldState,
  originIdx: number,
  timers: number[],
  wakeLoop: () => void
): void {
  for (let i = 0; i < state.springs.length; i += 1) {
    const distance = Math.abs(i - originIdx);
    const delayMs = distance * 28;
    const falloff = Math.max(0.32, 1 - distance * 0.08);
    const dir = i === originIdx ? 0 : i < originIdx ? -1 : 1;

    const timerId = window.setTimeout(() => {
      const sp = state.springs[i];
      if (!sp) return;
      sp.vy -= 215 * falloff;
      sp.vx += dir * 42 * falloff;
      sp.vrot += dir * 32 * falloff;
      sp.vscale += 0.95 * falloff;
      wakeLoop();
    }, delayMs);
    timers.push(timerId);
  }
}

/** Easter egg: breaks & scatters every letter into tumbled, crooked pieces that stay collapsed until reassembled. */
export function triggerGravityBounce(
  state: WordmarkFieldState,
  wakeLoop: () => void,
  intensity = 1
): void {
  const boost = Math.min(1.45, Math.max(0.85, intensity));
  for (let i = 0; i < state.springs.length; i += 1) {
    const sp = state.springs[i];
    if (!sp) continue;
    const sign = (i + Math.floor(Math.random() * 2)) % 2 === 0 ? 1 : -1;
    sp.gravity = true;
    sp.broken = true;
    sp.floorY = 4 + ((i * 7) % 14);
    sp.vy = -(280 + Math.random() * 240) * boost;
    sp.vx = sign * (45 + Math.random() * 95) * boost;
    sp.vrot = sign * (130 + Math.random() * 210) * boost;
    sp.vscale = 0.6;
  }
  wakeLoop();
}

/** Smoothly pulls all broken/scattered letters back into crisp alignment via damped springs. */
export function reassembleWordmark(
  state: WordmarkFieldState,
  wakeLoop: () => void
): void {
  for (let i = 0; i < state.springs.length; i += 1) {
    const sp = state.springs[i];
    if (!sp) continue;
    sp.gravity = false;
    sp.broken = false;
    sp.floorY = 0;
  }
  wakeLoop();
}

/**
 * Advances all springs & spotlight inertia by `dt` seconds (clamped for tab switches).
 * Returns `true` if the animation still has motion and should schedule another frame.
 */
export function stepWordmarkPhysics(
  state: WordmarkFieldState,
  centers: number[],
  dtRaw: number
): boolean {
  const dt = Math.min(0.032, Math.max(0.001, dtRaw));
  const followAlpha = 1 - Math.exp(-16 * dt);
  const fadeAlpha = 1 - Math.exp(-10 * dt);

  // Smooth spotlight position & velocity-reactive radius
  if (state.pointerActive) {
    if (state.spotX < -500) {
      state.spotX = state.targetX;
      state.spotY = state.targetY;
    } else {
      state.spotX += (state.targetX - state.spotX) * followAlpha;
      state.spotY += (state.targetY - state.spotY) * followAlpha;
    }
    const speedBoost = Math.min(85, Math.abs(state.pointerVx) * 0.065);
    const targetRadius = 245 + speedBoost;
    state.spotRadius += (targetRadius - state.spotRadius) * followAlpha;
    state.spotOpacity += (1 - state.spotOpacity) * fadeAlpha;
    state.pointerVx *= Math.exp(-10 * dt);
  } else {
    state.spotOpacity += (0 - state.spotOpacity) * fadeAlpha;
    state.spotRadius += (240 - state.spotRadius) * fadeAlpha;
    state.pointerVx *= Math.exp(-12 * dt);
    if (state.spotOpacity < 0.005) state.spotOpacity = 0;
  }

  let anyActive =
    state.pointerActive ||
    state.spotOpacity > 0.005 ||
    Math.abs(state.spotRadius - 240) > 0.25;

  for (let i = 0; i < state.springs.length; i += 1) {
    const sp = state.springs[i];
    const center = centers[i];

    let targetX = 0;
    let targetY = 0;
    let targetRot = 0;
    let targetScale = 1;

    if (state.pointerActive && center !== undefined && center > -1000) {
      const dx = state.spotX - center;
      const dist = Math.abs(dx);
      const raw = Math.max(0, 1 - dist / PROXIMITY_RADIUS_PX);
      const smooth = raw * raw * (3 - 2 * raw);
      targetY = -10.5 * smooth;
      targetX = Math.max(-5, Math.min(5, dx * 0.032)) * smooth;
      const velTilt = Math.max(-5.5, Math.min(5.5, state.pointerVx * 0.005));
      const posTilt = (dx / PROXIMITY_RADIUS_PX) * 3.2;
      targetRot = (posTilt + velTilt) * smooth;
      targetScale = 1 + 0.042 * smooth;
    }

    if (sp.gravity) {
      sp.vy += GRAVITY_ACCEL * dt;
      sp.y += sp.vy * dt;
      sp.x = Math.max(-90, Math.min(90, sp.x + sp.vx * dt));
      sp.vx *= Math.exp(-2.6 * dt);
      sp.rot = Math.max(-72, Math.min(72, sp.rot + sp.vrot * dt));
      sp.vrot *= Math.exp(-3.1 * dt);
      sp.scale += (1 - sp.scale) * followAlpha;
      sp.vscale = 0;

      if (sp.y >= sp.floorY) {
        sp.y = sp.floorY;
        if (Math.abs(sp.vy) > 65) {
          sp.vy = -sp.vy * BOUNCE_RESTITUTION;
          sp.vx *= 0.72;
          sp.vrot *= 0.58;
        } else {
          sp.vy = 0;
          sp.vx = 0;
          sp.vrot = 0;
          sp.gravity = false;
        }
      }
      anyActive = true;
      continue;
    }

    // Stay visibly broken/collapsed on the floor until reassembleWordmark() is called
    if (sp.broken) {
      continue;
    }

    // Standard critically damped harmonic springs
    const ax = (targetX - sp.x) * SPRING_STIFFNESS - sp.vx * SPRING_DAMPING;
    const ay = (targetY - sp.y) * SPRING_STIFFNESS - sp.vy * SPRING_DAMPING;
    const arot = (targetRot - sp.rot) * SPRING_STIFFNESS - sp.vrot * SPRING_DAMPING;
    const ascale = (targetScale - sp.scale) * SPRING_STIFFNESS - sp.vscale * SPRING_DAMPING;

    sp.vx += ax * dt;
    sp.x += sp.vx * dt;
    sp.vy += ay * dt;
    sp.y += sp.vy * dt;
    sp.vrot += arot * dt;
    sp.rot += sp.vrot * dt;
    sp.vscale += ascale * dt;
    sp.scale += sp.vscale * dt;

    const isMoving =
      Math.abs(sp.x - targetX) > SETTLE_EPSILON ||
      Math.abs(sp.vx) > SETTLE_EPSILON ||
      Math.abs(sp.y - targetY) > SETTLE_EPSILON ||
      Math.abs(sp.vy) > SETTLE_EPSILON ||
      Math.abs(sp.rot - targetRot) > SETTLE_EPSILON ||
      Math.abs(sp.vrot) > SETTLE_EPSILON ||
      Math.abs(sp.scale - targetScale) > 0.0008 ||
      Math.abs(sp.vscale) > 0.002;

    if (isMoving) {
      anyActive = true;
    } else {
      sp.x = targetX;
      sp.vx = 0;
      sp.y = targetY;
      sp.vy = 0;
      sp.rot = targetRot;
      sp.vrot = 0;
      sp.scale = targetScale;
      sp.vscale = 0;
    }
  }

  return anyActive;
}

export const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>#_';

export const SECRET_MOTTOS = [
  'BUILT IN CAVITE',
  'SHIP CLEAN CODE',
  'FULL-STACK CRAFT',
] as const;

export function applyWordmarkDomFrame(
  stageEl: HTMLDivElement,
  state: WordmarkFieldState,
  innerLayers: Array<Array<HTMLSpanElement | null>>
): void {
  stageEl.style.setProperty('--fx', `${state.spotX.toFixed(1)}px`);
  stageEl.style.setProperty('--fy', `${state.spotY.toFixed(1)}px`);
  stageEl.style.setProperty('--spot-radius', `${state.spotRadius.toFixed(1)}px`);
  stageEl.style.setProperty('--spot-opacity', state.spotOpacity.toFixed(3));

  const width = stageEl.clientWidth || 1;
  const height = stageEl.clientHeight || 1;
  stageEl.style.setProperty('--foil-x', `${((state.spotX / width - 0.5) * -22).toFixed(2)}%`);
  stageEl.style.setProperty('--foil-y', `${((state.spotY / height - 0.5) * -18).toFixed(2)}%`);

  for (let i = 0; i < state.springs.length; i += 1) {
    const sp = state.springs[i];
    const transform =
      Math.abs(sp.x) < 0.02 &&
      Math.abs(sp.y) < 0.02 &&
      Math.abs(sp.rot) < 0.02 &&
      Math.abs(sp.scale - 1) < 0.001
        ? 'translate3d(0, 0, 0)'
        : `translate3d(${sp.x.toFixed(2)}px, ${sp.y.toFixed(2)}px, 0) rotate(${sp.rot.toFixed(2)}deg) scale(${sp.scale.toFixed(4)})`;

    for (let layer = 0; layer < 3; layer += 1) {
      const node = innerLayers[layer]?.[i];
      if (node) node.style.transform = transform;
    }
  }
}

export function startGlyphScramble(
  target: string,
  durationMs: number,
  onFrame: (text: string) => void,
  onDone: () => void
): () => void {
  const start = performance.now();
  const targetChars = Array.from(target);
  let rafId = 0;

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / durationMs);
    const resolvedCount = Math.floor(progress * targetChars.length);
    const next = targetChars
      .map((ch, idx) =>
        ch === ' ' || idx < resolvedCount
          ? ch
          : SCRAMBLE_GLYPHS[Math.floor((now * 0.04 + idx * 7) % SCRAMBLE_GLYPHS.length)]
      )
      .join('');
    onFrame(next);
    if (progress < 1) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rafId = 0;
      onFrame(target);
      onDone();
    }
  };

  rafId = window.requestAnimationFrame(tick);
  return () => {
    if (rafId !== 0) window.cancelAnimationFrame(rafId);
  };
}
