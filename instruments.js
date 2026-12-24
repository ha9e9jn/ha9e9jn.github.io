(function (globalScope) {
  'use strict';

  var LOGICAL_W = 400;
  var LOGICAL_H = 174;
  var RAD_TO_DEG = 180 / Math.PI;

  // In this ship 1 means nominal thrust and 3.5 means 350%.
  var MAX_THRUST = 3.5;

  var PALETTE = {
    panelTop: '#131b20',
    panelBot: '#090e12',
    wellBg: '#070d11',
    wellBorder: '#1f3238',
    metalHighlight: 'rgba(155, 212, 214, 0.16)',
    metalShadow: 'rgba(0, 0, 0, 0.60)',
    rivetFill: '#182228',
    rivetStroke: 'rgba(160, 210, 212, 0.22)',

    cyanBright: '#96f2ea',
    cyanMain: '#5ec7c2',
    cyanDim: '#2f6c70',
    cyanGlow: 'rgba(94, 215, 210, 0.28)',

    amberBright: '#ffd082',
    amberMain: '#e59a3c',
    amberDim: '#7f5019',

    retroMain: '#df7838',
    skyTop: '#07141a',
    skyHorizon: '#0f2b33',
    groundHorizon: '#1b1610',
    groundBot: '#0b0d10',

    textMuted: '#6da6a8'
  };

  var FONT_MONO = '"SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace';

  // Adapts cleanly whether host passes t in seconds or milliseconds
  var _clock = {
    lastT: null,
    phase: 0,
    seenPercentThrust: false
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function finiteOr(v, fallback) {
    return typeof v === 'number' && isFinite(v) ? v : fallback;
  }

  function normalizeHeading(deg) {
    var h = deg % 360;
    return h < 0 ? h + 360 : h;
  }

  function wrapAngleDeg(deg) {
    return ((deg + 180) % 360 + 360) % 360 - 180;
  }

  function pad3(n) {
    var s = String(Math.round(n) % 360);
    while (s.length < 3) s = '0' + s;
    return s;
  }

  function formatSignedDeg(deg) {
    var r = Math.round(deg);
    if (r === 0) return ' 0°';
    return (r > 0 ? '+' : '') + r + '°';
  }

  function stepClock(t, rate) {
    var now = finiteOr(t, 0);
    if (_clock.lastT !== null) {
      var rawDt = now - _clock.lastT;
      if (rawDt > 0) {
        var dtSec = rawDt > 1.5 ? rawDt * 0.001 : rawDt;
        dtSec = clamp(dtSec, 0, 0.12);
        var mult = rate === 0 ? 0 : rate === 2 ? 1.85 : 1.0;
        _clock.phase += dtSec * mult;
      }
    }
    _clock.lastT = now;
    return _clock.phase;
  }

  function normalizeThrust(rawThrust) {
    const ratio = clamp(finiteOr(rawThrust, 0), 0, MAX_THRUST);
    return {ratio, pct: Math.round(ratio * 100), isRetro:false, isOverdrive:ratio>1.005};
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawPanelBase(ctx, isPaused) {
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    var bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    bgGrad.addColorStop(0, PALETTE.panelTop);
    bgGrad.addColorStop(1, PALETTE.panelBot);
    roundedRectPath(ctx, 0.5, 0.5, LOGICAL_W - 1, LOGICAL_H - 1, 8);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(170, 215, 215, 0.025)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var y = 12; y < LOGICAL_H - 8; y += 8) {
      ctx.moveTo(8, y + 0.5);
      ctx.lineTo(LOGICAL_W - 8, y + 0.5);
    }
    ctx.stroke();

    roundedRectPath(ctx, 0.5, 0.5, LOGICAL_W - 1, LOGICAL_H - 1, 8);
    ctx.strokeStyle = isPaused ? 'rgba(229, 154, 60, 0.48)' : 'rgba(94, 199, 194, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, 1.5);
    ctx.lineTo(LOGICAL_W - 10, 1.5);
    ctx.strokeStyle = PALETTE.metalHighlight;
    ctx.lineWidth = 1;
    ctx.stroke();

    var rivets = [
      [7, 7],
      [LOGICAL_W - 7, 7],
      [7, LOGICAL_H - 7],
      [LOGICAL_W - 7, LOGICAL_H - 7]
    ];
    for (var i = 0; i < rivets.length; i++) {
      var rx = rivets[i][0];
      var ry = rivets[i][1];
      ctx.beginPath();
      ctx.arc(rx, ry, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.rivetFill;
      ctx.fill();
      ctx.strokeStyle = PALETTE.rivetStroke;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }

  function drawZoneWell(ctx, x, y, w, h, r) {
    roundedRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = PALETTE.wellBg;
    ctx.fill();
    ctx.strokeStyle = PALETTE.wellBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    roundedRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.max(1, r - 0.5));
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(x + w, y + 1);
    ctx.strokeStyle = PALETTE.metalShadow;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawModeAndRateBadges(ctx, auto, rate, phase) {
    var ax = 12, ay = 12, aw = 48, ah = 22;
    roundedRectPath(ctx, ax, ay, aw, ah, 4);
    ctx.fillStyle = auto ? 'rgba(72, 186, 184, 0.16)' : 'rgba(229, 154, 60, 0.22)';
    ctx.fill();
    ctx.strokeStyle = auto ? PALETTE.cyanMain : PALETTE.amberMain;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ax + 8, ay + ah * 0.5, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = auto ? PALETTE.cyanBright : PALETTE.amberBright;
    ctx.fill();

    ctx.font = '700 12px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = auto ? PALETTE.cyanBright : PALETTE.amberBright;
    ctx.fillText(auto ? 'AUTO' : 'MAN', ax + 14, ay + ah * 0.5 + 0.5);

    var rx = 64, ry = 12, rw = 48, rh = 22;
    var isHold = rate === 0;
    var isFast = rate === 2;

    roundedRectPath(ctx, rx, ry, rw, rh, 4);
    ctx.fillStyle = isHold
      ? 'rgba(229, 154, 60, 0.24)'
      : isFast
        ? 'rgba(229, 154, 60, 0.13)'
        : 'rgba(72, 186, 184, 0.11)';
    ctx.fill();
    ctx.strokeStyle = isHold
      ? PALETTE.amberMain
      : isFast
        ? '#c78c3d'
        : PALETTE.cyanDim;
    ctx.lineWidth = 1;
    ctx.stroke();

    if (isHold) {
      ctx.fillStyle = PALETTE.amberBright;
      ctx.fillRect(rx + 6, ry + 7, 2.2, 8);
      ctx.fillRect(rx + 10, ry + 7, 2.2, 8);
      ctx.font = '700 10px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('HOLD', rx + 16, ry + rh * 0.5 + 0.5);
    } else {
      var pulse = 0.55 + 0.45 * Math.sin(phase * (isFast ? 5.0 : 2.4));
      ctx.beginPath();
      ctx.arc(rx + 10, ry + rh * 0.5, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = isFast
        ? 'rgba(255, 208, 130,' + pulse.toFixed(2) + ')'
        : 'rgba(150, 242, 234,' + pulse.toFixed(2) + ')';
      ctx.fill();

      ctx.font = '700 11px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isFast ? PALETTE.amberBright : PALETTE.cyanBright;
      var rateLabel = isFast ? '加速' : '巡航';
      ctx.fillText(rateLabel, rx + 18, ry + rh * 0.5 + 0.5);
    }
  }

  function drawHeadingCompass(ctx, headingDeg, isPaused) {
    drawZoneWell(ctx, 12, 40, 100, 122, 6);

    var hdg = normalizeHeading(headingDeg);
    var cx = 62;
    var cy = 107;
    var R = 44;

    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText('HDG', 18, 49);

    var dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    var dirLabel = dirs[Math.round(hdg / 45) % 8];
    ctx.textAlign = 'right';
    ctx.fillStyle = dirLabel === 'N' ? PALETTE.amberBright : PALETTE.cyanMain;
    ctx.fillText(dirLabel, 106, 49);

    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = '#050a0d';
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyanDim;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    var rotRad = -hdg * (Math.PI / 180);
    ctx.save();
    ctx.translate(cx, cy);

    for (var deg = 0; deg < 360; deg += 15) {
      var a = deg * (Math.PI / 180) + rotRad - Math.PI * 0.5;
      var cosA = Math.cos(a);
      var sinA = Math.sin(a);
      var isCardinal = deg % 90 === 0;
      var isInter = deg % 45 === 0 && !isCardinal;

      if (isCardinal || isInter) {
        var len = isCardinal ? 7 : 4.5;
        ctx.beginPath();
        ctx.moveTo(cosA * (R - 2), sinA * (R - 2));
        ctx.lineTo(cosA * (R - 2 - len), sinA * (R - 2 - len));
        ctx.strokeStyle = deg === 0
          ? PALETTE.amberBright
          : isCardinal
            ? PALETTE.cyanMain
            : PALETTE.cyanDim;
        ctx.lineWidth = isCardinal ? 1.8 : 1.1;
        ctx.stroke();
      } else if (deg % 30 === 0) {
        ctx.beginPath();
        ctx.arc(cosA * (R - 4.5), sinA * (R - 4.5), 1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(94, 199, 194, 0.35)';
        ctx.fill();
      }
    }

    var cardinals = [
      { deg: 0, label: 'N', color: PALETTE.amberBright },
      { deg: 90, label: 'E', color: PALETTE.cyanMain },
      { deg: 180, label: 'S', color: PALETTE.textMuted },
      { deg: 270, label: 'W', color: PALETTE.cyanMain }
    ];
    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var labelR = R - 15.5;
    for (var c = 0; c < cardinals.length; c++) {
      var ca = cardinals[c].deg * (Math.PI / 180) + rotRad - Math.PI * 0.5;
      ctx.fillStyle = cardinals[c].color;
      ctx.fillText(cardinals[c].label, Math.cos(ca) * labelR, Math.sin(ca) * labelR + 0.5);
    }

    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(cx, cy - R + 5);
    ctx.lineTo(cx - 4.5, cy - R - 2.5);
    ctx.lineTo(cx + 4.5, cy - R - 2.5);
    ctx.closePath();
    ctx.fillStyle = PALETTE.amberBright;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy - 17);
    ctx.lineTo(cx - 4, cy - 12);
    ctx.lineTo(cx + 4, cy - 12);
    ctx.closePath();
    ctx.fillStyle = isPaused ? PALETTE.amberMain : PALETTE.cyanMain;
    ctx.fill();

    var bx = cx - 23;
    var by = cy - 9.5;
    var bw = 46;
    var bh = 20;
    roundedRectPath(ctx, bx, by, bw, bh, 4);
    ctx.fillStyle = '#060c10';
    ctx.fill();
    ctx.strokeStyle = isPaused ? PALETTE.amberDim : PALETTE.cyanDim;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '700 16px ' + FONT_MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.cyanBright;
    ctx.fillText(pad3(hdg) + '°', cx + 1, cy + 1);
  }

  function drawAttitudeIndicator(ctx, rollRad, pitchDeg, isPaused, auto) {
    drawZoneWell(ctx, 118, 12, 164, 150, 6);

    var rollDeg = wrapAngleDeg(rollRad * RAD_TO_DEG);
    var isLevel = Math.abs(pitchDeg) < 0.8 && Math.abs(rollDeg) < 0.8;

    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText('地球方向', 125, 21);

    ctx.textAlign = 'right';
    if (isPaused) {
      ctx.fillStyle = PALETTE.amberBright;
      ctx.fillText('HOLD', 275, 21);
    } else if (isLevel) {
      ctx.fillStyle = PALETTE.cyanBright;
      ctx.fillText('LEVEL', 275, 21);
    } else {
      ctx.fillStyle = auto ? PALETTE.cyanMain : PALETTE.amberMain;
      ctx.fillText(auto ? 'TRIM' : 'LIVE', 275, 21);
    }

    var gx = 124, gy = 29, gw = 152, gh = 106;
    var cx = gx + gw * 0.5;
    var cy = gy + gh * 0.5;
    var pitchScale = 1.6;
    var clampedPitch = clamp(pitchDeg, -60, 60);
    var pitchOffset = clampedPitch * pitchScale;

    ctx.save();
    roundedRectPath(ctx, gx, gy, gw, gh, 8);
    ctx.clip();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);

    var skyGrad = ctx.createLinearGradient(0, pitchOffset - 140, 0, pitchOffset);
    skyGrad.addColorStop(0, PALETTE.skyTop);
    skyGrad.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-180, pitchOffset - 220, 360, 220);

    var gndGrad = ctx.createLinearGradient(0, pitchOffset, 0, pitchOffset + 140);
    gndGrad.addColorStop(0, PALETTE.groundHorizon);
    gndGrad.addColorStop(1, PALETTE.groundBot);
    ctx.fillStyle = gndGrad;
    ctx.fillRect(-180, pitchOffset, 360, 220);

    var rungs = [
      { deg: 10, halfW: 15, label: false },
      { deg: 20, halfW: 26, label: true },
      { deg: 30, halfW: 18, label: false },
      { deg: 45, halfW: 28, label: true },
      { deg: -10, halfW: 15, label: false },
      { deg: -20, halfW: 26, label: true },
      { deg: -30, halfW: 18, label: false },
      { deg: -45, halfW: 28, label: true }
    ];

    ctx.font = '700 8.5px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (var i = 0; i < rungs.length; i++) {
      var rung = rungs[i];
      var ry = pitchOffset - rung.deg * pitchScale;
      if (ry < -88 || ry > 88) continue;

      var isUp = rung.deg > 0;
      var hw = rung.halfW;
      var hook = isUp ? 3.5 : -3.5;

      ctx.strokeStyle = isUp ? 'rgba(116, 224, 218, 0.72)' : 'rgba(229, 154, 60, 0.72)';
      ctx.lineWidth = 1.3;
      if (ctx.setLineDash) ctx.setLineDash(isUp ? [] : [4, 3]);

      ctx.beginPath();
      ctx.moveTo(-hw, ry + hook);
      ctx.lineTo(-hw, ry);
      ctx.lineTo(-7, ry);
      ctx.moveTo(7, ry);
      ctx.lineTo(hw, ry);
      ctx.lineTo(hw, ry + hook);
      ctx.stroke();

      if (ctx.setLineDash) ctx.setLineDash([]);
      if (rung.label) {
        ctx.fillStyle = isUp ? PALETTE.cyanMain : PALETTE.amberMain;
        ctx.fillText(String(Math.abs(rung.deg)), hw + 4, ry + 0.5);
      }
    }

    ctx.beginPath();
    ctx.moveTo(-160, pitchOffset);
    ctx.lineTo(160, pitchOffset);
    ctx.strokeStyle = PALETTE.cyanGlow;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-160, pitchOffset);
    ctx.lineTo(160, pitchOffset);
    ctx.strokeStyle = PALETTE.cyanBright;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();

    var arcR = 46;
    ctx.save();
    ctx.translate(cx, cy);

    ctx.beginPath();
    ctx.arc(0, 0, arcR, -Math.PI * 0.5 - Math.PI / 3, -Math.PI * 0.5 + Math.PI / 3);
    ctx.strokeStyle = 'rgba(94, 199, 194, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    var bankTicks = [-60, -30, -15, 0, 15, 30, 60];
    for (var b = 0; b < bankTicks.length; b++) {
      var bt = bankTicks[b];
      var ba = (bt - 90) * (Math.PI / 180);
      var major = bt === 0 || Math.abs(bt) === 30 || Math.abs(bt) === 60;
      var tLen = major ? 5.5 : 3.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ba) * arcR, Math.sin(ba) * arcR);
      ctx.lineTo(Math.cos(ba) * (arcR - tLen), Math.sin(ba) * (arcR - tLen));
      ctx.strokeStyle = bt === 0 ? PALETTE.cyanBright : 'rgba(130, 218, 214, 0.65)';
      ctx.lineWidth = bt === 0 ? 1.8 : 1.1;
      ctx.stroke();
    }

    var ptrAngle = (clamp(rollDeg, -60, 60) - 90) * (Math.PI / 180);
    ctx.save();
    ctx.rotate(ptrAngle + Math.PI * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, -arcR + 1);
    ctx.lineTo(-4, -arcR + 7.5);
    ctx.lineTo(4, -arcR + 7.5);
    ctx.closePath();
    ctx.fillStyle = Math.abs(rollDeg) < 0.8 ? PALETTE.cyanBright : PALETTE.amberBright;
    ctx.fill();
    ctx.restore();

    ctx.restore();

    if (Math.abs(pitchDeg) > 35) {
      var arrowY = pitchDeg > 0 ? gy + gh - 12 : gy + 16;
      var dir = pitchDeg > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx, arrowY + dir * 5);
      ctx.lineTo(cx - 7, arrowY - dir * 2);
      ctx.lineTo(cx + 7, arrowY - dir * 2);
      ctx.closePath();
      ctx.fillStyle = PALETTE.amberBright;
      ctx.fill();
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(5, 10, 14, 0.85)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.lineTo(cx - 12, cy + 5.5);
    ctx.moveTo(cx + 32, cy);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx + 12, cy + 5.5);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.amberBright;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.lineTo(cx - 12, cy + 5.5);
    ctx.moveTo(cx + 32, cy);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx + 12, cy + 5.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#050a0d';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = isLevel ? PALETTE.cyanBright : PALETTE.amberBright;
    ctx.fill();

    if (isLevel) {
      ctx.strokeStyle = 'rgba(150, 242, 234, 0.80)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 7);
      ctx.lineTo(cx - 8, cy - 7);
      ctx.lineTo(cx - 8, cy + 7);
      ctx.lineTo(cx - 6, cy + 7);
      ctx.moveTo(cx + 6, cy - 7);
      ctx.lineTo(cx + 8, cy - 7);
      ctx.lineTo(cx + 8, cy + 7);
      ctx.lineTo(cx + 6, cy + 7);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (var sy = gy + 2; sy < gy + gh; sy += 4) {
      ctx.fillRect(gx, sy, gw, 1);
    }

    var sheen = ctx.createLinearGradient(gx, gy, gx + gw * 0.65, gy + gh * 0.55);
    sheen.addColorStop(0, 'rgba(170, 235, 235, 0.055)');
    sheen.addColorStop(0.5, 'rgba(170, 235, 235, 0.0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(gx, gy, gw, gh);

    ctx.restore();

    roundedRectPath(ctx, gx, gy, gw, gh, 8);
    ctx.strokeStyle = isLevel ? 'rgba(94, 215, 210, 0.55)' : PALETTE.cyanDim;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    var pitchActive = Math.abs(pitchDeg) >= 0.8;
    var rollActive = Math.abs(rollDeg) >= 0.8;

    drawMiniReadout(ctx, 124, 139, 73, 19, 'P', formatSignedDeg(pitchDeg), pitchActive);
    drawMiniReadout(ctx, 203, 139, 73, 19, 'R', formatSignedDeg(rollDeg), rollActive);
  }

  function drawMiniReadout(ctx, x, y, w, h, tag, valueText, highlightAmber) {
    roundedRectPath(ctx, x, y, w, h, 3.5);
    ctx.fillStyle = '#050a0d';
    ctx.fill();
    ctx.strokeStyle = highlightAmber ? 'rgba(229, 154, 60, 0.45)' : 'rgba(47, 108, 112, 0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText(tag, x + 6, y + h * 0.5 + 0.5);

    ctx.font = '700 14px ' + FONT_MONO;
    ctx.textAlign = 'right';
    ctx.fillStyle = highlightAmber ? PALETTE.amberBright : PALETTE.cyanBright;
    ctx.fillText(valueText, x + w - 6, y + h * 0.5 + 0.5);
  }

  function drawThrustGauge(ctx, rawThrust, rate, phase) {
    drawZoneWell(ctx, 288, 12, 100, 150, 6);

    var thr = normalizeThrust(rawThrust);
    var absRatio = thr.ratio / MAX_THRUST;
    var isHigh = !thr.isRetro && thr.ratio >= 0.72;
    var isZero = Math.abs(thr.ratio) < 0.005;
    var isPaused = rate === 0;

    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var thrTag = thr.isRetro ? 'REV' : thr.isOverdrive ? 'OVR' : 'THR';
    ctx.fillStyle = (thr.isRetro || thr.isOverdrive) ? PALETTE.amberBright : PALETTE.textMuted;
    ctx.fillText(thrTag, 295, 25);

    ctx.font = '700 19px ' + FONT_MONO;
    ctx.textAlign = 'right';
    ctx.fillStyle = thr.isRetro
      ? PALETTE.retroMain
      : isHigh || thr.isOverdrive
        ? PALETTE.amberBright
        : isZero
          ? PALETTE.textMuted
          : PALETTE.cyanBright;
    ctx.fillText(thr.pct + '%', 382, 26);

    ctx.beginPath();
    ctx.moveTo(295, 38.5);
    ctx.lineTo(381, 38.5);
    ctx.strokeStyle = 'rgba(47, 108, 112, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    var bx = 298;
    var by = 45;
    var bw = 46;
    var bh = 108;
    var segCount = 10;
    var segGap = 2.8;
    var segH = (bh - segGap * (segCount - 1)) / segCount;

    var shimmer = !isPaused && !isZero ? 0.92 + 0.08 * Math.sin(phase * 4.2) : 1.0;

    for (var s = 0; s < segCount; s++) {
      var sy = by + (segCount - 1 - s) * (segH + segGap);
      var segLow = s / segCount;
      var segHigh = (s + 1) / segCount;
      var fillFrac = clamp((absRatio - segLow) / (segHigh - segLow), 0, 1);

      roundedRectPath(ctx, bx, sy, bw, segH, 2);
      ctx.fillStyle = 'rgba(65, 118, 122, 0.13)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 28, 32, 0.85)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      if (fillFrac > 0.01) {
        var fillColor;
        if (thr.isRetro) {
          fillColor = PALETTE.retroMain;
        } else if (s >= 7) {
          fillColor = s === 9 ? PALETTE.amberBright : PALETTE.amberMain;
        } else if (s >= 5) {
          fillColor = PALETTE.cyanBright;
        } else {
          fillColor = PALETTE.cyanMain;
        }

        var drawH = segH * fillFrac;
        var drawY = sy + (segH - drawH);

        ctx.save();
        ctx.globalAlpha = (isPaused ? 0.65 : 0.95) * shimmer;
        roundedRectPath(ctx, bx + 0.5, drawY, bw - 1, drawH, 1.5);
        ctx.fillStyle = fillColor;
        ctx.fill();

        if (fillFrac > 0.45) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
          ctx.fillRect(bx + 2, drawY + 1, bw - 4, 1.5);
        }
        ctx.restore();
      }
    }

    var trackX = 351;
    ctx.beginPath();
    ctx.moveTo(trackX, by);
    ctx.lineTo(trackX, by + bh);
    ctx.strokeStyle = 'rgba(47, 108, 112, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    var ticks = [
      { ratio: 1.0, text: '350' },
      { ratio: 1/MAX_THRUST, text: '100' },
      { ratio: 0.0, text: '0' }
    ];
    ctx.font = '700 9.5px ' + FONT_MONO;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (var k = 0; k < ticks.length; k++) {
      var ty = by + bh * (1 - ticks[k].ratio);
      ctx.beginPath();
      ctx.moveTo(trackX, ty);
      ctx.lineTo(trackX + 4, ty);
      ctx.strokeStyle = PALETTE.cyanDim;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(ticks[k].text, 382, ty + 0.5);
    }

    var ptrY = by + bh * (1 - absRatio);
    ctx.beginPath();
    ctx.moveTo(trackX - 1, ptrY);
    ctx.lineTo(trackX + 6, ptrY - 4);
    ctx.lineTo(trackX + 6, ptrY + 4);
    ctx.closePath();
    ctx.fillStyle = thr.isRetro || isHigh || thr.isOverdrive
      ? PALETTE.amberBright
      : isZero
        ? PALETTE.cyanDim
        : PALETTE.cyanBright;
    ctx.fill();
  }

  /**
   * Required V0.4 entry point.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} t - host animation clock
   * @param {object} state - { roll, pitch, heading, thrust, rate, auto }
   */
  function drawInstruments(ctx, t, state) {
    if (!ctx) return;

    var s = state || {};
    var rollRad = finiteOr(s.roll, 0);
    var pitchDeg = finiteOr(s.pitch, 0);
    var headingDeg = finiteOr(s.heading, 0);
    var thrust = finiteOr(s.thrust, 0);
    var rate = (s.rate === 0 || s.rate === 1 || s.rate === 2) ? s.rate : 1;
    var auto = Boolean(s.auto);
    var isPaused = rate === 0;

    var phase = stepClock(t, rate);

    ctx.save();
    try {
      drawPanelBase(ctx, isPaused);
      drawModeAndRateBadges(ctx, auto, rate, phase);
      drawHeadingCompass(ctx, headingDeg, isPaused);
      drawAttitudeIndicator(ctx, rollRad, pitchDeg, isPaused, auto);
      drawThrustGauge(ctx, thrust, rate, phase);
    } finally {
      ctx.restore();
    }
  }

  if (globalScope) {
    globalScope.drawInstruments = drawInstruments;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { drawInstruments: drawInstruments };
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
