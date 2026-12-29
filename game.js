    (() => {
      "use strict";

      const canvas = document.getElementById("game");
      const ctx = canvas.getContext("2d");
      const badge = document.getElementById("levelBadge");
      const statusTitle = document.getElementById("statusTitle");
      const statusText = document.getElementById("statusText");
      const resetButton = document.getElementById("resetButton");
      const nextButton = document.getElementById("nextButton");
      const mainMenu = document.getElementById("mainMenu");
      const startButton = document.getElementById("startButton");
      const gameCard = document.getElementById("gameCard");
      const stage = document.querySelector(".stage");
      const hud = document.querySelector(".hud");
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
      let gameStarted = false;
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
        if (!gameStarted || spore.moving || won || lost) return;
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
        statusText.textContent = "Watch the arc. Restart to try a different pull.";
      }

      canvas.addEventListener("pointerup", launch);
      canvas.addEventListener("pointercancel", launch);

      resetButton.addEventListener("click", () => startLevel(levelIndex));
      mainMenu.addEventListener("keydown", event => {
        if (event.key === "Tab") {
          event.preventDefault();
          startButton.focus();
        }
      });
      startButton.addEventListener("click", () => {
        gameStarted = true;
        mainMenu.hidden = true;
        gameCard.classList.remove("menu-open");
        stage.inert = false;
        hud.inert = false;
        resetButton.focus();
      });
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
              statusText.textContent = "Restart and tune your pull to find a better path.";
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

      function drawRootPath(path, width, color) {
        ctx.beginPath();
        ctx.moveTo(path[0], path[1]);
        ctx.bezierCurveTo(path[2], path[3], path[4], path[5], path[6], path[7]);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      function drawMushroom(x, baseY, scale, color, phase, time) {
        const capY = baseY - 35 * scale;
        const pulse = .8 + (Math.sin(time * .002 + phase) + 1) * .1;
        const glow = ctx.createRadialGradient(x, capY, 1, x, capY, 58 * scale);
        glow.addColorStop(0, color + "66");
        glow.addColorStop(1, color + "00");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, capY, 58 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.globalAlpha = .86;
        ctx.fillStyle = "#b9c9a0";
        ctx.beginPath();
        ctx.moveTo(x - 5 * scale, baseY);
        ctx.quadraticCurveTo(x - 8 * scale, capY + 9 * scale, x - 5 * scale, capY + 2 * scale);
        ctx.quadraticCurveTo(x, capY - 2 * scale, x + 5 * scale, capY + 2 * scale);
        ctx.quadraticCurveTo(x + 8 * scale, capY + 11 * scale, x + 5 * scale, baseY);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = color;
        ctx.shadowBlur = 17 * pulse;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - 23 * scale, capY + 4 * scale);
        ctx.quadraticCurveTo(x - 18 * scale, capY - 14 * scale, x, capY - 17 * scale);
        ctx.quadraticCurveTo(x + 19 * scale, capY - 14 * scale, x + 24 * scale, capY + 4 * scale);
        ctx.quadraticCurveTo(x + 11 * scale, capY + 9 * scale, x, capY + 5 * scale);
        ctx.quadraticCurveTo(x - 13 * scale, capY + 9 * scale, x - 23 * scale, capY + 4 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = "rgba(235, 244, 211, .48)";
        ctx.lineWidth = Math.max(1, scale);
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(x, capY + 5 * scale);
          ctx.quadraticCurveTo(x + i * 5 * scale, capY + 8 * scale, x + i * 8 * scale, capY + 11 * scale);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(246, 245, 212, .8)";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(x + (i - 1) * 10 * scale, capY - 2 * scale, 1.3 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawBackground(time) {
        const gradient = ctx.createLinearGradient(0, 0, 0, H);
        gradient.addColorStop(0, "#142b31");
        gradient.addColorStop(.48, "#192c2c");
        gradient.addColorStop(1, "#241f25");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);

        const haze = ctx.createRadialGradient(490, 300, 20, 490, 300, 560);
        haze.addColorStop(0, "rgba(92, 151, 110, .1)");
        haze.addColorStop(1, "rgba(6, 14, 18, .64)");
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.fillStyle = "#101d22";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, 82);
        ctx.bezierCurveTo(815, 104, 770, 57, 685, 87);
        ctx.bezierCurveTo(560, 121, 500, 60, 386, 83);
        ctx.bezierCurveTo(250, 111, 178, 56, 83, 91);
        ctx.quadraticCurveTo(30, 108, 0, 83);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(157, 125, 97, .2)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 38; i++) {
          const x = (i * 83 + 17) % W;
          const y = 18 + (i * 47) % 73;
          ctx.beginPath();
          ctx.ellipse(x, y, 2 + i % 4, 1 + i % 3, i, 0, Math.PI * 2);
          ctx.stroke();
        }

        const roots = [
          [[28, 0, 49, 45, 16, 74, 57, 134], 8],
          [[57, 134, 83, 163, 76, 182, 101, 218], 3],
          [[55, 85, 104, 102, 105, 127, 131, 146], 3],
          [[211, 0, 229, 39, 195, 59, 224, 105], 5],
          [[224, 105, 260, 133, 239, 157, 280, 181], 2],
          [[457, 0, 435, 41, 472, 61, 438, 101], 6],
          [[438, 101, 413, 123, 444, 143, 412, 174], 2],
          [[743, 0, 726, 45, 776, 62, 746, 111], 7],
          [[746, 111, 713, 140, 752, 159, 715, 191], 3],
          [[926, 0, 901, 46, 949, 66, 907, 117], 8],
          [[907, 117, 879, 139, 912, 167, 885, 199], 3],
          [[112, 600, 145, 554, 123, 528, 184, 496], 8],
          [[184, 496, 224, 475, 209, 458, 242, 438], 3],
          [[833, 600, 792, 559, 824, 532, 774, 497], 9],
          [[774, 497, 740, 474, 762, 458, 720, 440], 3],
          [[0, 580, 38, 548, 69, 554, 95, 520], 4],
          [[960, 575, 918, 545, 898, 552, 867, 514], 4]
        ];
        ctx.save();
        ctx.globalAlpha = .52;
        ctx.shadowColor = "#8b9462";
        ctx.shadowBlur = 9;
        for (const root of roots) {
          drawRootPath(root[0], root[1], "rgba(132, 119, 84, .56)");
          drawRootPath(root[0], Math.max(1, root[1] * .24), "rgba(198, 169, 119, .34)");
        }
        ctx.restore();

        const mushrooms = [
          [31, 542, 1.05, "#8de6bd", .4],
          [76, 550, .61, "#d7a1ee", 1.6],
          [223, 546, .72, "#f2c56b", 2.4],
          [482, 548, .65, "#8ee2d2", 1.1],
          [698, 548, .57, "#e5a5bb", 2.2],
          [876, 548, .8, "#d6a0eb", .7],
          [932, 539, 1.12, "#89e4ba", 2.9],
          [181, 178, .44, "#8de6bd", 1.3],
          [784, 183, .48, "#e7bb72", 2.1]
        ];
        for (const mushroom of mushrooms) {
          drawMushroom(mushroom[0], mushroom[1], mushroom[2], mushroom[3], mushroom[4], time);
        }

        ctx.fillStyle = "rgba(10, 17, 20, .58)";
        ctx.beginPath();
        ctx.moveTo(0, 556);
        ctx.bezierCurveTo(180, 536, 256, 565, 404, 550);
        ctx.bezierCurveTo(590, 532, 754, 568, 960, 544);
        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(169, 214, 129, .2)";
        for (let x = 0; x < W; x += 16) {
          const h = 2 + Math.sin(x * .1 + time * .001) * 2;
          ctx.fillRect(x, 548 - h, 9, h + 2);
        }
        ctx.restore();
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
        if (gameStarted) update(dt);
        draw(time);
        requestAnimationFrame(frame);
      }

      startLevel(0);
      startButton.focus({ preventScroll: true });
      requestAnimationFrame(frame);
    })();
