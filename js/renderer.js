/**
 * Compass Abacus — Nautical Adventure 2D Canvas Renderer
 * Features an ocean navigation chart with rhumb lines, coastal contours,
 * latitude/longitude border scale, brass binnacle compass with magnetic needle,
 * and a lacquered navy-and-gold mariner's soroban abacus.
 */
(function (root) {
  "use strict";

  const CompassAbacus = (root.CompassAbacus = root.CompassAbacus || {});
  const { STAGE_WIDTH, STAGE_HEIGHT, MAX_DPR, COLORS } = CompassAbacus.Config;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.viewportWidth = 1280;
      this.viewportHeight = 720;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;
      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.viewportWidth = Math.max(1, rect.width || root.innerWidth);
      this.viewportHeight = Math.max(1, rect.height || root.innerHeight);
      this.dpr = Math.min(root.devicePixelRatio || 1, MAX_DPR);

      this.canvas.width = Math.round(this.viewportWidth * this.dpr);
      this.canvas.height = Math.round(this.viewportHeight * this.dpr);

      const scaleX = this.viewportWidth / STAGE_WIDTH;
      const scaleY = this.viewportHeight / STAGE_HEIGHT;
      this.scale = Math.min(scaleX, scaleY);
      this.offsetX = (this.viewportWidth - STAGE_WIDTH * this.scale) * 0.5;
      this.offsetY = (this.viewportHeight - STAGE_HEIGHT * this.scale) * 0.5;
    }

    clientToStage(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const vx = clientX - rect.left;
      const vy = clientY - rect.top;
      return {
        x: (vx - this.offsetX) / this.scale,
        y: (vy - this.offsetY) / this.scale
      };
    }

    render(state) {
      const ctx = this.ctx;
      const showGrid = !state.settings || state.settings.showChartGrid !== false;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // 1. Full-viewport deep navy & ocean teal bathymetric backdrop
      this._drawOceanBackdrop(ctx, state.elapsed, showGrid);

      // 2. Transform into logical 1920x1080 desktop navigation chart stage
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      if (showGrid) {
        this._drawRhumbLines(ctx);
      }
      this._drawOceanMapFeatures(ctx, state.elapsed);
      if (state.currentLevel && state.currentLevel.useDeclinationStorm) {
        this._drawStormEffects(ctx, state.elapsed);
      }
      this._drawAuxiliaryMapRose(ctx, 182, 224, 72, state.elapsed * 0.02);
      this._drawAuxiliaryMapRose(ctx, 1738, 868, 62, -state.elapsed * 0.015);
      this._drawChartBorderAndCoords(ctx);
      this._drawVoyageRoute(ctx, state.compass, state.abacus, state.elapsed);
      this._drawChartCartouche(ctx);

      // 3. Primary interactive instruments
      this._drawCompass(ctx, state.compass, state.elapsed, state.activeChallenge, state.currentLevel);
      this._drawPressureGauge(ctx, state);
      this._drawAbacus(ctx, state.abacus, state.activeChallenge || state.currentLevel);
      this._drawStageCaptions(ctx, state.compass, state.abacus, state.activeChallenge, state.currentLevel);

      ctx.restore();
    }

    _drawOceanBackdrop(ctx, elapsed, showGrid) {
      const w = this.viewportWidth;
      const h = this.viewportHeight;

      const bgGrad = ctx.createRadialGradient(w * 0.48, h * 0.44, 60, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bgGrad.addColorStop(0, "#19526a");
      bgGrad.addColorStop(0.38, "#103552");
      bgGrad.addColorStop(0.74, COLORS.bgMid);
      bgGrad.addColorStop(1, COLORS.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Soft undulating ocean wave contour bands
      ctx.save();
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const baseY = (h / 6) * i + h * 0.08;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 28) {
          const wave = Math.sin(x * 0.0045 + elapsed * 0.35 + i * 1.1) * 14
            + Math.cos(x * 0.009 - elapsed * 0.22 + i * 0.7) * 6;
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.strokeStyle = i % 2 === 0
          ? "rgba(46, 169, 179, 0.065)"
          : "rgba(247, 238, 216, 0.035)";
        ctx.stroke();
      }
      ctx.restore();

      if (!showGrid) return;

      // Subtle latitude / longitude graticule across full viewport
      ctx.save();
      const minor = 64;
      const major = 192;
      ctx.lineWidth = 1;
      ctx.strokeStyle = COLORS.gridMinor;
      ctx.beginPath();
      for (let x = 0; x <= w; x += minor) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += minor) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      ctx.strokeStyle = COLORS.gridMajor;
      ctx.beginPath();
      for (let x = 0; x <= w; x += major) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += major) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawRhumbLines(ctx) {
      // Historic portolan chart rhumb lines radiating from compass & map hubs
      const hubs = [
        [300, 558],
        [182, 224],
        [1738, 868]
      ];
      ctx.save();
      ctx.beginPath();
      ctx.rect(52, 52, STAGE_WIDTH - 104, STAGE_HEIGHT - 104);
      ctx.clip();

      hubs.forEach(([hx, hy], idx) => {
        const count = idx === 0 ? 16 : 8;
        const len = 2100;
        ctx.strokeStyle = idx === 0 ? "rgba(218, 178, 92, 0.11)" : "rgba(46, 169, 179, 0.1)";
        ctx.lineWidth = idx === 0 ? 1.1 : 0.9;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const angle = (i * Math.PI * 2) / count;
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx + Math.cos(angle) * len, hy + Math.sin(angle) * len);
        }
        ctx.stroke();
      });
      ctx.restore();
    }

    _drawOceanMapFeatures(ctx, elapsed) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(52, 52, STAGE_WIDTH - 104, STAGE_HEIGHT - 104);
      ctx.clip();

      // Top-left archipelago cluster with shallow-water bathymetry rings
      this._drawIslandCluster(ctx, [
        { x: 140, y: 120, rx: 145, ry: 72, rot: -0.25 },
        { x: 295, y: 155, rx: 56, ry: 32, rot: 0.35 }
      ]);

      // Top-right headland silhouette
      this._drawIslandCluster(ctx, [
        { x: 1810, y: 175, rx: 170, ry: 95, rot: 0.32 },
        { x: 1640, y: 140, rx: 48, ry: 26, rot: -0.4 }
      ]);

      // Bottom-left shoals & islets
      this._drawIslandCluster(ctx, [
        { x: 165, y: 945, rx: 130, ry: 78, rot: 0.22 },
        { x: 350, y: 985, rx: 64, ry: 30, rot: -0.18 }
      ]);

      // Bottom-right archipelago
      this._drawIslandCluster(ctx, [
        { x: 1755, y: 965, rx: 155, ry: 76, rot: -0.2 }
      ]);

      // Subtle soundings / depth markers scattered on the chart
      const soundings = [
        [255, 420, "42"], [345, 790, "28"], [885, 235, "64"],
        [960, 315, "51"], [1045, 855, "37"], [1565, 230, "73"],
        [1685, 470, "59"], [1690, 690, "34"], [830, 815, "46"],
        [440, 215, "31"], [1260, 210, "55"], [1440, 895, "29"]
      ];
      ctx.font = 'italic 16px Georgia, serif';
      ctx.fillStyle = "rgba(247, 238, 216, 0.26)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      soundings.forEach(([sx, sy, depth]) => {
        ctx.fillText(depth, sx, sy);
      });

      // Tiny animated ocean shimmer ripples
      const rippleAlpha = 0.08 + 0.05 * Math.sin(elapsed * 1.1);
      ctx.strokeStyle = `rgba(247, 238, 216, ${rippleAlpha})`;
      ctx.lineWidth = 1.4;
      const ripples = [
        [950, 260], [190, 640], [1740, 360], [920, 840]
      ];
      ripples.forEach(([rx, ry], idx) => {
        const shift = Math.sin(elapsed * 0.8 + idx) * 8;
        ctx.beginPath();
        ctx.moveTo(rx - 22 + shift, ry);
        ctx.quadraticCurveTo(rx - 10 + shift, ry - 6, rx + shift, ry);
        ctx.quadraticCurveTo(rx + 10 + shift, ry + 6, rx + 22 + shift, ry);
        ctx.stroke();
      });

      ctx.restore();
    }

    _drawIslandCluster(ctx, shapes) {
      shapes.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);

        // Outer shallow bathymetry contour
        ctx.beginPath();
        this._organicBlob(ctx, s.rx * 1.38, s.ry * 1.42, 0.14);
        ctx.fillStyle = COLORS.chartShallow;
        ctx.fill();
        ctx.strokeStyle = "rgba(46, 169, 179, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Mid bathymetry contour
        ctx.beginPath();
        this._organicBlob(ctx, s.rx * 1.18, s.ry * 1.2, 0.12);
        ctx.strokeStyle = "rgba(246, 223, 155, 0.16)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Landmass cream-gold fill
        ctx.beginPath();
        this._organicBlob(ctx, s.rx, s.ry, 0.16);
        ctx.fillStyle = COLORS.chartLand;
        ctx.fill();
        ctx.strokeStyle = COLORS.chartLandEdge;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Inner highland contour
        ctx.beginPath();
        this._organicBlob(ctx, s.rx * 0.56, s.ry * 0.52, 0.14);
        ctx.strokeStyle = "rgba(246, 223, 155, 0.22)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
      });
    }

    _organicBlob(ctx, rx, ry, wobble) {
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const factor = 1 + Math.sin(a * 3) * wobble + Math.cos(a * 5 + 0.7) * (wobble * 0.45);
        const px = Math.cos(a) * rx * factor;
        const py = Math.sin(a) * ry * factor;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    _drawAuxiliaryMapRose(ctx, cx, cy, r, rotation) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.globalAlpha = 0.48;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.brassMid;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(46, 169, 179, 0.65)";
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const isMajor = i % 2 === 0;
        const len = isMajor ? r * 0.94 : r * 0.6;
        const w = isMajor ? 8 : 5;
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(w, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = isMajor ? COLORS.brassLight : COLORS.oceanTealBright;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-w, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = isMajor ? COLORS.navyMid : COLORS.brassDark;
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawChartBorderAndCoords(ctx) {
      const m = 44;
      const bw = STAGE_WIDTH - m * 2;
      const bh = STAGE_HEIGHT - m * 2;
      const thick = 10;

      ctx.save();

      // Alternating navy/cream-gold degree bar along chart border
      const segW = 90;
      const segH = 90;
      for (let x = m; x < m + bw; x += segW) {
        const w = Math.min(segW, m + bw - x);
        const even = Math.floor((x - m) / segW) % 2 === 0;
        ctx.fillStyle = even ? "rgba(246, 223, 155, 0.24)" : "rgba(9, 27, 46, 0.72)";
        ctx.fillRect(x, m - thick, w, thick);
        ctx.fillRect(x, m + bh, w, thick);
      }
      for (let y = m; y < m + bh; y += segH) {
        const h = Math.min(segH, m + bh - y);
        const even = Math.floor((y - m) / segH) % 2 === 0;
        ctx.fillStyle = even ? "rgba(246, 223, 155, 0.24)" : "rgba(9, 27, 46, 0.72)";
        ctx.fillRect(m - thick, y, thick, h);
        ctx.fillRect(m + bw, y, thick, h);
      }

      // Outer and inner gold frame lines
      ctx.strokeStyle = "rgba(246, 223, 155, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(m - thick, m - thick, bw + thick * 2, bh + thick * 2);

      ctx.strokeStyle = "rgba(212, 168, 75, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(m, m, bw, bh);

      // Corner brass medallions
      const corners = [
        [m - thick / 2, m - thick / 2],
        [m + bw + thick / 2, m - thick / 2],
        [m - thick / 2, m + bh + thick / 2],
        [m + bw + thick / 2, m + bh + thick / 2]
      ];
      corners.forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.brassMid;
        ctx.fill();
        ctx.strokeStyle = COLORS.brassLight;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Latitude / Longitude margin labels
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = "rgba(247, 238, 216, 0.45)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lons = ["40°W", "30°W", "20°W", "10°W", "0°", "10°E"];
      lons.forEach((lbl, i) => {
        const lx = m + 160 + i * 300;
        if (lx < STAGE_WIDTH - 100) {
          ctx.fillText(lbl, lx, m + bh + 22);
        }
      });

      const lats = ["30°N", "20°N", "10°N", "0°"];
      ctx.textAlign = "left";
      lats.forEach((lbl, i) => {
        const ly = m + 160 + i * 240;
        if (ly < STAGE_HEIGHT - 120) {
          ctx.fillText(lbl, m + 14, ly);
        }
      });

      ctx.restore();
    }

    _drawVoyageRoute(ctx, compass, abacus, elapsed) {
      const startX = compass.x + compass.radius + 36;
      const endX = abacus.left - 24;
      const midX = (startX + endX) * 0.5;
      const baseY = compass.y;

      if (endX <= startX + 12) return;

      ctx.save();

      // Curved dashed sea lane connecting Compass and Abacus
      ctx.strokeStyle = "rgba(246, 223, 155, 0.42)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 9]);
      ctx.lineDashOffset = -elapsed * 22;
      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      ctx.quadraticCurveTo(midX, baseY - 38, endX, baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Waypoint markers
      const pts = [
        [startX, baseY],
        [midX, baseY - 19],
        [endX, baseY]
      ];
      pts.forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.navyDeep;
        ctx.fill();
        ctx.strokeStyle = COLORS.brassLight;
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Tiny traveling compass diamond along the voyage route
      const t = (elapsed * 0.22) % 1;
      const inv = 1 - t;
      const sx = inv * inv * startX + 2 * inv * t * midX + t * t * endX;
      const sy = inv * inv * baseY + 2 * inv * t * (baseY - 38) + t * t * baseY;
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = COLORS.oceanTealBright;
      ctx.fillRect(-4, -4, 8, 8);
      ctx.strokeStyle = COLORS.brassLight;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-4, -4, 8, 8);

      ctx.restore();
    }

    _drawChartCartouche(ctx) {
      // Bottom-left nautical legend plaque
      const x = 76;
      const y = STAGE_HEIGHT - 134;
      ctx.save();
      ctx.fillStyle = "rgba(8, 25, 42, 0.72)";
      ctx.strokeStyle = "rgba(212, 168, 75, 0.45)";
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, x, y, 240, 62, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 13px Georgia, serif';
      ctx.fillStyle = COLORS.brassLight;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("CHART NO. IV · ARCHIPELAGO", x + 16, y + 12);

      // Scale bar
      const bx = x + 16;
      const by = y + 36;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? COLORS.parchment : COLORS.oceanTeal;
        ctx.fillRect(bx + i * 32, by, 32, 7);
      }
      ctx.strokeStyle = COLORS.brassMid;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, 128, 7);

      ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = "rgba(247, 238, 216, 0.65)";
      ctx.fillText("120 NM", bx + 138, by - 2);
      ctx.restore();
    }

    _drawStormEffects(ctx, elapsed) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(52, 52, STAGE_WIDTH - 104, STAGE_HEIGHT - 104);
      ctx.clip();

      // Subtle dark squall overlay
      ctx.fillStyle = "rgba(4, 14, 26, 0.24)";
      ctx.fillRect(52, 52, STAGE_WIDTH - 104, STAGE_HEIGHT - 104);

      // Animated storm cloud bands drifting diagonally across the ocean chart
      for (let i = 0; i < 4; i++) {
        const cx = ((elapsed * (44 + i * 12) + i * 520) % (STAGE_WIDTH + 600)) - 300;
        const cy = 190 + i * 210 + Math.sin(elapsed * 0.5 + i) * 18;
        const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 290);
        grad.addColorStop(0, "rgba(18, 42, 66, 0.5)");
        grad.addColorStop(0.55, "rgba(10, 26, 44, 0.28)");
        grad.addColorStop(1, "rgba(10, 26, 44, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 320, 125, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Slanted animated rain streaks
      ctx.strokeStyle = "rgba(176, 224, 232, 0.19)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 46; i++) {
        const rx = ((i * 97 + elapsed * 380) % STAGE_WIDTH);
        const ry = ((i * 63 + elapsed * 640) % STAGE_HEIGHT);
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 18, ry + 34);
      }
      ctx.stroke();

      // Occasional gentle distant lightning flash
      const cycle = elapsed % 5.5;
      if (cycle > 5.2 && cycle < 5.36) {
        const alpha = 0.14 * Math.sin(((cycle - 5.2) / 0.16) * Math.PI);
        ctx.fillStyle = `rgba(220, 245, 255, ${alpha})`;
        ctx.fillRect(52, 52, STAGE_WIDTH - 104, STAGE_HEIGHT - 104);
      }

      ctx.restore();
    }

    _drawCompass(ctx, compass, elapsed, activeChallenge, currentLevel) {
      const { x, y, radius, currentAngle, isHovered, isDragging } = compass;
      ctx.save();
      ctx.translate(x, y);

      // Deep maritime shadow
      ctx.beginPath();
      ctx.arc(0, 18, radius + 38, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(2, 10, 18, 0.56)";
      ctx.fill();

      // Outer ornate brass binnacle ring
      const bezelGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      bezelGrad.addColorStop(0, COLORS.brassLight);
      bezelGrad.addColorStop(0.32, COLORS.brassMid);
      bezelGrad.addColorStop(0.68, "#b0822a");
      bezelGrad.addColorStop(1, COLORS.brassDark);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 32, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();

      // Decorative bezel rivets
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const rx = Math.cos(a) * (radius + 22);
        const ry = Math.sin(a) * (radius + 22);
        ctx.beginPath();
        ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.navyDeep;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rx - 0.8, ry - 0.8, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.brassLight;
        ctx.fill();
      }

      // Ocean teal inner bezel collar
      ctx.beginPath();
      ctx.arc(0, 0, radius + 13, 0, Math.PI * 2);
      ctx.fillStyle = "#12384c";
      ctx.fill();
      ctx.strokeStyle = COLORS.oceanTealBright;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Aged cream parchment dial face
      const faceGrad = ctx.createRadialGradient(-24, -42, 16, 0, 0, radius);
      faceGrad.addColorStop(0, "#fdf6e7");
      faceGrad.addColorStop(0.62, COLORS.parchment);
      faceGrad.addColorStop(1, COLORS.parchmentDark);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = faceGrad;
      ctx.fill();

      // Rotating compass card (degree ring + 16-point nautical rose)
      ctx.save();
      ctx.rotate((currentAngle * Math.PI) / 180);

      // Subtle teal inner compass ring
      ctx.beginPath();
      ctx.arc(0, 0, radius - 32, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(29, 122, 132, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Fine degree ticks
      for (let d = 0; d < 360; d += 5) {
        const rad = ((d - 90) * Math.PI) / 180;
        const isMajor = d % 30 === 0;
        const isMid = d % 15 === 0;
        const inner = radius - (isMajor ? 28 : isMid ? 18 : 11);
        const outer = radius - 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
        ctx.lineTo(Math.cos(rad) * outer, Math.sin(rad) * outer);
        ctx.strokeStyle = d === 0 ? COLORS.vermilion : isMajor ? COLORS.ink : "rgba(22, 36, 54, 0.42)";
        ctx.lineWidth = isMajor ? 2.8 : 1.3;
        ctx.stroke();
      }

      // 16-point rose: secondary rays first
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4 + Math.PI / 8);
        const len = radius * 0.36;
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = "rgba(29, 122, 132, 0.52)";
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-8, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = "rgba(19, 50, 82, 0.45)";
        ctx.fill();
        ctx.restore();
      }

      // Primary 8-point nautical star
      for (let i = 0; i < 8; i++) {
        const isCardinal = i % 2 === 0;
        const len = isCardinal ? radius * 0.72 : radius * 0.48;
        const halfW = isCardinal ? 24 : 15;
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);

        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(halfW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? COLORS.vermilion : isCardinal ? COLORS.navyMid : COLORS.brassMid;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-halfW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? COLORS.vermilionDark : isCardinal ? COLORS.navyDeep : COLORS.oceanTeal;
        ctx.fill();

        ctx.restore();
      }

      // Intercardinal & cardinal labels
      const inter = [["NE", 45], ["SE", 135], ["SW", 225], ["NW", 315]];
      ctx.font = "bold 16px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = COLORS.oceanTeal;
      inter.forEach(([text, deg]) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const r = radius - 60;
        ctx.fillText(text, Math.cos(rad) * r, Math.sin(rad) * r);
      });

      const cardinals = [
        ["N", 0, COLORS.vermilion],
        ["E", 90, COLORS.navyDeep],
        ["S", 180, COLORS.navyDeep],
        ["W", 270, COLORS.navyDeep]
      ];
      ctx.font = "bold 34px Georgia, serif";
      cardinals.forEach(([text, deg, color]) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const r = radius - 58;
        ctx.fillStyle = color;
        ctx.fillText(text, Math.cos(rad) * r, Math.sin(rad) * r);
      });

      ctx.restore();

      // Floating magnetic compass needle (shifts by storm declination on Level 8)
      const isStorm = Boolean(currentLevel && currentLevel.useDeclinationStorm);
      const declDeg = activeChallenge && typeof activeChallenge.declinationDeg === "number"
        ? activeChallenge.declinationDeg
        : 0;
      const wobbleAmp = isStorm ? 4.2 : 1.4;
      const wobble = declDeg + Math.sin(elapsed * (isStorm ? 4.4 : 2.1)) * wobbleAmp + Math.cos(elapsed * 3.7) * (isStorm ? 2.1 : 0.6);
      ctx.save();
      ctx.rotate((wobble * Math.PI) / 180);

      // Needle drop shadow
      ctx.save();
      ctx.translate(3, 5);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.68);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, radius * 0.56);
      ctx.lineTo(-13, 0);
      ctx.closePath();
      ctx.fillStyle = "rgba(9, 27, 46, 0.25)";
      ctx.fill();
      ctx.restore();

      // North crimson needle half
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.68);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = COLORS.vermilion;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.68);
      ctx.lineTo(-12, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = "#e06453";
      ctx.fill();

      // South navy/steel needle half
      ctx.beginPath();
      ctx.moveTo(0, radius * 0.56);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = COLORS.navyDeep;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, radius * 0.56);
      ctx.lineTo(-12, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = "#2c5a7a";
      ctx.fill();

      ctx.restore();

      // Fixed top lubber marker (indicates current bearing)
      ctx.beginPath();
      ctx.moveTo(0, -radius - 4);
      ctx.lineTo(-13, -radius - 28);
      ctx.lineTo(13, -radius - 28);
      ctx.closePath();
      ctx.fillStyle = COLORS.vermilion;
      ctx.fill();
      ctx.strokeStyle = COLORS.brassLight;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center ornate gold pivot cap
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.navyDeep;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-2, -2, 3, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.brassLight;
      ctx.fill();

      // Subtle glass dome sheen reflection
      const sheenGrad = ctx.createLinearGradient(-radius * 0.7, -radius * 0.85, radius * 0.4, radius * 0.2);
      sheenGrad.addColorStop(0, "rgba(255, 252, 240, 0.26)");
      sheenGrad.addColorStop(0.45, "rgba(255, 252, 240, 0.04)");
      sheenGrad.addColorStop(1, "rgba(255, 252, 240, 0)");
      ctx.beginPath();
      ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
      ctx.fillStyle = sheenGrad;
      ctx.fill();

      // Interactive hover / drag ring
      if (isHovered || isDragging) {
        ctx.beginPath();
        ctx.arc(0, 0, radius + 40, 0, Math.PI * 2);
        ctx.strokeStyle = isDragging ? COLORS.brassLight : "rgba(246, 223, 155, 0.62)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawPressureGauge(ctx, state) {
      const pressure = Math.max(0, Math.min(100, Number(state.pressure) || 0));
      const shake = Number(state.pressureShake) || 0;
      const flash = Number(state.pressureFlash) || 0;
      const isHighlighted = Boolean(state.currentLevel && state.currentLevel.usePressureGauge);

      // Center cleanly between the binnacle compass (right edge ~528) and abacus (left edge ~595)
      // Placed lower-center beneath the voyage arc so it never overlaps either instrument
      const cx = 562;
      const cy = 248;
      const radius = isHighlighted ? 78 : 58;

      const shakeX = shake > 0 ? Math.sin(state.elapsed * 58) * 7 * shake : 0;
      const shakeY = shake > 0 ? Math.cos(state.elapsed * 64) * 5 * shake : 0;

      ctx.save();
      ctx.translate(cx + shakeX, cy + shakeY);

      // Outer crimson glow on mistake or high pressure
      if (flash > 0.05 || pressure >= 75) {
        const glowAlpha = Math.max(flash * 0.65, pressure >= 75 ? 0.35 + 0.2 * Math.sin(state.elapsed * 8) : 0);
        const glow = ctx.createRadialGradient(0, 0, radius * 0.7, 0, 0, radius + 34);
        glow.addColorStop(0, `rgba(201, 76, 62, ${glowAlpha})`);
        glow.addColorStop(1, "rgba(201, 76, 62, 0)");
        ctx.beginPath();
        ctx.arc(0, 0, radius + 34, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
      }

      // Drop shadow
      ctx.beginPath();
      ctx.arc(0, 9, radius + 12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(2, 10, 18, 0.52)";
      ctx.fill();

      // Brass casing
      const bezelGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      bezelGrad.addColorStop(0, COLORS.brassLight);
      bezelGrad.addColorStop(0.5, COLORS.brassMid);
      bezelGrad.addColorStop(1, COLORS.brassDark);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();

      // Deep navy gauge face
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.navyDeep;
      ctx.fill();

      // Arc range: 135° (left bottom) to 405° (right bottom)
      const startA = (135 * Math.PI) / 180;
      const sweep = (270 * Math.PI) / 180;
      const arcR = radius - 14;

      // Track segments: SAFE (0-55% teal), WARNING (55-80% gold), DANGER (80-100% crimson)
      ctx.lineWidth = 10;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.arc(0, 0, arcR, startA, startA + sweep * 0.55);
      ctx.strokeStyle = COLORS.oceanTealBright;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, arcR, startA + sweep * 0.55, startA + sweep * 0.8);
      ctx.strokeStyle = COLORS.brassLight;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, arcR, startA + sweep * 0.8, startA + sweep);
      ctx.strokeStyle = COLORS.vermilion;
      ctx.stroke();

      // Zone tick marks every 20%
      ctx.lineWidth = 1.6;
      for (let t = 0; t <= 5; t++) {
        const ta = startA + sweep * (t / 5);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * (arcR - 10), Math.sin(ta) * (arcR - 10));
        ctx.lineTo(Math.cos(ta) * (arcR + 7), Math.sin(ta) * (arcR + 7));
        ctx.strokeStyle = "rgba(247, 238, 216, 0.72)";
        ctx.stroke();
      }

      // Animated steam puffs when in danger zone or immediately after a mistake
      if (pressure >= 80 || flash > 0.25) {
        const puffs = 3;
        for (let p = 0; p < puffs; p++) {
          const cycle = (state.elapsed * 1.4 + p * 0.33) % 1;
          const px = (p - 1) * 18 + Math.sin(state.elapsed * 5 + p) * 6;
          const py = -radius - 10 - cycle * 34;
          const pr = 6 + cycle * 12;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(247, 238, 216, ${(1 - cycle) * 0.36})`;
          ctx.fill();
        }
      }

      // Animated pressure needle
      const needleA = startA + sweep * (pressure / 100);
      ctx.save();
      ctx.rotate(needleA);
      ctx.beginPath();
      ctx.moveTo(-10, -3);
      ctx.lineTo(radius - 15, 0);
      ctx.lineTo(-10, 3);
      ctx.closePath();
      ctx.fillStyle = pressure >= 80 || flash > 0.2 ? "#ff7b6b" : pressure >= 55 ? COLORS.brassLight : COLORS.parchment;
      ctx.fill();
      ctx.restore();

      // Center cap
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();

      // Determine active zone
      const zoneLabel = pressure >= 80 ? "DANGER" : pressure >= 55 ? "WARNING" : "SAFE";
      const zoneColor = pressure >= 80 ? "#ff9487" : pressure >= 55 ? COLORS.brassLight : "#7ae5ec";

      // Digital pressure readout
      ctx.font = `700 ${isHighlighted ? 16 : 13}px "Cascadia Code", Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = zoneColor;
      ctx.fillText(`${Math.round(pressure)}%`, 0, radius * 0.48);

      // Clear zone status pill beneath gauge
      const pillW = isHighlighted ? 88 : 74;
      const pillY = radius + 24;
      this._roundRect(ctx, -pillW / 2, pillY - 11, pillW, 22, 11);
      ctx.fillStyle = pressure >= 80
        ? "rgba(201, 76, 62, 0.88)"
        : pressure >= 55
          ? "rgba(212, 168, 75, 0.28)"
          : "rgba(29, 122, 132, 0.34)";
      ctx.fill();
      ctx.strokeStyle = zoneColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = pressure >= 80 ? "#fff5f3" : zoneColor;
      ctx.fillText(zoneLabel, 0, pillY + 0.5);

      // Label above gauge
      ctx.font = '700 13px Georgia, serif';
      ctx.fillStyle = isHighlighted ? COLORS.brassLight : "rgba(246, 223, 155, 0.72)";
      ctx.fillText("PRESSURE", 0, -radius - 24);

      ctx.restore();
    }

    _drawAbacus(ctx, abacus, activeChallenge) {
      const { left, top, width, height, beamY, rods, beadRx, beadRy, hoverBead, hoverStep } = abacus;
      const r = 22;
      const targetVal = activeChallenge
        ? typeof activeChallenge.answer === "number"
          ? activeChallenge.answer
          : activeChallenge.targetAbacus
        : null;
      const targetStr = targetVal !== null && targetVal !== undefined
        ? String(targetVal).padStart(abacus.rodCount, "0")
        : null;

      ctx.save();

      // Deep maritime shadow beneath centerpiece instrument
      this._roundRect(ctx, left + 12, top + 22, width, height, r);
      ctx.fillStyle = "rgba(2, 10, 18, 0.58)";
      ctx.fill();

      // Deep ocean-teal & navy slate interior deck
      const innerGrad = ctx.createLinearGradient(left, top, left, top + height);
      innerGrad.addColorStop(0, "#123a54");
      innerGrad.addColorStop(0.32, "#0d2a40");
      innerGrad.addColorStop(0.75, "#0a2234");
      innerGrad.addColorStop(1, "#061624");
      this._roundRect(ctx, left, top, width, height, r);
      ctx.fillStyle = innerGrad;
      ctx.fill();

      // Etched nautical compass watermark & depth arcs inside the backing
      ctx.save();
      ctx.beginPath();
      this._roundRect(ctx, left + 14, top + 14, width - 28, height - 28, r - 6);
      ctx.clip();

      ctx.strokeStyle = "rgba(46, 169, 179, 0.1)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(abacus.x, beamY + 120, 260, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(abacus.x, beamY + 120, 180, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle alternating column well shading for instant column readability
      rods.forEach((rod, idx) => {
        if (idx % 2 === 0) {
          ctx.fillStyle = "rgba(46, 169, 179, 0.045)";
          ctx.fillRect(rod.x - beadRx - 20, top + 12, (beadRx + 20) * 2, height - 24);
        }
      });

      // Subtle horizontal brass stabilizer rods across the upper & lower decks
      const railYs = [top + 38, top + height - 30];
      railYs.forEach((ry) => {
        const railGrad = ctx.createLinearGradient(0, ry - 4, 0, ry + 4);
        railGrad.addColorStop(0, "rgba(246, 223, 155, 0.35)");
        railGrad.addColorStop(0.5, "rgba(212, 168, 75, 0.2)");
        railGrad.addColorStop(1, "rgba(94, 70, 24, 0.32)");
        ctx.fillStyle = railGrad;
        ctx.fillRect(left + 14, ry - 3, width - 28, 6);
      });

      // Fine horizontal guide lines across the bead tracks
      ctx.strokeStyle = "rgba(246, 223, 155, 0.08)";
      ctx.lineWidth = 1;
      for (let b = 0; b < abacus.earthCount; b++) {
        const restY = abacus.getEarthBeadY(b, 0);
        ctx.beginPath();
        ctx.moveTo(left + 20, restY);
        ctx.lineTo(left + width - 20, restY);
        ctx.stroke();
      }
      ctx.restore();

      // Vertical brushed-gold column rods with subtle recess shadow
      rods.forEach((rod) => {
        ctx.fillStyle = "rgba(2, 10, 18, 0.45)";
        ctx.fillRect(rod.x - 4, top + 16, 13, height - 32);

        const rodGrad = ctx.createLinearGradient(rod.x - 7, 0, rod.x + 7, 0);
        rodGrad.addColorStop(0, "#5e4618");
        rodGrad.addColorStop(0.38, "#f8e2a1");
        rodGrad.addColorStop(0.68, "#c29132");
        rodGrad.addColorStop(1, "#4c3812");
        ctx.fillStyle = rodGrad;
        ctx.fillRect(rod.x - 6, top + 16, 12, height - 32);
      });

      // Ornate horizontal brass reckoning beam (divides 5-value heaven & 1-value earth beads)
      ctx.fillStyle = "rgba(2, 10, 18, 0.48)";
      ctx.fillRect(left + 12, beamY - 12, width - 24, 34);

      const beamGrad = ctx.createLinearGradient(0, beamY - 16, 0, beamY + 16);
      beamGrad.addColorStop(0, "#fff0bd");
      beamGrad.addColorStop(0.28, COLORS.brassLight);
      beamGrad.addColorStop(0.68, COLORS.brassMid);
      beamGrad.addColorStop(1, COLORS.brassDark);
      ctx.fillStyle = beamGrad;
      ctx.fillRect(left + 12, beamY - 16, width - 24, 32);

      // Engraved cream divider line along center of the horizontal beam
      ctx.strokeStyle = "rgba(9, 27, 46, 0.42)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(left + 20, beamY);
      ctx.lineTo(left + width - 20, beamY);
      ctx.stroke();

      // Tiny ivory/navy diamond unit markers centered on each column
      rods.forEach((rod) => {
        ctx.save();
        ctx.translate(rod.x, beamY);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = COLORS.parchment;
        ctx.fillRect(-5, -5, 10, 10);
        ctx.strokeStyle = COLORS.navyDeep;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-5, -5, 10, 10);
        ctx.restore();
      });

      // Place-value header plaques above each column (10,000 | 1,000 | 100 | 10 | 1)
      rods.forEach((rod) => {
        const hy = top - 30;
        this._roundRect(ctx, rod.x - 52, hy - 15, 104, 30, 15);
        ctx.fillStyle = "rgba(8, 25, 42, 0.88)";
        ctx.fill();
        ctx.strokeStyle = "rgba(212, 168, 75, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '700 15px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = COLORS.brassLight;
        ctx.fillText(rod.label, rod.x, hy + 1);
      });

      // Draw movable soroban beads on each column
      const drag = abacus.dragState;
      rods.forEach((rod, rIdx) => {
        // Upper 5-value heaven bead
        const hy = abacus.getHeavenBeadY(rod, rod.heavenPos);
        const hDragging = drag && drag.isHeaven && drag.rodIndex === rIdx;
        const hHover = hDragging || (hoverBead && hoverBead.rodIndex === rIdx && hoverBead.isHeaven);
        this._drawBead(ctx, rod.x, hy, beadRx, beadRy, rod.heavenActive, hHover, true);

        // Lower 1-value earth beads
        for (let b = 0; b < abacus.earthCount; b++) {
          const ey = abacus.getEarthBeadY(b, rod.earthPos[b]);
          const eActive = b < rod.earthActiveCount;
          const eDragging = drag && !drag.isHeaven && drag.rodIndex === rIdx && drag.groupIndices.includes(b);
          const eHover = eDragging || (hoverBead && hoverBead.rodIndex === rIdx && !hoverBead.isHeaven && hoverBead.earthIndex === b);
          this._drawBead(ctx, rod.x, ey, beadRx, beadRy, eActive, eHover, false);
        }

        // Bottom number indicator medallion with clickable - / + step controls
        const digit = abacus.getRodDigit(rod);
        const my = abacus.getMedallionY();
        const colMatches = targetStr !== null && Number(targetStr[rIdx]) === digit;

        // Minus button
        const mHover = hoverStep && hoverStep.rodIndex === rIdx && hoverStep.delta === -1;
        this._drawStepButton(ctx, rod.x - 52, my, "−", mHover);

        // Central digit medallion
        ctx.beginPath();
        ctx.arc(rod.x, my, 27, 0, Math.PI * 2);
        ctx.fillStyle = colMatches
          ? "rgba(212, 168, 75, 0.32)"
          : digit > 0
            ? "rgba(29, 122, 132, 0.34)"
            : "rgba(8, 25, 42, 0.88)";
        ctx.fill();
        ctx.strokeStyle = colMatches
          ? "#fff0bd"
          : digit > 0
            ? COLORS.brassLight
            : "rgba(212, 168, 75, 0.42)";
        ctx.lineWidth = colMatches ? 2.6 : 1.8;
        ctx.stroke();

        ctx.font = '700 28px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = colMatches ? "#fff3cc" : digit > 0 ? COLORS.parchment : "rgba(247, 238, 216, 0.55)";
        ctx.fillText(String(digit), rod.x, my + 1);

        // Plus button
        const pHover = hoverStep && hoverStep.rodIndex === rIdx && hoverStep.delta === 1;
        this._drawStepButton(ctx, rod.x + 52, my, "+", pHover);
      });

      // Outer lacquered navy mahogany frame
      const frameGrad = ctx.createLinearGradient(left, top, left + width, top + height);
      frameGrad.addColorStop(0, "#244c6b");
      frameGrad.addColorStop(0.5, "#112b42");
      frameGrad.addColorStop(1, COLORS.woodDark);
      this._roundRect(ctx, left, top, width, height, r);
      ctx.strokeStyle = frameGrad;
      ctx.lineWidth = 28;
      ctx.stroke();

      // Double antique gold inlaid pinstripe
      this._roundRect(ctx, left, top, width, height, r);
      ctx.strokeStyle = "rgba(246, 223, 155, 0.68)";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Ornate corner brass brackets / rivets
      const rivets = [
        [left, top],
        [left + width, top],
        [left, top + height],
        [left + width, top + height]
      ];
      rivets.forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 10, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.brassMid;
        ctx.fill();
        ctx.strokeStyle = COLORS.brassLight;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx - 2, ry - 2, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = "#fff5d6";
        ctx.fill();
      });

      // Integrated brass nameplate plaque along top center of the frame
      this._roundRect(ctx, abacus.x - 164, top - 16, 328, 30, 8);
      ctx.fillStyle = COLORS.navyDeep;
      ctx.fill();
      ctx.strokeStyle = COLORS.brassLight;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = '700 14px Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = COLORS.brassLight;
      ctx.fillText(`TOTAL  ${abacus.getFormattedValue()}`, abacus.x, top - 1);

      ctx.restore();
    }

    _drawStepButton(ctx, cx, cy, symbol, isHovered) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fillStyle = isHovered ? "rgba(212, 168, 75, 0.34)" : "rgba(8, 25, 42, 0.85)";
      ctx.fill();
      ctx.strokeStyle = isHovered ? COLORS.brassLight : "rgba(212, 168, 75, 0.42)";
      ctx.lineWidth = isHovered ? 2 : 1.4;
      ctx.stroke();

      ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isHovered ? "#fff3cc" : COLORS.brassLight;
      ctx.fillText(symbol, cx, cy + 1);
      ctx.restore();
    }

    _drawBead(ctx, x, y, rx, ry, isActive, isHovered, isHeaven) {
      ctx.save();
      ctx.translate(x, y);

      // Bead shadow
      ctx.beginPath();
      ctx.ellipse(0, 7, rx * 0.96, ry * 0.92, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(2, 10, 18, 0.52)";
      ctx.fill();

      // Glossy bead body (antique gold when active, ivory/teal when resting)
      const grad = ctx.createRadialGradient(-rx * 0.28, -ry * 0.36, 4, 0, 0, rx);
      if (isHovered) {
        grad.addColorStop(0, "#fffdf2");
        grad.addColorStop(0.5, COLORS.beadHover);
        grad.addColorStop(1, "#9b7022");
      } else if (isActive) {
        grad.addColorStop(0, "#fff3cc");
        grad.addColorStop(0.45, COLORS.beadActive);
        grad.addColorStop(1, "#7c5615");
      } else if (isHeaven) {
        grad.addColorStop(0, "#b8e7ec");
        grad.addColorStop(0.5, "#23808b");
        grad.addColorStop(1, "#0d3842");
      } else {
        grad.addColorStop(0, "#fffaf0");
        grad.addColorStop(0.55, COLORS.beadInactive);
        grad.addColorStop(1, "#847254");
      }

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Equatorial turned-brass bead ridge (authentic nautical instrument detail)
      ctx.beginPath();
      ctx.moveTo(-rx * 0.82, 0);
      ctx.quadraticCurveTo(0, ry * 0.26, rx * 0.82, 0);
      ctx.strokeStyle = isActive
        ? "rgba(110, 72, 14, 0.42)"
        : isHeaven
          ? "rgba(246, 223, 155, 0.42)"
          : "rgba(29, 122, 132, 0.32)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.lineWidth = isHovered ? 2.6 : 1.6;
      ctx.strokeStyle = isHovered
        ? "#fffdf2"
        : isActive
          ? "rgba(255, 240, 191, 0.78)"
          : isHeaven
            ? "rgba(246, 223, 155, 0.45)"
            : "rgba(247, 238, 216, 0.5)";
      ctx.stroke();

      // Subtle top-left specular gleam
      ctx.beginPath();
      ctx.ellipse(-rx * 0.32, -ry * 0.34, rx * 0.26, ry * 0.16, -0.25, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      ctx.fill();

      ctx.restore();
    }

    _drawStageCaptions(ctx, compass, abacus, activeChallenge, currentLevel) {
      ctx.save();
      ctx.textAlign = "center";

      ctx.font = '700 17px Georgia, serif';
      ctx.fillStyle = COLORS.brassLight;
      ctx.fillText("BINNACLE COMPASS", compass.x, compass.y - compass.radius - 62);
      ctx.fillText("MARINER’S SOROBAN ABACUS", abacus.x, abacus.top - 74);

      if (currentLevel && currentLevel.useDeclinationStorm && activeChallenge && activeChallenge.declinationDeg) {
        const d = activeChallenge.declinationDeg;
        const sign = d > 0 ? `+${d}° E` : `${d}° W`;
        this._roundRect(ctx, compass.x - 78, compass.y - compass.radius - 104, 156, 28, 14);
        ctx.fillStyle = "rgba(201, 76, 62, 0.88)";
        ctx.fill();
        ctx.strokeStyle = COLORS.brassLight;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.font = '700 14px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = COLORS.parchment;
        ctx.textBaseline = "middle";
        ctx.fillText(`DECL ${sign}`, compass.x, compass.y - compass.radius - 90);
      }

      // Cream & navy bearing plaque beneath the compass
      const py = compass.y + compass.radius + 58;
      ctx.fillStyle = "rgba(8, 25, 42, 0.84)";
      ctx.strokeStyle = "rgba(212, 168, 75, 0.55)";
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, compass.x - 84, py - 20, 168, 40, 20);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 22px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = COLORS.parchment;
      ctx.textBaseline = "middle";
      ctx.fillText(compass.getBearingText(), compass.x, py + 1);

      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  CompassAbacus.Renderer = Renderer;
})(window);
