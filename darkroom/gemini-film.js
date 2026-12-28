// gemini-film.js
// Earthward Darkroom (星空暗房) - Biscuit Tin Pinhole Star-Trail Film Renderer (R1)
// Native ES Module, zero external dependencies, deterministic & synchronous.

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Unsigned 32-bit deterministic mixer (SplitMix32 step)
function hash32(x) {
  let z = (x >>> 0);
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  return (z ^ (z >>> 16)) >>> 0;
}

function combineSeed(a, b) {
  return hash32((a >>> 0) ^ Math.imul(hash32(b >>> 0), 0x9e3779b1));
}

// Seeded PRNG (Mulberry32)
function createRng(seed32) {
  let state = (seed32 >>> 0) || 0x6d2b79f5;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createOffscreen(ctx, w, h) {
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  try {
    if (ctx && ctx.canvas && ctx.canvas.ownerDocument && typeof ctx.canvas.ownerDocument.createElement === 'function') {
      const c = ctx.canvas.ownerDocument.createElement('canvas');
      c.width = iw;
      c.height = ih;
      return c;
    }
  } catch (_) {}
  try {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const c = document.createElement('canvas');
      c.width = iw;
      c.height = ih;
      return c;
    }
  } catch (_) {}
  try {
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(iw, ih);
    }
  } catch (_) {}
  return null;
}

// Build deterministic scene catalog strictly from (seed, startMs).
// NEVER consume PRNG conditioned on `seconds`, guaranteeing identical star origins
// and spatial relationships whenever exposure time is extended.
function buildNegativeCatalog(seed32, startMs) {
  const tinRng = createRng(combineSeed(seed32, 0x51a7c0de));

  // Hand-punched pinhole center (slightly off-center) & tin tilt
  const optU = 0.47 + tinRng() * 0.06;
  const optV = 0.46 + tinRng() * 0.08;
  const tiltRad = (tinRng() - 0.5) * 0.065;

  // Tape light-leak edge: 0=right, 1=left, 2=bottom, 3=top
  const leakEdge = Math.floor(tinRng() * 4);
  const leakPos = 0.18 + tinRng() * 0.64;
  const leakSpread = 0.20 + tinRng() * 0.14;
  const leakStrength = 0.72 + tinRng() * 0.42;

  // Apparent celestial rotation pole near one outer periphery
  // so trails carve sweeping curves across the 3:2 porthole frame.
  const poleSide = tinRng() < 0.5 ? 1 : -1;
  const poleU = poleSide > 0
    ? (0.86 + tinRng() * 0.28)
    : (-0.14 + tinRng() * 0.28);
  const poleV = -0.18 + tinRng() * 0.42;
  const rotDir = poleSide > 0 ? -1 : 1;

  // Ship attitude/sky sweep rate: 1 full apparent revolution = 30 hours (108000s)
  // 10s -> 0.033 deg (pinhole dots)
  // 1800s -> 6.0 deg (curved short dashes)
  // 28800s -> 96.0 deg (night-long sweeping arcs)
  // 259200s -> 864 deg (2.4 sweeps, full luminous structure veiled in milky silver)
  const omega = (Math.PI * 2) / 108000;

  // Deterministic quiet hull micro-tremor (thruster trim ~3.5-6.2h into exposure)
  const joltTime = 12600 + tinRng() * 9800;
  const joltAmpNorm = (0.0018 + tinRng() * 0.0014) * (tinRng() < 0.5 ? 1 : -1);

  // Quiet wingtip / porthole-edge navigation beacon pulses near opposite corner
  const beaconCorner = poleSide > 0 ? 0 : 1;
  const beaconStartU = beaconCorner === 0 ? (0.06 + tinRng() * 0.14) : (0.80 + tinRng() * 0.14);
  const beaconStartV = 0.08 + tinRng() * 0.15;
  const beaconDriftU = (beaconCorner === 0 ? 1 : -1) * (0.08 + tinRng() * 0.09);
  const beaconDriftV = 0.05 + tinRng() * 0.08;
  const beaconArcBow = (tinRng() - 0.5) * 0.045;

  // Physical dust specks & hairline emulsion scratches on this sheet of paper
  const dust = [];
  for (let i = 0; i < 9; i++) {
    dust.push({
      u: 0.06 + tinRng() * 0.88,
      v: 0.07 + tinRng() * 0.86,
      size: 0.65 + tinRng() * 1.15,
      dark: tinRng() < 0.62,
      alpha: 0.18 + tinRng() * 0.24,
      elong: 1.0 + tinRng() * 1.4,
      ang: tinRng() * Math.PI
    });
  }

  const scratches = [];
  for (let i = 0; i < 2; i++) {
    const su = 0.10 + tinRng() * 0.80;
    const sv = 0.12 + tinRng() * 0.76;
    const len = 0.05 + tinRng() * 0.11;
    const ang = (tinRng() - 0.5) * 0.9 + (i === 0 ? 0.35 : -1.1);
    scratches.push({
      u0: su,
      v0: sv,
      u1: su + Math.cos(ang) * len,
      v1: sv + Math.sin(ang) * len * 1.5,
      curve: (tinRng() - 0.5) * 0.025,
      alpha: 0.07 + tinRng() * 0.07
    });
  }

  // Sky catalog seeded by seed32; startMs sets smooth sidereal phase angle
  const skyRng = createRng(combineSeed(seed32, 0x2f6e2b1a));
  const safeStartMs = Number.isFinite(startMs) ? startMs : 0;
  const startPhase = (((safeStartMs / 1000) * omega) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);

  // Subtle galactic dust ribbon orientation
  const bandAngle = skyRng() * Math.PI * 2;
  const bandOffset = (skyRng() - 0.5) * 0.28;

  // Archival silver-halide muted spectral tints
  const spectra = [
    [224, 234, 248], // cool blue-silver
    [240, 241, 240], // neutral silver
    [245, 238, 224], // warm ivory-silver
    [242, 224, 200], // muted amber-silver
    [234, 206, 188]  // faint warm copper-silver
  ];

  // 480 stars in polar coordinates around (poleU, poleV) in height-normalized units
  const rMin = 0.08;
  const rMax = 1.92;
  const stars = [];
  const totalStars = 480;

  for (let i = 0; i < totalStars; i++) {
    let mag;
    if (i < 40) {
      // Hero landmark stars (clear at 10s, persistent anchors at 8h & 72h)
      mag = 0.40 + skyRng() * 1.25;
    } else if (i < 150) {
      // Primary stars
      mag = 1.65 + skyRng() * 1.30;
    } else if (i < 320) {
      // Secondary stars
      mag = 2.95 + skyRng() * 1.35;
    } else {
      // Fine background star threads
      mag = 4.30 + skyRng() * 1.35;
    }

    let r;
    if (i < 40) {
      r = 0.24 + Math.sqrt(skyRng()) * 1.30;
    } else {
      r = Math.sqrt(lerp(rMin * rMin, rMax * rMax, skyRng()));
    }

    let baseAngle = skyRng() * Math.PI * 2;
    if (i >= 150 && skyRng() < 0.34) {
      const pull = (skyRng() - 0.5) * 0.55;
      baseAngle = bandAngle + pull + (skyRng() < 0.5 ? 0 : Math.PI);
    }

    const specPick = skyRng();
    let specIdx = 1;
    if (specPick < 0.22) specIdx = 0;
    else if (specPick < 0.56) specIdx = 1;
    else if (specPick < 0.80) specIdx = 2;
    else if (specPick < 0.94) specIdx = 3;
    else specIdx = 4;

    const flickerSeed = skyRng() * Math.PI * 2;
    const flickerFreq = 2.5 + skyRng() * 6.5;

    stars.push({
      r,
      angle0: baseAngle + startPhase,
      mag,
      color: spectra[specIdx],
      flickerSeed,
      flickerFreq,
      isHero: i < 40,
      isPrimary: i < 150
    });
  }

  // Deep-space unresolved dust clouds rotating gently with sky
  const dustClouds = [];
  for (let i = 0; i < 18; i++) {
    const along = (i / 17 - 0.5) * 1.65 + (skyRng() - 0.5) * 0.18;
    const across = bandOffset + (skyRng() - 0.5) * 0.32;
    const cu = 0.5 + Math.cos(bandAngle) * along - Math.sin(bandAngle) * across;
    const cv = 0.5 + Math.sin(bandAngle) * along + Math.cos(bandAngle) * across;
    const dx = (cu - poleU) * 1.5;
    const dy = (cv - poleV);
    const cr = Math.hypot(dx, dy);
    const ca = Math.atan2(dy, dx);
    dustClouds.push({
      r: cr,
      angle0: ca + startPhase * 0.15,
      radius: 0.14 + skyRng() * 0.22,
      density: 0.55 + skyRng() * 0.65,
      warmth: skyRng()
    });
  }

  return {
    optU,
    optV,
    tiltRad,
    leakEdge,
    leakPos,
    leakSpread,
    leakStrength,
    poleU,
    poleV,
    rotDir,
    omega,
    joltTime,
    joltAmpNorm,
    beacon: {
      startU: beaconStartU,
      startV: beaconStartV,
      driftU: beaconDriftU,
      driftV: beaconDriftV,
      bow: beaconArcBow
    },
    dust,
    scratches,
    stars,
    dustClouds,
    grainSeed: combineSeed(seed32, 0x91e10da5)
  };
}

// Authentic pinhole cos^4-like optical illumination falloff
function pinholeFalloff(x, y, optX, optY, maxDiag) {
  const dx = x - optX;
  const dy = y - optY;
  const d = Math.hypot(dx, dy) / (maxDiag * 0.66);
  const c2 = 1 / (1 + d * d * 0.85);
  return c2 * c2;
}

// Deterministic silver-halide grain + darkroom developer mottle
function drawEmulsionTexture(ctx, width, height, grainSeed, ev, overExp) {
  const gw = 300;
  const gh = 200;
  const off = createOffscreen(ctx, gw, gh);
  if (!off) return;
  const octx = off.getContext('2d');
  if (!octx) return;

  const img = octx.createImageData(gw, gh);
  const data = img.data;
  const rng = createRng(grainSeed);

  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const f1 = 2.2 + rng() * 1.4;
  const f2 = 3.1 + rng() * 1.8;

  const grainAmp = lerp(16, 26, clamp(ev / 13, 0, 1)) * lerp(1.0, 0.78, overExp);
  const mottleAmp = lerp(7, 13, clamp(ev / 14, 0, 1)) * lerp(1.0, 1.35, overExp);

  for (let y = 0; y < gh; y++) {
    const ny = y / gh;
    for (let x = 0; x < gw; x++) {
      const nx = x / gw;
      const n = (rng() + rng() - 1.0);
      const m =
        Math.sin(nx * f1 * Math.PI + p1) * Math.cos(ny * f2 * Math.PI + p2) * 0.55 +
        Math.sin((nx * 1.7 + ny * 1.3) * Math.PI * 2.1 + p3) * 0.45;

      const delta = n * grainAmp + m * mottleAmp;
      const v = clamp(Math.round(128 + delta), 0, 255);
      const idx = (y * gw + x) * 4;
      data[idx] = clamp(v + (overExp > 0.3 ? 2 : 0), 0, 255);
      data[idx + 1] = v;
      data[idx + 2] = clamp(v - (overExp > 0.3 ? 2 : 1), 0, 255);
      data[idx + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = lerp(0.32, 0.42, clamp(ev / 13, 0, 1)) * lerp(1.0, 0.72, overExp);
  ctx.drawImage(off, 0, 0, width, height);

  // Fine high-frequency micro-grain tile for crisp 1800x1200 exports
  const fw = 180;
  const fh = 120;
  const fine = createOffscreen(ctx, fw, fh);
  if (fine) {
    const fctx = fine.getContext('2d');
    if (fctx) {
      const fimg = fctx.createImageData(fw, fh);
      const fd = fimg.data;
      const frng = createRng(combineSeed(grainSeed, 0x3c6ef372));
      for (let i = 0; i < fw * fh; i++) {
        const g = clamp(Math.round(128 + (frng() + frng() - 1.0) * 34), 0, 255);
        const k = i * 4;
        fd[k] = g;
        fd[k + 1] = g;
        fd[k + 2] = g;
        fd[k + 3] = 255;
      }
      fctx.putImageData(fimg, 0, 0);
      const pat = ctx.createPattern(fine, 'repeat');
      if (pat) {
        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = lerp(0.18, 0.24, clamp(ev / 13, 0, 1)) * lerp(1.0, 0.65, overExp);
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, width, height);
      }
    }
  }
  ctx.restore();
}

// Draw one curved pinhole star trail (or soft pinhole dot for short exposures)
function drawStarTrail(ctx, star, params) {
  const {
    poleX, poleY, scale, optX, optY, maxDiag,
    rotDir, sweepRad, lapCount, tSec,
    joltTime, joltAngle, joltAmpPx,
    ev, overExp, passMode
  } = params;

  const R = star.r * params.height;
  const a0 = star.angle0;

  // Quick radial annulus culling against canvas viewport
  const margin = 40 * scale;
  const minDistToBox = Math.hypot(
    clamp(poleX, 0, params.width) - poleX,
    clamp(poleY, 0, params.height) - poleY
  );
  const maxDistToBox = Math.max(
    Math.hypot(poleX, poleY),
    Math.hypot(params.width - poleX, poleY),
    Math.hypot(poleX, params.height - poleY),
    Math.hypot(params.width - poleX, params.height - poleY)
  );
  if (R + margin < minDistToBox || R - margin > maxDistToBox) {
    return;
  }

  // Magnitude -> linear star flux
  const flux = Math.pow(10, -0.34 * (star.mag - 0.45));

  // Reciprocity visibility threshold by exposure stops
  const magLimit = 2.55 + ev * 0.265;
  const vis = smoothstep(magLimit + 0.55, magLimit - 0.95, star.mag);
  if (vis <= 0.004) return;

  if (passMode === 'solarized' && !star.isPrimary) return;

  const arcPx = R * sweepRad;
  const x0 = poleX + Math.cos(a0) * R;
  const y0 = poleY + Math.sin(a0) * R;

  // Quick offscreen rejection for very short exposures
  if (arcPx < 1.35 * scale) {
    if (x0 < -margin || x0 > params.width + margin || y0 < -margin || y0 > params.height + margin) {
      return;
    }
  }

  const midA = a0 + rotDir * Math.min(sweepRad, Math.PI) * 0.5;
  const sampleX = poleX + Math.cos(midA) * R;
  const sampleY = poleY + Math.sin(midA) * R;
  const vign = lerp(0.42, 1.0, pinholeFalloff(sampleX, sampleY, optX, optY, maxDiag));

  const exposureBoost = Math.pow(clamp(ev / 12.8, 0.08, 1.18), 0.72);
  const lapBoost = 1 + Math.min(1.2, Math.max(0, lapCount - 1) * 0.45);
  const brightness = clamp(flux * 1.35 * vis * exposureBoost * lapBoost * vign, 0, 1.0);
  if (brightness < 0.012) return;

  const desat = lerp(0.55, 0.82, overExp);
  const sr = Math.round(lerp(star.color[0], 238, desat));
  const sg = Math.round(lerp(star.color[1], 238, desat));
  const sb = Math.round(lerp(star.color[2], 235, desat));

  const baseW = (0.52 + Math.pow(flux, 0.44) * 1.42) * scale;

  // Short exposure: crisp soft pinhole star disc at exact origin (x0, y0)
  if (arcPx < 1.35 * scale && passMode === 'base') {
    const startVign = lerp(0.38, 1.0, pinholeFalloff(x0, y0, optX, optY, maxDiag));
    const dotAlpha = clamp((0.18 + flux * 0.92) * vis * startVign * lerp(0.72, 1.0, clamp(ev / 3.0, 0, 1)), 0, 0.95);
    const rOuter = baseW * 2.45;
    const grad = ctx.createRadialGradient(x0, y0, 0, x0, y0, rOuter);
    grad.addColorStop(0, `rgba(${sr},${sg},${sb},${dotAlpha.toFixed(3)})`);
    grad.addColorStop(0.34, `rgba(${sr},${sg},${sb},${(dotAlpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x0, y0, rOuter, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Organic curved polyline along [a0, a0 + rotDir * sweepRad]
  // Note: radial modulation is zero-anchored at da=0 so pts[0] == (x0, y0) exactly.
  const stepRad = Math.min(0.06, Math.max(0.014, (6.5 * scale) / Math.max(R, 30 * scale)));
  const steps = Math.max(4, Math.min(120, Math.ceil(sweepRad / stepRad)));
  const ptsX = new Float32Array(steps + 1);
  const ptsY = new Float32Array(steps + 1);

  const hasJolt = tSec > joltTime && joltAngle < sweepRad;
  const joltWidth = 0.016;
  const sin0 = Math.sin(star.flickerSeed);

  let anyInFrame = false;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const da = frac * sweepRad;
    const ang = a0 + rotDir * da;

    let dr = (Math.sin(da * star.flickerFreq + star.flickerSeed) - sin0) * 0.16 * scale;
    if (hasJolt) {
      const dj = (da - joltAngle) / joltWidth;
      if (Math.abs(dj) < 3.0) {
        dr += Math.exp(-dj * dj) * joltAmpPx;
      }
    }

    const rr = R + dr;
    const px = poleX + Math.cos(ang) * rr;
    const py = poleY + Math.sin(ang) * rr;
    ptsX[i] = px;
    ptsY[i] = py;
    if (!anyInFrame && px >= -margin && px <= params.width + margin && py >= -margin && py <= params.height + margin) {
      anyInFrame = true;
    }
  }
  if (!anyInFrame) return;

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(ptsX[0], ptsY[0]);
    for (let i = 1; i <= steps; i++) {
      ctx.lineTo(ptsX[i], ptsY[i]);
    }
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (passMode === 'solarized') {
    // High-key milky overexposure relief: subtle pewter edge + creamy silver core
    const solAmt = smoothstep(0.18, 0.95, overExp);
    const heroWeight = star.isHero ? 1.0 : 0.52;
    const edgeAlpha = clamp(brightness * solAmt * heroWeight * 0.34, 0, 0.36);
    const coreAlpha = clamp(brightness * solAmt * heroWeight * 0.62, 0, 0.68);

    tracePath();
    ctx.strokeStyle = `rgba(74,79,87,${edgeAlpha.toFixed(3)})`;
    ctx.lineWidth = baseW * 2.55;
    ctx.stroke();

    tracePath();
    ctx.strokeStyle = `rgba(249,247,242,${coreAlpha.toFixed(3)})`;
    ctx.lineWidth = baseW * 1.15;
    ctx.stroke();

    if (star.isHero) {
      const beadR = baseW * 1.75;
      const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, beadR);
      g.addColorStop(0, `rgba(252,250,245,${(coreAlpha * 0.9).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(92,98,106,${(edgeAlpha * 0.65).toFixed(3)})`);
      g.addColorStop(1, 'rgba(92,98,106,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x0, y0, beadR, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Standard darkroom multi-pass silver-halide trail
  if (star.isPrimary || brightness > 0.22) {
    tracePath();
    ctx.strokeStyle = `rgba(${sr},${sg},${sb},${(brightness * 0.16).toFixed(3)})`;
    ctx.lineWidth = baseW * 3.1;
    ctx.stroke();
  }

  tracePath();
  ctx.strokeStyle = `rgba(${sr},${sg},${sb},${(brightness * 0.56).toFixed(3)})`;
  ctx.lineWidth = baseW * 1.32;
  ctx.stroke();

  if (brightness > 0.18) {
    tracePath();
    ctx.strokeStyle = `rgba(248,247,242,${(brightness * 0.66).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.45 * scale, baseW * 0.60);
    ctx.stroke();
  }

  // Shutter-pull settlement bead at exact starting coordinate (x0, y0)
  if (star.isPrimary) {
    const beadAlpha = clamp(brightness * 0.54, 0, 0.58);
    const beadR = baseW * 1.65;
    const bg = ctx.createRadialGradient(x0, y0, 0, x0, y0, beadR);
    bg.addColorStop(0, `rgba(250,249,244,${beadAlpha.toFixed(3)})`);
    bg.addColorStop(0.5, `rgba(${sr},${sg},${sb},${(beadAlpha * 0.35).toFixed(3)})`);
    bg.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x0, y0, beadR, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Quiet wingtip / porthole navigation lamp pulses recorded over long exposure
function drawNavigationBeacon(ctx, cat, width, height, scale, tSec, overExp) {
  if (tSec < 120) return;
  const b = cat.beacon;
  const maxPulses = 22;
  const progress = clamp(Math.log2(1 + tSec / 240) / 8.2, 0, 1);
  const count = Math.max(1, Math.min(maxPulses, Math.floor(1 + progress * (maxPulses - 1))));
  const baseAlpha = lerp(0.06, 0.42, smoothstep(180, 18000, tSec)) * lerp(1.0, 0.48, overExp);

  ctx.save();
  for (let i = 0; i < count; i++) {
    const f = i / (maxPulses - 1);
    const u = b.startU + b.driftU * f;
    const v = b.startV + b.driftV * f + Math.sin(f * Math.PI) * b.bow;
    const x = u * width;
    const y = v * height;
    const pulseFade = 0.65 + 0.35 * Math.sin(f * Math.PI);
    const a = baseAlpha * pulseFade;
    const rad = (1.6 + 0.6 * pulseFade) * scale;

    const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 2.4);
    if (overExp > 0.5) {
      g.addColorStop(0, `rgba(176,124,116,${a.toFixed(3)})`);
      g.addColorStop(1, 'rgba(176,124,116,0)');
    } else {
      g.addColorStop(0, `rgba(218,128,108,${a.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(184,96,82,${(a * 0.45).toFixed(3)})`);
      g.addColorStop(1, 'rgba(184,96,82,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Hand-taped electrical-tape seam light leak along one tin edge
function drawTapeLightLeak(ctx, cat, width, height, ev, overExp) {
  const leakAlpha =
    (0.03 + 0.13 * smoothstep(2.0, 13.5, ev) + 0.24 * overExp) * cat.leakStrength;

  let lx, ly, rx, ry;
  if (cat.leakEdge === 0) {
    lx = width * 1.02; ly = height * cat.leakPos;
    rx = width * cat.leakSpread; ry = height * 0.42;
  } else if (cat.leakEdge === 1) {
    lx = -width * 0.02; ly = height * cat.leakPos;
    rx = width * cat.leakSpread; ry = height * 0.42;
  } else if (cat.leakEdge === 2) {
    lx = width * cat.leakPos; ly = height * 1.02;
    rx = width * 0.36; ry = height * cat.leakSpread;
  } else {
    lx = width * cat.leakPos; ly = -height * 0.02;
    rx = width * 0.36; ry = height * cat.leakSpread;
  }

  const R = Math.max(rx, ry);
  ctx.save();
  ctx.translate(lx, ly);
  ctx.scale(rx / R, ry / R);

  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  const lr = Math.round(lerp(186, 236, overExp));
  const lg = Math.round(lerp(122, 224, overExp));
  const lb = Math.round(lerp(88, 206, overExp));

  ctx.globalCompositeOperation = overExp > 0.55 ? 'source-over' : 'screen';
  g.addColorStop(0, `rgba(${lr},${lg},${lb},${clamp(leakAlpha, 0, 0.48).toFixed(3)})`);
  g.addColorStop(0.42, `rgba(${lr},${lg},${lb},${clamp(leakAlpha * 0.42, 0, 0.25).toFixed(3)})`);
  g.addColorStop(1, `rgba(${lr},${lg},${lb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Physical paper dust & fine emulsion scratches from sliding paper into tin slit
function drawPaperArtifacts(ctx, cat, width, height, scale, ev, overExp) {
  ctx.save();
  const dustVis = lerp(0.55, 1.0, clamp(ev / 8, 0, 1));
  for (let i = 0; i < cat.dust.length; i++) {
    const d = cat.dust[i];
    const x = d.u * width;
    const y = d.v * height;
    const r = d.size * scale;
    const isDarkSpeck = overExp > 0.45 ? true : d.dark;
    const col = isDarkSpeck
      ? (overExp > 0.45 ? 'rgba(84,88,94,' : 'rgba(5,6,8,')
      : 'rgba(218,216,210,';
    const a = d.alpha * dustVis * (isDarkSpeck ? 0.9 : 0.55);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(d.ang);
    ctx.scale(d.elong, 1);
    ctx.fillStyle = `${col}${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < cat.scratches.length; i++) {
    const s = cat.scratches[i];
    const x0 = s.u0 * width;
    const y0 = s.v0 * height;
    const x1 = s.u1 * width;
    const y1 = s.v1 * height;
    const cx = (x0 + x1) * 0.5 + s.curve * width;
    const cy = (y0 + y1) * 0.5 - s.curve * height;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.strokeStyle = overExp > 0.45
      ? `rgba(96,100,106,${(s.alpha * 1.15).toFixed(3)})`
      : `rgba(210,208,202,${(s.alpha * lerp(0.65, 1.0, clamp(ev / 10, 0, 1))).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.45, 0.55 * scale);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderFilm(ctx, { width, height, seed, seconds, startMs }) {
  const W = Math.max(1, Math.round(Number(width) || 600));
  const H = Math.max(1, Math.round(Number(height) || 400));
  const seed32 = (Number(seed) || 0) >>> 0;
  const tSec = Math.max(0, Number.isFinite(Number(seconds)) ? Number(seconds) : 0);
  const tStart = Number.isFinite(Number(startMs)) ? Number(startMs) : 0;

  ctx.save();
  try {
    const scale = H / 400;
    const maxDiag = Math.hypot(W, H);
    const cat = buildNegativeCatalog(seed32, tStart);

    // Continuous photographic exposure curve (stops)
    const ev = Math.log2(1 + tSec / 3.5);
    // Smooth milky silver-gray overexposure onset past ~9h -> rich pearl silver at 72h
    const overExp = smoothstep(13.15, 16.35, ev);

    const optX = cat.optU * W;
    const optY = cat.optV * H;
    const poleX = cat.poleU * W;
    const poleY = cat.poleV * H;

    // 1. Opaque archival paper base (silver-obsidian night -> smoky silver)
    const nightLift = clamp(ev / 13.0, 0, 1);
    const baseC_R = Math.round(lerp(lerp(13, 29, nightLift), 184, overExp));
    const baseC_G = Math.round(lerp(lerp(16, 34, nightLift), 187, overExp));
    const baseC_B = Math.round(lerp(lerp(22, 44, nightLift), 185, overExp));

    const edgeC_R = Math.round(lerp(lerp(4, 8, nightLift), 102, overExp));
    const edgeC_G = Math.round(lerp(lerp(5, 10, nightLift), 107, overExp));
    const edgeC_B = Math.round(lerp(lerp(7, 13, nightLift), 114, overExp));

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgb(${edgeC_R},${edgeC_G},${edgeC_B})`;
    ctx.fillRect(0, 0, W, H);

    const baseGrad = ctx.createRadialGradient(
      optX, optY, maxDiag * 0.03,
      optX, optY, maxDiag * 0.72
    );
    baseGrad.addColorStop(0, `rgb(${baseC_R},${baseC_G},${baseC_B})`);
    baseGrad.addColorStop(0.56, `rgb(${Math.round(lerp(baseC_R, edgeC_R, 0.42))},${Math.round(lerp(baseC_G, edgeC_G, 0.42))},${Math.round(lerp(baseC_B, edgeC_B, 0.42))})`);
    baseGrad.addColorStop(1, `rgb(${edgeC_R},${edgeC_G},${edgeC_B})`);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Deep-space unresolved dust band (rotates & softly smears with time)
    const dustAlphaScale = lerp(0.035, 0.145, smoothstep(1.0, 12.8, ev)) * lerp(1.0, 0.42, overExp);
    const rawSweep = tSec * cat.omega;
    const sweepRad = Math.min(rawSweep, Math.PI * 2);
    const lapCount = rawSweep / (Math.PI * 2);

    ctx.save();
    ctx.globalCompositeOperation = overExp > 0.65 ? 'source-over' : 'screen';
    const smearSamples = tSec > 1200 ? 5 : 1;
    for (let i = 0; i < cat.dustClouds.length; i++) {
      const dc = cat.dustClouds[i];
      const cr = dc.r * H;
      const rad = dc.radius * H;
      for (let s = 0; s < smearSamples; s++) {
        const sf = smearSamples === 1 ? 0 : s / (smearSamples - 1);
        const ang = dc.angle0 + cat.rotDir * Math.min(sweepRad, Math.PI * 0.9) * sf;
        const cx = poleX + Math.cos(ang) * cr;
        const cy = poleY + Math.sin(ang) * cr;
        const a = (dustAlphaScale * dc.density) / smearSamples;
        const crCol = Math.round(lerp(148, 178, dc.warmth));
        const cgCol = Math.round(lerp(158, 176, dc.warmth));
        const cbCol = Math.round(lerp(178, 172, dc.warmth));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, `rgba(${crCol},${cgCol},${cbCol},${a.toFixed(4)})`);
        g.addColorStop(0.55, `rgba(${crCol},${cgCol},${cbCol},${(a * 0.35).toFixed(4)})`);
        g.addColorStop(1, `rgba(${crCol},${cgCol},${cbCol},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Star field & curved pinhole trails (base silver emulsion pass)
    const joltAngle = cat.joltTime * cat.omega;
    const joltAmpPx = cat.joltAmpNorm * H;
    const trailParams = {
      width: W,
      height: H,
      poleX,
      poleY,
      scale,
      optX,
      optY,
      maxDiag,
      rotDir: cat.rotDir,
      sweepRad,
      lapCount,
      tSec,
      joltTime: cat.joltTime,
      joltAngle,
      joltAmpPx,
      ev,
      overExp,
      passMode: 'base'
    };

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < cat.stars.length; i++) {
      drawStarTrail(ctx, cat.stars[i], trailParams);
    }
    ctx.restore();

    // 4. Milky silver-gray overexposure veil (past ~10h -> 72h pearl haze)
    if (overExp > 0.01) {
      ctx.save();
      const veilCenterA = clamp(overExp * 0.72, 0, 0.74);
      const veilEdgeA = clamp(overExp * 0.42, 0, 0.45);
      const vg = ctx.createRadialGradient(
        optX, optY, maxDiag * 0.02,
        optX, optY, maxDiag * 0.74
      );
      vg.addColorStop(0, `rgba(222,221,214,${veilCenterA.toFixed(3)})`);
      vg.addColorStop(0.58, `rgba(196,198,196,${(veilCenterA * 0.82).toFixed(3)})`);
      vg.addColorStop(1, `rgba(136,141,148,${veilEdgeA.toFixed(3)})`);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Re-emerge landmark star trails in high-key solarized silver relief
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      trailParams.passMode = 'solarized';
      for (let i = 0; i < cat.stars.length; i++) {
        drawStarTrail(ctx, cat.stars[i], trailParams);
      }
      ctx.restore();
    }

    // 5. Quiet wingtip navigation beacon pulses
    drawNavigationBeacon(ctx, cat, W, H, scale, tSec, overExp);

    // 6. Black electrical-tape seam light leak
    drawTapeLightLeak(ctx, cat, W, H, ev, overExp);

    // 7. Asymmetric pinhole vignette & cookie-tin interior frame shadow
    ctx.save();
    ctx.translate(optX, optY);
    ctx.rotate(cat.tiltRad);
    ctx.scale(1.06, 0.94);
    const vigR = maxDiag * 0.66;
    const vig = ctx.createRadialGradient(0, 0, vigR * 0.34, 0, 0, vigR);
    const vigPeak = lerp(0.78, 0.46, overExp);
    const vr = Math.round(lerp(3, 54, overExp));
    const vgCol = Math.round(lerp(4, 58, overExp));
    const vb = Math.round(lerp(6, 65, overExp));
    vig.addColorStop(0, `rgba(${vr},${vgCol},${vb},0)`);
    vig.addColorStop(0.55, `rgba(${vr},${vgCol},${vb},${(vigPeak * 0.24).toFixed(3)})`);
    vig.addColorStop(0.84, `rgba(${vr},${vgCol},${vb},${(vigPeak * 0.68).toFixed(3)})`);
    vig.addColorStop(1, `rgba(${vr},${vgCol},${vb},${vigPeak.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(-W * 1.4, -H * 1.4, W * 2.8, H * 2.8);
    ctx.restore();

    ctx.save();
    const lip = Math.round(14 * scale);
    const lipA = lerp(0.45, 0.22, overExp);
    const lipRgb = overExp > 0.5 ? '58,62,68' : '2,3,5';

    let lg = ctx.createLinearGradient(0, 0, 0, lip);
    lg.addColorStop(0, `rgba(${lipRgb},${lipA})`);
    lg.addColorStop(1, `rgba(${lipRgb},0)`);
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, lip);

    lg = ctx.createLinearGradient(0, H, 0, H - lip);
    lg.addColorStop(0, `rgba(${lipRgb},${lipA})`);
    lg.addColorStop(1, `rgba(${lipRgb},0)`);
    ctx.fillStyle = lg;
    ctx.fillRect(0, H - lip, W, lip);

    lg = ctx.createLinearGradient(0, 0, lip, 0);
    lg.addColorStop(0, `rgba(${lipRgb},${lipA})`);
    lg.addColorStop(1, `rgba(${lipRgb},0)`);
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, lip, H);

    lg = ctx.createLinearGradient(W, 0, W - lip, 0);
    lg.addColorStop(0, `rgba(${lipRgb},${lipA})`);
    lg.addColorStop(1, `rgba(${lipRgb},0)`);
    ctx.fillStyle = lg;
    ctx.fillRect(W - lip, 0, lip, H);
    ctx.restore();

    // 8. Silver-halide emulsion grain, developer mottle & paper artifacts
    drawEmulsionTexture(ctx, W, H, cat.grainSeed, ev, overExp);
    drawPaperArtifacts(ctx, cat, W, H, scale, ev, overExp);

  } finally {
    ctx.restore();
  }
}
