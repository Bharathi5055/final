/**
 * Compass Abacus — Full-Screen Responsive 2D Canvas Renderer
 * Maps a 1920x1080 desktop-optimized stage onto any screen with DPR scaling.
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
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // 1. Full-viewport cartographer drafting background
      this._drawBackground(ctx, state.elapsed);

      // 2. Transform into logical 1920x1080 desktop stage
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      this._drawStageGuides(ctx);
      this._drawConnectionLine(ctx, state.compass, state.abacus, state.elapsed);
      this._drawCompass(ctx, state.compass);
      this._drawAbacus(ctx, state.abacus);
      this._drawStageCaptions(ctx, state.compass, state.abacus);

      ctx.restore();
    }

    _drawBackground(ctx, elapsed) {
      const w = this.viewportWidth;
      const h = this.viewportHeight;

      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, "#243039");
      bgGrad.addColorStop(0.6, COLORS.bgTop);
      bgGrad.addColorStop(1, COLORS.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle animated cartographic grid
      const minor = 48;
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

      // Gentle ambient drafting rings
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 0.45);
      ctx.strokeStyle = `rgba(214, 174, 98, ${0.045 + pulse * 0.025})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }

    _drawStageGuides(ctx) {
      // Decorative corner registration marks for the desktop stage
      const pad = 42;
      const len = 28;
      ctx.strokeStyle = "rgba(214, 174, 98, 0.25)";
      ctx.lineWidth = 2;

      const corners = [
        [pad, pad, 1, 1],
        [STAGE_WIDTH - pad, pad, -1, 1],
        [pad, STAGE_HEIGHT - pad, 1, -1],
        [STAGE_WIDTH - pad, STAGE_HEIGHT - pad, -1, -1]
      ];

      ctx.beginPath();
      corners.forEach(([x, y, dx, dy]) => {
        ctx.moveTo(x, y + dy * len);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * len, y);
      });
      ctx.stroke();
    }

    _drawConnectionLine(ctx, compass, abacus, elapsed) {
      const startX = compass.x + compass.radius + 32;
      const endX = abacus.left - 32;
      const y = compass.y;

      ctx.save();
      ctx.strokeStyle = "rgba(214, 174, 98, 0.32)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -elapsed * 18;
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
      ctx.stroke();
      ctx.restore();
    }

    _drawCompass(ctx, compass) {
      const { x, y, radius, currentAngle, isHovered, isDragging } = compass;
      ctx.save();
      ctx.translate(x, y);

      // Drop shadow
      ctx.beginPath();
      ctx.arc(0, 14, radius + 34, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.fill();

      // Outer brass bezel
      const bezelGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      bezelGrad.addColorStop(0, COLORS.brassLight);
      bezelGrad.addColorStop(0.5, COLORS.brassMid);
      bezelGrad.addColorStop(1, COLORS.brassDark);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 28, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();

      // Inner recessed ring
      ctx.beginPath();
      ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
      ctx.fillStyle = "#1a1f24";
      ctx.fill();

      // Parchment dial face
      const faceGrad = ctx.createRadialGradient(0, -30, 10, 0, 0, radius);
      faceGrad.addColorStop(0, COLORS.parchment);
      faceGrad.addColorStop(1, COLORS.parchmentDark);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = faceGrad;
      ctx.fill();

      // Rotating compass rose & degree markings
      ctx.save();
      ctx.rotate((currentAngle * Math.PI) / 180);

      // Degree ticks
      for (let d = 0; d < 360; d += 5) {
        const rad = ((d - 90) * Math.PI) / 180;
        const isMajor = d % 30 === 0;
        const isMid = d % 15 === 0;
        const inner = radius - (isMajor ? 26 : isMid ? 18 : 11);
        const outer = radius - 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
        ctx.lineTo(Math.cos(rad) * outer, Math.sin(rad) * outer);
        ctx.strokeStyle = isMajor ? COLORS.ink : "rgba(34, 29, 21, 0.45)";
        ctx.lineWidth = isMajor ? 2.8 : 1.3;
        ctx.stroke();
      }

      // 8-point compass rose star
      for (let i = 0; i < 8; i++) {
        const isCardinal = i % 2 === 0;
        const len = isCardinal ? radius * 0.68 : radius * 0.45;
        const halfW = isCardinal ? 24 : 15;
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);

        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(halfW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? COLORS.vermilion : isCardinal ? "#2d3840" : "#6c5d43";
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-halfW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? "#8d3425" : isCardinal ? "#192026" : "#4a3e2c";
        ctx.fill();

        ctx.restore();
      }

      // Cardinal letters
      const labels = [
        ["N", 0, COLORS.vermilion],
        ["E", 90, COLORS.ink],
        ["S", 180, COLORS.ink],
        ["W", 270, COLORS.ink]
      ];
      ctx.font = "bold 32px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      labels.forEach(([text, deg, color]) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const r = radius - 54;
        ctx.fillStyle = color;
        ctx.fillText(text, Math.cos(rad) * r, Math.sin(rad) * r);
      });

      ctx.restore();

      // Fixed top lubber marker (shows current bearing)
      ctx.beginPath();
      ctx.moveTo(0, -radius - 6);
      ctx.lineTo(-12, -radius - 26);
      ctx.lineTo(12, -radius - 26);
      ctx.closePath();
      ctx.fillStyle = COLORS.vermilion;
      ctx.fill();
      ctx.strokeStyle = COLORS.brassLight;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center brass pivot cap
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = bezelGrad;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.ink;
      ctx.fill();

      // Interactive hover/drag halo
      if (isHovered || isDragging) {
        ctx.beginPath();
        ctx.arc(0, 0, radius + 36, 0, Math.PI * 2);
        ctx.strokeStyle = isDragging ? COLORS.brassLight : "rgba(241, 211, 142, 0.55)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawAbacus(ctx, abacus) {
      const { left, top, width, height, beamY, rods, beadRx, beadRy, hoverBead } = abacus;
      const r = 18;

      ctx.save();

      // Drop shadow
      this._roundRect(ctx, left + 8, top + 16, width, height, r);
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fill();

      // Outer wooden frame backing
      const innerGrad = ctx.createLinearGradient(left, top, left, top + height);
      innerGrad.addColorStop(0, "#1c242b");
      innerGrad.addColorStop(1, "#12171c");
      this._roundRect(ctx, left, top, width, height, r);
      ctx.fillStyle = innerGrad;
      ctx.fill();

      // Vertical brass/steel rods
      rods.forEach((rod) => {
        const rodGrad = ctx.createLinearGradient(rod.x - 6, 0, rod.x + 6, 0);
        rodGrad.addColorStop(0, "#66737d");
        rodGrad.addColorStop(0.45, "#d8e0e6");
        rodGrad.addColorStop(1, "#4f5961");
        ctx.fillStyle = rodGrad;
        ctx.fillRect(rod.x - 5, top + 16, 10, height - 32);
      });

      // Horizontal reckoning beam
      const beamGrad = ctx.createLinearGradient(0, beamY - 11, 0, beamY + 11);
      beamGrad.addColorStop(0, COLORS.brassLight);
      beamGrad.addColorStop(0.5, COLORS.brassMid);
      beamGrad.addColorStop(1, COLORS.brassDark);
      ctx.fillStyle = beamGrad;
      ctx.fillRect(left + 12, beamY - 11, width - 24, 22);

      // Draw beads for each rod
      rods.forEach((rod, rIdx) => {
        // Heaven bead
        const hy = abacus.getHeavenBeadY(rod, rod.heavenPos);
        const hHover = hoverBead && hoverBead.rodIndex === rIdx && hoverBead.isHeaven;
        this._drawBead(ctx, rod.x, hy, beadRx, beadRy, rod.heavenActive, hHover);

        // Earth beads
        for (let b = 0; b < abacus.earthCount; b++) {
          const ey = abacus.getEarthBeadY(b, rod.earthPos[b]);
          const eActive = b < rod.earthActiveCount;
          const eHover = hoverBead && hoverBead.rodIndex === rIdx && !hoverBead.isHeaven && hoverBead.earthIndex === b;
          this._drawBead(ctx, rod.x, ey, beadRx, beadRy, eActive, eHover);
        }

        // Per-rod numeric digit under the frame
        ctx.font = '700 22px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = abacus.getRodDigit(rod) > 0 ? COLORS.brassLight : "rgba(184, 176, 157, 0.5)";
        ctx.fillText(String(abacus.getRodDigit(rod)), rod.x, top + height + 16);
      });

      // Outer wooden frame border
      const frameGrad = ctx.createLinearGradient(left, top, left + width, top + height);
      frameGrad.addColorStop(0, COLORS.woodLight);
      frameGrad.addColorStop(1, COLORS.woodDark);
      this._roundRect(ctx, left, top, width, height, r);
      ctx.strokeStyle = frameGrad;
      ctx.lineWidth = 22;
      ctx.stroke();

      // Subtle brass trim line
      this._roundRect(ctx, left, top, width, height, r);
      ctx.strokeStyle = "rgba(214, 174, 98, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    _drawBead(ctx, x, y, rx, ry, isActive, isHovered) {
      ctx.save();
      ctx.translate(x, y);

      // Bead shadow
      ctx.beginPath();
      ctx.ellipse(0, 5, rx * 0.96, ry * 0.92, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.fill();

      // Bead body gradient
      const grad = ctx.createRadialGradient(-rx * 0.28, -ry * 0.35, 3, 0, 0, rx);
      if (isHovered) {
        grad.addColorStop(0, "#fff2cf");
        grad.addColorStop(0.55, COLORS.beadHover);
        grad.addColorStop(1, "#9c7032");
      } else if (isActive) {
        grad.addColorStop(0, "#fbe3a8");
        grad.addColorStop(0.55, COLORS.beadActive);
        grad.addColorStop(1, "#8d6224");
      } else {
        grad.addColorStop(0, "#c89f72");
        grad.addColorStop(0.55, COLORS.beadInactive);
        grad.addColorStop(1, "#4d321c");
      }

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.lineWidth = isHovered ? 2.4 : 1.4;
      ctx.strokeStyle = isHovered ? "#fff5d8" : isActive ? "rgba(255, 236, 184, 0.65)" : "rgba(255, 224, 180, 0.25)";
      ctx.stroke();

      ctx.restore();
    }

    _drawStageCaptions(ctx, compass, abacus) {
      ctx.save();
      ctx.textAlign = "center";

      ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = "rgba(214, 174, 98, 0.8)";
      ctx.fillText("COMPASS ROSE", compass.x, compass.y - compass.radius - 68);
      ctx.fillText("SOROBAN ABACUS", abacus.x, abacus.top - 48);

      ctx.font = '600 22px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = COLORS.parchment;
      ctx.fillText(compass.getBearingText(), compass.x, compass.y + compass.radius + 64);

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
