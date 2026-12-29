    (() => {
      "use strict";

      const canvas = document.getElementById("game");
      const ctx = canvas.getContext("2d");
      const badge = document.getElementById("levelBadge");
      const statusTitle = document.getElementById("statusTitle");
      const statusText = document.getElementById("statusText");
      const resetButton = document.getElementById("resetButton");
      const nextButton = document.getElementById("nextButton");
      const W = 960;
      const H = 600;
      const levels = [
        {
          start: { x: 145, y: 430 },
          anchor: { x: 145, y: 430 },
          target: { x: 790, y: 430 },
          platforms: [
            { x: 310, y: 465, w: 230, h: 24 },
            { x: 610, y: 490, w: 175, h: 24 }
          ],
          hint: "A low, steady pull will clear the first shelf."
        },
        {
          start: { x: 130, y: 445 },
          anchor: { x: 130, y: 445 },
          target: { x: 820, y: 215 },
          platforms: [
            { x: 270, y: 445, w: 240, h: 24 },
            { x: 570, y: 345, w: 190, h: 24 },
            { x: 355, y: 205, w: 165, h: 22 }
          ],
          hint: "Thread the gap between the shelves."
        },
        {
          start: { x: 125, y: 440 },
          anchor: { x: 125, y: 440 },
          target: { x: 835, y: 145 },
          platforms: [
            { x: 260, y: 475, w: 250, h: 23 },
            { x: 545, y: 390, w: 190, h: 23 },
            { x: 320, y: 295, w: 185, h: 23 },
            { x: 605, y: 220, w: 180, h: 23 }
          ],
          hint: "A high arc, then a soft landing."
        }
      ];

      let levelIndex = 0;
      let level;
      let spore;
      let dragging = false;
      let pointer = null;
      let shots = 0;
      let won = false;
      let lost = false;
      let particles = [];
      let lastTime = 0;

      function startLevel(index) {
        levelIndex = index % levels.length;
        level = levels[levelIndex];
        spore = { x: level.start.x, y: level.start.y, vx: 0, vy: 0, r: 13, moving: false };
        dragging = false;
        pointer = null;
        shots = 0;
        won = false;
        lost = false;
        particles = [];
        badge.textContent = `Chapter ${String(levelIndex + 1).padStart(2, "0")}`;
        statusTitle.textContent = "Find the bloom";
        statusText.textContent = `${level.hint} Drag the spore to aim.`;
        nextButton.disabled = true;
      }

      function toWorld(event) {
        const bounds = canvas.getBoundingClientRect();
        return {
          x: (event.clientX - bounds.left) * W / bounds.width,
          y: (event.clientY - bounds.top) * H / bounds.height
        };
      }

      canvas.addEventListener("pointerdown", event => {
        if (spore.moving || won || lost) return;
        const pos = toWorld(event);
        const dx = pos.x - spore.x;
        const dy = pos.y - spore.y;
        if (dx * dx + dy * dy > 38 * 38) return;
        dragging = true;
        pointer = pos;
        canvas.setPointerCapture(event.pointerId);
      });

      canvas.addEventListener("pointermove", event => {
        if (!dragging) return;
        const pos = toWorld(event);
        const dx = pos.x - level.anchor.x;
        const dy = pos.y - level.anchor.y;
        const length = Math.hypot(dx, dy);
        const maxPull = 105;
        const factor = length > maxPull ? maxPull / length : 1;
        spore.x = level.anchor.x + dx * factor;
        spore.y = level.anchor.y + dy * factor;
        pointer = pos;
      });

      function launch() {
        if (!dragging) return;
        dragging = false;
        const dx = level.anchor.x - spore.x;
        const dy = level.anchor.y - spore.y;
        const pull = Math.hypot(dx, dy);
        if (pull < 9) {
          spore.x = level.start.x;
          spore.y = level.start.y;
          return;
        }
        shots++;
        const power = 9;
        spore.vx = dx * power;
        spore.vy = dy * power;
        spore.moving = true;
        statusTitle.textContent = "Spore in flight";
        statusText.textContent = "Watch the arc. Reset to try a different pull.";
      }

      canvas.addEventListener("pointerup", launch);
      canvas.addEventListener("pointercancel", launch);

      resetButton.addEventListener("click", () => startLevel(levelIndex));
      nextButton.addEventListener("click", () => {
        if (won) startLevel(levelIndex + 1);
      });

      function collidePlatforms() {
        for (const p of level.platforms) {
          const nearestX = Math.max(p.x, Math.min(spore.x, p.x + p.w));
          const nearestY = Math.max(p.y, Math.min(spore.y, p.y + p.h));
          const dx = spore.x - nearestX;
          const dy = spore.y - nearestY;
          if (dx * dx + dy * dy >= spore.r * spore.r) continue;

          if (Math.abs(dx) > Math.abs(dy)) {
            spore.x = dx < 0 ? p.x - spore.r : p.x + p.w + spore.r;
            spore.vx *= -.56;
          } else {
            spore.y = dy < 0 ? p.y - spore.r : p.y + p.h + spore.r;
            if (spore.vy > 0) spore.vy *= -.48;
            else spore.vy *= -.3;
            spore.vx *= .88;
          }
        }
      }

      function burst(x, y) {
        for (let i = 0; i < 32; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.2 + Math.random() * 4;
          particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .65 + Math.random() * .5 });
        }
      }

      function update(dt) {
        if (spore.moving && !won && !lost) {
          const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
          const step = dt / steps;
          for (let i = 0; i < steps; i++) {
            spore.vy += 760 * step;
            spore.x += spore.vx * step;
            spore.y += spore.vy * step;
            collidePlatforms();
            spore.vx *= Math.pow(.999, step * 60);
            const dx = spore.x - level.target.x;
            const dy = spore.y - level.target.y;
            if (dx * dx + dy * dy < 30 * 30) {
              won = true;
              spore.moving = false;
              burst(level.target.x, level.target.y);
              statusTitle.textContent = "Bloom reached!";
              statusText.textContent = `Beautifully done — ${shots} ${shots === 1 ? "launch" : "launches"}.`;
              nextButton.disabled = false;
              break;
            }
            if (spore.x < -40 || spore.x > W + 40 || spore.y > H + 45 || spore.y < -60) {
              lost = true;
              spore.moving = false;
              statusTitle.textContent = "The spore drifted away";
              statusText.textContent = "Reset and tune your pull to find a better path.";
              break;
            }
          }
        }
        particles = particles.filter(p => p.life > 0);
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += .045;
          p.life -= dt;
        }
      }

      function line(x1, y1, x2, y2, color, width, dash) {
        ctx.beginPath();
        ctx.setLineDash(dash || []);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      function drawBackground(time) {
        const gradient = ctx.createLinearGradient(0, 0, 0, H);
        gradient.addColorStop(0, "#1c3433");
        gradient.addColorStop(1, "#142326");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.globalAlpha = .12;
        ctx.strokeStyle = "#b2d49a";
        ctx.lineWidth = 1;
        for (let i = 0; i < 12; i++) {
          const x = (i * 97 + 30) % W;
          const y = 55 + (i * 131) % 475;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(x + 27, y - 25, x + 24, y + 32, x + 61, y + 14);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + 61, y + 14, 3, 0, Math.PI * 2);
          ctx.fillStyle = "#b2d49a";
          ctx.fill();
        }
        ctx.restore();

        ctx.fillStyle = "rgba(10, 20, 21, .3)";
        ctx.fillRect(0, 548, W, 52);
        ctx.fillStyle = "rgba(169, 214, 129, .12)";
        for (let x = 0; x < W; x += 16) {
          const h = 2 + Math.sin(x * .1 + time * .001) * 2;
          ctx.fillRect(x, 548 - h, 9, h + 2);
        }
      }

      function drawPlatform(p) {
        ctx.save();
        ctx.fillStyle = "#344b3b";
        ctx.strokeStyle = "rgba(189, 218, 147, .42)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(191, 220, 147, .24)";
        ctx.beginPath();
        ctx.roundRect(p.x + 5, p.y + 4, p.w - 10, 4, 3);
        ctx.fill();
        ctx.restore();
      }

      function drawTarget(time) {
        const pulse = 1 + Math.sin(time * .004) * .08;
        ctx.save();
        ctx.translate(level.target.x, level.target.y);
        ctx.scale(pulse, pulse);
        ctx.shadowColor = "#f4c96b";
        ctx.shadowBlur = 28;
        ctx.fillStyle = "rgba(244, 201, 107, .14)";
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(244, 201, 107, .82)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#f4c96b";
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 2 / 5 + time * .0004;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 20, Math.sin(a) * 20, 4, 8, a, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(244, 201, 107, .72)";
          ctx.fill();
        }
        ctx.restore();
      }

      function drawLattice(time) {
        const ax = level.anchor.x;
        const ay = level.anchor.y;
        const bx = dragging ? spore.x : ax;
        const by = dragging ? spore.y : ay;
        ctx.save();
        ctx.lineCap = "round";
        ctx.shadowColor = "#a9d681";
        ctx.shadowBlur = dragging ? 16 : 9;
        line(ax, ay, bx, by, "rgba(169, 214, 129, .95)", 4);
        ctx.shadowBlur = 0;
        if (dragging) {
          const dx = ax - spore.x;
          const dy = ay - spore.y;
          ctx.beginPath();
          ctx.moveTo(spore.x, spore.y);
          ctx.lineTo(spore.x + dx * 1.4, spore.y + dy * 1.4);
          ctx.strokeStyle = "rgba(244, 201, 107, .48)";
          ctx.setLineDash([6, 7]);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = "#a9d681";
        ctx.beginPath();
        ctx.arc(ax, ay, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawSpore() {
        ctx.save();
        ctx.shadowColor = "#e9f4b4";
        ctx.shadowBlur = 20;
        ctx.fillStyle = "#d8eba0";
        ctx.beginPath();
        ctx.arc(spore.x, spore.y, spore.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#f5ffd4";
        ctx.beginPath();
        ctx.arc(spore.x - 4, spore.y - 5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function draw(time) {
        drawBackground(time);
        drawTarget(time);
        level.platforms.forEach(drawPlatform);
        drawLattice(time);
        drawSpore();
        for (const p of particles) {
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = "#f4c96b";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(237, 242, 217, .55)";
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.fillText(`LAUNCH ${String(shots).padStart(2, "0")}`, 24, 574);
      }

      function frame(time) {
        const dt = lastTime ? Math.min((time - lastTime) / 1000, .04) : 0;
        lastTime = time;
        update(dt);
        draw(time);
        requestAnimationFrame(frame);
      }

      startLevel(0);
      requestAnimationFrame(frame);
    })();
