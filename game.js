    (() => {
      "use strict";

      const canvas = document.getElementById("game");
      const ctx = canvas.getContext("2d");
      const miniature = document.getElementById("miniature");
      const miniatureCtx = miniature.getContext("2d");
      const scaleRange = document.getElementById("scaleRange");
      const scaleOutput = document.getElementById("scaleOutput");
      const patternName = document.getElementById("patternName");
      const badge = document.getElementById("levelBadge");
      const statusTitle = document.getElementById("statusTitle");
      const statusText = document.getElementById("statusText");
      const progressValue = document.getElementById("progressValue");
      const progressFill = document.getElementById("progressFill");
      const progressTrack = document.getElementById("progressTrack");
      const accuracyMeter = document.querySelector(".accuracy-meter");
      const accuracyValue = document.getElementById("accuracyValue");
      const accuracyFill = document.getElementById("accuracyFill");
      const accuracyTrack = document.getElementById("accuracyTrack");
      const accuracyHint = document.getElementById("accuracyHint");
      const livesDisplay = document.getElementById("livesDisplay");
      const resetButton = document.getElementById("resetButton");
      const pauseButton = document.getElementById("pauseButton");
      const soundButton = document.getElementById("soundButton");
      const nextButton = document.getElementById("nextButton");
      const mainMenu = document.getElementById("mainMenu");
      const startButton = document.getElementById("startButton");
      const gameCard = document.getElementById("gameCard");
      const stateScreen = document.getElementById("stateScreen");
      const stateEmblem = document.getElementById("stateEmblem");
      const stateKicker = document.getElementById("stateKicker");
      const stateTitle = document.getElementById("stateTitle");
      const stateText = document.getElementById("stateText");
      const stateHint = document.getElementById("stateHint");
      const statePrimary = document.getElementById("statePrimary");
      const stateSecondary = document.getElementById("stateSecondary");
      const stateTertiary = document.getElementById("stateTertiary");
      const stage = document.querySelector(".stage");
      const stageHint = document.getElementById("stageHint");
      const tutorialGuide = document.getElementById("tutorialGuide");
      const tutorialStepNumber = document.getElementById("tutorialStepNumber");
      const tutorialStepTitle = document.getElementById("tutorialStepTitle");
      const tutorialStepText = document.getElementById("tutorialStepText");
      const tutorialStepTrack = document.getElementById("tutorialStepTrack");
      const tutorialAlignmentStatus = document.getElementById("tutorialAlignmentStatus");
      const sporeStatus = document.getElementById("sporeStatus");
      const sporeStatusText = document.getElementById("sporeStatusText");
      const empStatus = document.getElementById("empStatus");
      const empStatusText = document.getElementById("empStatusText");
      const hud = document.querySelector(".hud");
      const W = 960;
      const H = 600;
      const levels = [
        { name: "Pantograph tutorial", shape: "loop", checkpoints: 20, hint: "Move the driver, check alignment, then trace the loop." },
        { name: "Twin current", shape: "complex-eight", checkpoints: 28, hint: "Cross the woven loops; watch for moving spores and EMP pulses." },
        { name: "Bloom lattice", shape: "flower", checkpoints: 20, hint: "Follow each petal around the bloom." }
      ];
      const pivot = { x: 820, y: 300 };
      const patternCenter = { x: 520, y: 300 };
      let pantographScale = .58;
      let checkpointCount = 20;
      const accuracyTolerance = 16;
      const requiredAccuracy = 85;
      const accuracyWindowSize = 120;
      const blueprintSegmentCount = 180;
      const sporeCollisionRadius = 22;
      const empPeriod = 7800;
      const empPulseStart = 5000;
      const empWarningDuration = 1000;
      const empActiveDuration = 1400;
      const spores = [
        { x: 520, y: 188, radius: 12, period: 9000, activeDuration: 1800, activeStart: 2200, moveX: 20, moveY: 28, movePeriod: 3900, movePhase: 0, wasColliding: false },
        { x: 635, y: 300, radius: 12, period: 9000, activeDuration: 1800, activeStart: 4500, moveX: 22, moveY: 34, movePeriod: 4300, movePhase: 2, wasColliding: false },
        { x: 520, y: 412, radius: 12, period: 9000, activeDuration: 1800, activeStart: 6800, moveX: 20, moveY: 28, movePeriod: 3700, movePhase: 4, wasColliding: false }
      ];
      const networkNodes = [
        [38, 155], [98, 183], [155, 203], [70, 290], [152, 330], [220, 162],
        [245, 254], [202, 390], [303, 121], [346, 192], [367, 445], [443, 126],
        [420, 246], [450, 420], [553, 118], [607, 180], [650, 268], [617, 400],
        [708, 145], [740, 326], [830, 113], [904, 190], [875, 316], [918, 436],
        [786, 476], [680, 500], [510, 500], [280, 500]
      ];
      const networkEdges = [
        [0, 1], [1, 2], [0, 3], [3, 4], [4, 7], [2, 5], [5, 6], [6, 4],
        [5, 8], [8, 9], [9, 6], [7, 10], [9, 11], [11, 12], [12, 13],
        [11, 14], [14, 15], [15, 16], [16, 17], [16, 19], [15, 18],
        [18, 19], [18, 20], [20, 21], [21, 22], [22, 23], [23, 24],
        [24, 25], [25, 17], [17, 26], [26, 13], [7, 27], [27, 10], [12, 9]
      ];

      let levelIndex = 0;
      let level;
      let driver;
      let interactionMode = null;
      let lastJointPointerPosition = null;
      let pointerStart = null;
      let graphOffsetStart = null;
      const graphOffset = { x: 0, y: 0 };
      let reachedCheckpoints = 0;
      let tracePoints = [];
      let blueprintSegments = [];
      let accuracyWindow = [];
      let accuracySamples = 0;
      let accurateSamples = 0;
      let livesRemaining = 3;
      let failedAttempt = false;
      let tutorialMoved = false;
      let tutorialAligned = false;
      let tutorialAlignmentDistance = null;
      let hazardClockStart = 0;
      let levelClockStart = 0;
      let sporeInvulnerableUntil = 0;
      let damageFlashUntil = 0;
      let currentSporeState = "";
      let currentEmpState = "";
      let won = false;
      let gameStarted = false;
      let gameState = "menu";
      let frozenAt = 0;
      let soundEnabled = true;
      let audioContext = null;
      let masterGain = null;
      let musicGain = null;
      let ambientSource = null;
      let particles = [];
      let lastTime = 0;

      function createAmbientTrack(context) {
        const duration = 12;
        const sampleRate = context.sampleRate;
        const buffer = context.createBuffer(1, Math.ceil(sampleRate * duration), sampleRate);
        const samples = buffer.getChannelData(0);
        const notes = [261.63, 349.23, 392, 523.25, 392, 349.23, 293.66, 349.23, 261.63, 293.66, 349.23, 392, 349.23, 293.66, 220, 261.63];

        for (let i = 0; i < samples.length; i++) {
          const time = i / sampleRate;
          const noteTime = time % .75;
          const frequency = notes[Math.floor(time / .75) % notes.length];
          const envelope = Math.min(1, noteTime / .08) * Math.exp(-noteTime * 1.15);
          const melody = (Math.sin(2 * Math.PI * frequency * noteTime)
            + .18 * Math.sin(4 * Math.PI * frequency * noteTime)) * envelope * .1;
          const pad = .045 * Math.sin(2 * Math.PI * 110 * time)
            + .022 * Math.sin(2 * Math.PI * 165 * time);
          samples[i] = (melody + pad) * .55;
        }
        return buffer;
      }

      function reportAudioError(error) {
        console.error("Audio playback failed.", error);
        soundEnabled = false;
        soundButton.disabled = true;
        soundButton.textContent = "Sound unavailable";
        soundButton.setAttribute("aria-label", "Sound unavailable");
        soundButton.setAttribute("aria-pressed", "false");
      }

      function initializeAudio() {
        if (audioContext) return true;
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextConstructor) {
          soundButton.disabled = true;
          soundButton.textContent = "Sound unavailable";
          soundButton.setAttribute("aria-label", "Sound unavailable");
          soundButton.setAttribute("aria-pressed", "false");
          return false;
        }

        try {
          audioContext = new AudioContextConstructor();
        } catch (error) {
          reportAudioError(error);
          return false;
        }

        masterGain = audioContext.createGain();
        masterGain.gain.value = soundEnabled ? .65 : 0;
        masterGain.connect(audioContext.destination);
        musicGain = audioContext.createGain();
        musicGain.gain.value = .45;
        musicGain.connect(masterGain);
        ambientSource = audioContext.createBufferSource();
        ambientSource.buffer = createAmbientTrack(audioContext);
        ambientSource.loop = true;
        ambientSource.connect(musicGain);
        ambientSource.start();
        return true;
      }

      function resumeAudio() {
        if (!soundEnabled || !gameStarted || gameState !== "playing" || !initializeAudio()) return;
        if (audioContext.state === "suspended") audioContext.resume().catch(reportAudioError);
      }

      function suspendAudio() {
        if (audioContext && audioContext.state === "running") {
          audioContext.suspend().catch(reportAudioError);
        }
      }

      function updateSoundButton() {
        soundButton.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
        soundButton.setAttribute("aria-label", soundEnabled ? "Sound on" : "Sound off");
        soundButton.setAttribute("aria-pressed", String(soundEnabled));
      }

      function updatePauseButton() {
        const label = gameState === "paused" ? "Resume" : "Pause";
        pauseButton.textContent = label;
        pauseButton.setAttribute("aria-label", `${label} game`);
      }

      function playCollisionSound() {
        if (!soundEnabled || !initializeAudio()) return;
        const play = () => {
          if (!soundEnabled || audioContext.state !== "running") return;
          const now = audioContext.currentTime;
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(420, now);
          oscillator.frequency.exponentialRampToValueAtTime(115, now + .24);
          gain.gain.setValueAtTime(.0001, now);
          gain.gain.exponentialRampToValueAtTime(.24, now + .025);
          gain.gain.exponentialRampToValueAtTime(.0001, now + .27);
          oscillator.connect(gain);
          gain.connect(masterGain);
          oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
          };
          oscillator.start(now);
          oscillator.stop(now + .28);
        };

        if (audioContext.state === "suspended") {
          audioContext.resume().then(play).catch(reportAudioError);
        } else {
          play();
        }
      }

      function patternPoint(progress) {
        const angle = progress * Math.PI * 2;
        let x;
        let y;
        if (level.shape === "loop") {
          x = 72 * Math.cos(angle);
          y = 72 * Math.sin(angle);
        } else if (level.shape === "figure-eight") {
          x = 78 * Math.sin(angle);
          y = 48 * Math.sin(angle * 2);
        } else if (level.shape === "complex-eight") {
          x = 82 * Math.sin(angle) + 22 * Math.sin(angle * 3);
          y = 58 * Math.sin(angle * 2) + 12 * Math.sin(angle * 4);
        } else {
          const radius = 51 + 19 * Math.cos(angle * 5);
          x = radius * Math.cos(angle);
          y = radius * Math.sin(angle);
        }
        return { x: patternCenter.x + x, y: patternCenter.y + y };
      }

      function tracerPosition() {
        return {
          x: pivot.x + (driver.x - pivot.x) * pantographScale,
          y: pivot.y + (driver.y - pivot.y) * pantographScale
        };
      }

      function driverPositionForTracer(point) {
        return {
          x: pivot.x + (point.x - pivot.x) / pantographScale,
          y: pivot.y + (point.y - pivot.y) / pantographScale
        };
      }

      function startLevel(index, preservePan) {
        const nextLevelIndex = index % levels.length;
        if (level && nextLevelIndex !== levelIndex) livesRemaining = 3;
        levelIndex = nextLevelIndex;
        level = levels[levelIndex];
        checkpointCount = level.checkpoints;
        if (gameStarted) {
          levelClockStart = performance.now();
          gameState = "playing";
          frozenAt = 0;
          stateScreen.hidden = true;
          stage.inert = false;
          hud.inert = false;
          updatePauseButton();
        }
        blueprintSegments = [];
        for (let i = 0; i < blueprintSegmentCount; i++) {
          blueprintSegments.push([
            patternPoint(i / blueprintSegmentCount),
            patternPoint((i + 1) / blueprintSegmentCount)
          ]);
        }
        patternName.textContent = `${level.name} · wall blueprint`;
        miniature.setAttribute("aria-label", `Miniature blueprint of the ${level.name} wall target with traced checkpoint progress.`);
        driver = driverPositionForTracer(patternPoint(0));
        interactionMode = null;
        if (!preservePan) {
          graphOffset.x = 0;
          graphOffset.y = 0;
        }
        reachedCheckpoints = 0;
        tracePoints = [patternPoint(0)];
        accuracyWindow = [];
        accuracySamples = 0;
        accurateSamples = 0;
        failedAttempt = false;
        lastJointPointerPosition = null;
        tutorialMoved = false;
        tutorialAligned = false;
        tutorialAlignmentDistance = null;
        won = false;
        particles = [];
        sporeInvulnerableUntil = 0;
        damageFlashUntil = 0;
        spores.forEach(spore => { spore.wasColliding = false; });
        currentSporeState = "";
        canvas.classList.remove("is-dragging");
        badge.textContent = `Chapter ${String(levelIndex + 1).padStart(2, "0")}`;
        statusTitle.textContent = "Ready to trace";
        statusText.textContent = `0 / ${checkpointCount} nodes · ${level.hint}`;
        updateProgressDisplay();
        updateAccuracyDisplay(null);
        updateLivesDisplay();
        updateTutorialDisplay(null);
        updateSporeStatus(gameStarted ? performance.now() : hazardClockStart);
        updateEmpStatus(gameStarted ? performance.now() : levelClockStart);
        nextButton.disabled = true;
        nextButton.hidden = levelIndex === levels.length - 1;
        if (gameStarted) resumeAudio();
      }

      function showStateScreen(mode, accuracy) {
        const nextChapter = String(levelIndex + 2).padStart(2, "0");
        const screens = {
          paused: {
            emblem: "Ⅱ",
            kicker: "GROVE PAUSED",
            title: "The grove can wait",
            text: "Your trace, spores, and EMP cycle are paused.",
            primary: "Resume",
            secondary: "Restart chapter",
            tertiary: "Return to field guide",
            hint: "Press P or Escape to resume."
          },
          "level-clear": {
            emblem: "✦",
            kicker: "CHAPTER VERIFIED",
            title: `Chapter ${String(levelIndex + 1).padStart(2, "0")} complete`,
            text: `${level.name} traced at ${accuracy}% accuracy. The next grove is ready.`,
            primary: `Continue to Chapter ${nextChapter}`,
            secondary: "Replay chapter",
            tertiary: "Return to field guide",
            hint: "Your progress is ready to continue."
          },
          victory: {
            emblem: "✺",
            kicker: "THE GROVE IS THRIVING",
            title: "A living masterpiece",
            text: "All three chapters are complete. The pantograph has restored the fungal grove.",
            primary: "Play again",
            secondary: "Return to field guide",
            hint: "Start a new run whenever you are ready."
          },
          "game-over": {
            emblem: "✧",
            kicker: "THE TRAIL FADES",
            title: "Game over",
            text: `${level.name} has overwhelmed the pantograph. Restart this chapter to try again.`,
            primary: "Restart chapter",
            secondary: "Return to field guide",
            hint: "Your next attempt begins with three hearts."
          }
        };
        const screen = screens[mode];
        if (!screen) return;
        gameState = mode;
        frozenAt = performance.now();
        interactionMode = null;
        lastJointPointerPosition = null;
        canvas.classList.remove("is-dragging");
        stateEmblem.textContent = screen.emblem;
        stateKicker.textContent = screen.kicker;
        stateTitle.textContent = screen.title;
        stateText.textContent = screen.text;
        statePrimary.textContent = screen.primary;
        stateSecondary.textContent = screen.secondary;
        stateTertiary.textContent = screen.tertiary || "";
        stateSecondary.hidden = !screen.secondary;
        stateTertiary.hidden = !screen.tertiary;
        stateHint.textContent = screen.hint;
        stateScreen.hidden = false;
        stage.inert = true;
        hud.inert = true;
        updatePauseButton();
        suspendAudio();
        statePrimary.focus({ preventScroll: true });
      }

      function pauseGame() {
        if (gameState === "playing") showStateScreen("paused");
      }

      function resumeGame() {
        if (gameState !== "paused") return;
        const now = performance.now();
        const pauseDuration = now - frozenAt;
        hazardClockStart += pauseDuration;
        levelClockStart += pauseDuration;
        if (sporeInvulnerableUntil) sporeInvulnerableUntil += pauseDuration;
        if (damageFlashUntil > frozenAt) damageFlashUntil += pauseDuration;
        frozenAt = 0;
        gameState = "playing";
        stateScreen.hidden = true;
        stage.inert = false;
        hud.inert = false;
        lastTime = now;
        updatePauseButton();
        resumeAudio();
        canvas.focus({ preventScroll: true });
      }

      function restartCurrentLevel() {
        livesRemaining = 3;
        startLevel(levelIndex);
        canvas.focus({ preventScroll: true });
      }

      function returnToMainMenu() {
        suspendAudio();
        gameStarted = false;
        gameState = "menu";
        frozenAt = 0;
        livesRemaining = 3;
        stateScreen.hidden = true;
        mainMenu.hidden = false;
        gameCard.classList.add("menu-open");
        stage.inert = true;
        hud.inert = true;
        startLevel(0);
        startButton.focus({ preventScroll: true });
      }

      function startNewGame() {
        gameStarted = true;
        gameState = "playing";
        livesRemaining = 3;
        hazardClockStart = performance.now();
        levelClockStart = hazardClockStart;
        spores.forEach(spore => { spore.wasColliding = false; });
        sporeInvulnerableUntil = 0;
        mainMenu.hidden = true;
        gameCard.classList.remove("menu-open");
        stage.inert = false;
        hud.inert = false;
        startLevel(0);
        canvas.focus({ preventScroll: true });
      }

      function handleStatePrimary() {
        if (gameState === "paused") resumeGame();
        else if (gameState === "level-clear") startLevel(levelIndex + 1);
        else if (gameState === "victory") startNewGame();
        else if (gameState === "game-over") restartCurrentLevel();
      }

      function handleStateSecondary() {
        if (gameState === "paused" || gameState === "level-clear") restartCurrentLevel();
        else if (gameState === "victory" || gameState === "game-over") returnToMainMenu();
      }

      function toWorld(event) {
        const bounds = canvas.getBoundingClientRect();
        return {
          x: (event.clientX - bounds.left) * W / bounds.width,
          y: (event.clientY - bounds.top) * H / bounds.height
        };
      }

      function toGraphWorld(point) {
        return { x: point.x - graphOffset.x, y: point.y - graphOffset.y };
      }

      function clampDriver() {
        driver.x = Math.max(110, Math.min(560, driver.x));
        driver.y = Math.max(75, Math.min(525, driver.y));
      }

      function moveJoint(joint, dx, dy) {
        const previous = tracerPosition();
        if (joint === "driver") {
          driver.x += dx;
          driver.y += dy;
        } else {
          const tracer = tracerPosition();
          driver = driverPositionForTracer({ x: tracer.x + dx, y: tracer.y + dy });
        }
        clampDriver();
        traceSegment(previous, tracerPosition());
      }

      function distanceToSegment(point, start, end) {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const lengthSquared = dx * dx + dy * dy;
        const progress = lengthSquared === 0
          ? 0
          : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
        return Math.hypot(point.x - (start.x + progress * dx), point.y - (start.y + progress * dy));
      }

      function nearestBlueprintDistance(point) {
        let nearest = Infinity;
        for (const segment of blueprintSegments) {
          nearest = Math.min(nearest, distanceToSegment(point, segment[0], segment[1]));
        }
        return nearest;
      }

      function currentAccuracy() {
        return accuracySamples === 0 ? 0 : Math.round(accurateSamples * 100 / accuracySamples);
      }

      function updateProgressDisplay() {
        progressValue.textContent = `${reachedCheckpoints} / ${checkpointCount}`;
        progressFill.style.width = `${reachedCheckpoints * 100 / checkpointCount}%`;
        progressTrack.setAttribute("aria-valuemax", checkpointCount);
        progressTrack.setAttribute("aria-valuenow", reachedCheckpoints);
      }

      function updateLivesDisplay() {
        livesDisplay.setAttribute("aria-label", `${livesRemaining} of 3 hearts remaining`);
        Array.from(livesDisplay.children).forEach((heart, index) => {
          heart.classList.toggle("is-lost", index >= livesRemaining);
        });
      }

      function isSporeActive(spore, time) {
        const elapsed = Math.max(0, time - hazardClockStart);
        return (elapsed - spore.activeStart + spore.period) % spore.period < spore.activeDuration;
      }

      function sporePosition(spore, time) {
        if (levelIndex !== 1) return { x: spore.x, y: spore.y };
        const elapsed = Math.max(0, time - hazardClockStart);
        const angle = elapsed * Math.PI * 2 / spore.movePeriod + spore.movePhase;
        return {
          x: spore.x + Math.cos(angle) * spore.moveX,
          y: spore.y + Math.sin(angle) * spore.moveY
        };
      }

      function empPhase(time) {
        if (!gameStarted || levelIndex !== 1) return "quiet";
        const cycle = Math.max(0, time - levelClockStart) % empPeriod;
        if (cycle >= empPulseStart && cycle < empPulseStart + empActiveDuration) return "active";
        if (cycle >= empPulseStart - empWarningDuration && cycle < empPulseStart) return "warning";
        return "quiet";
      }

      function updateEmpStatus(time) {
        const isChapterTwo = levelIndex === 1;
        empStatus.hidden = !isChapterTwo;
        if (!isChapterTwo) {
          currentEmpState = "";
          return;
        }
        const state = empPhase(time);
        if (state === currentEmpState) return;
        currentEmpState = state;
        empStatus.classList.toggle("is-warning", state === "warning");
        empStatus.classList.toggle("is-active", state === "active");
        empStatusText.textContent = state === "active"
          ? "EMP pulse active · joint controls reversed"
          : state === "warning"
            ? "EMP warning · joint reversal soon"
            : "EMP quiet · watch for the warning";
      }

      function updateSporeStatus(time) {
        const activeCount = spores.filter(spore => isSporeActive(spore, time)).length;
        const state = activeCount === 0 ? "dormant" : `${activeCount} active`;
        if (state === currentSporeState) return;
        currentSporeState = state;
        sporeStatus.classList.toggle("is-active", activeCount > 0);
        sporeStatusText.textContent = activeCount === 0
          ? "Spore field dormant · safe to pass"
          : `${activeCount} spore${activeCount === 1 ? "" : "s"} active · avoid the pink glow`;
      }

      function damageFromSpore(time) {
        sporeInvulnerableUntil = time + 900;
        damageFlashUntil = time + 420;
        livesRemaining = Math.max(0, livesRemaining - 1);
        updateLivesDisplay();
        if (livesRemaining === 0) {
          const chapterName = level.name;
          livesRemaining = 3;
          startLevel(levelIndex, true);
          statusTitle.textContent = "Spore impact · chapter restarted";
          statusText.textContent = `Spore damage spent all hearts. ${chapterName} reset with three hearts.`;
          return true;
        }
        statusTitle.textContent = "Spore collision!";
        statusText.textContent = `An awakened spore struck the tracer. ${livesRemaining} ${livesRemaining === 1 ? "heart remains" : "hearts remain"}; move clear of the glow.`;
        return false;
      }

      function checkSporeCollisions(time, start, end) {
        const tracer = tracerPosition();
        for (const spore of spores) {
          const position = sporePosition(spore, time);
          const distance = start && end
            ? distanceToSegment(position, start, end)
            : Math.hypot(tracer.x - position.x, tracer.y - position.y);
          const colliding = isSporeActive(spore, time) && distance <= sporeCollisionRadius;
          if (colliding && !spore.wasColliding) {
            spore.wasColliding = true;
            if (time >= sporeInvulnerableUntil) {
              return damageFromSpore(time) ? "reset" : "hit";
            }
          } else {
            spore.wasColliding = colliding;
          }
        }
        return null;
      }

      function updateTutorialDisplay(currentDistance) {
        if (currentDistance !== undefined) tutorialAlignmentDistance = currentDistance;
        const tutorialActive = levelIndex === 0;
        tutorialGuide.hidden = !tutorialActive;
        stageHint.textContent = tutorialActive
          ? won ? "TUTORIAL CLEAR · Pantograph aligned and blueprint verified." : "TUTORIAL ROOM · Drag DRIVER; avoid the waking spores."
          : levelIndex === 1
            ? "CHAPTER 02 · Moving spores and EMP pulses can disrupt tracing."
            : "Drag a joint · avoid glowing spores and follow the cyan trail";
        if (!tutorialActive) return;

        if (tutorialAlignmentDistance !== null && tutorialAlignmentDistance <= accuracyTolerance) {
          tutorialAligned = true;
        }
        const step = won ? 3 : !tutorialMoved ? 0 : !tutorialAligned ? 1 : 2;
        const steps = [
          ["Move the pantograph", "Drag green DRIVER or cyan TRACER; arrows move the driver, Shift + arrows move the tracer."],
          ["Check the alignment", `Keep the cyan tracer within ${accuracyTolerance} units of the gold blueprint.`],
          ["Trace the challenge", `Reach all ${checkpointCount} nodes at least ${requiredAccuracy}% accuracy; avoid active spores.`]
        ];

        tutorialStepNumber.textContent = won ? "03 / 03" : `${String(step + 1).padStart(2, "0")} / 03`;
        tutorialStepTitle.textContent = won ? "Tutorial room cleared" : steps[step][0];
        tutorialStepText.textContent = won
          ? "Pantograph aligned, all nodes traced, and accuracy verified. Continue to the next chapter."
          : steps[step][1];
        Array.from(tutorialStepTrack.children).forEach((bar, index) => {
          bar.classList.toggle("is-complete", won || index < step);
          bar.classList.toggle("is-current", !won && index === step);
        });

        tutorialAlignmentStatus.classList.toggle("is-aligned", tutorialAlignmentDistance !== null && tutorialAlignmentDistance <= accuracyTolerance);
        tutorialAlignmentStatus.classList.toggle("is-off-guide", tutorialAlignmentDistance !== null && tutorialAlignmentDistance > accuracyTolerance);
        tutorialAlignmentStatus.textContent = tutorialAlignmentDistance === null
          ? "Alignment · move the tracer along the guide to check"
          : tutorialAlignmentDistance <= accuracyTolerance
            ? "Alignment · on guide"
            : `Alignment · off guide by ${Math.round(tutorialAlignmentDistance)} units`;
      }

      function updateAccuracyDisplay(currentDistance) {
        const hasSamples = accuracySamples > 0;
        const accuracy = currentAccuracy();
        accuracyValue.textContent = hasSamples ? `${accuracy}%` : "—";
        accuracyFill.style.width = `${hasSamples ? accuracy : 0}%`;
        accuracyTrack.setAttribute("aria-valuenow", hasSamples ? accuracy : 0);
        accuracyMeter.classList.toggle("is-off-guide", currentDistance !== null && currentDistance > accuracyTolerance);
        accuracyMeter.classList.toggle("is-verified", hasSamples && accuracy >= requiredAccuracy);

        if (!hasSamples) {
          accuracyHint.textContent = `Stay within ${accuracyTolerance} units · ${requiredAccuracy}% recent match verifies.`;
        } else if (currentDistance !== null && currentDistance > accuracyTolerance) {
          accuracyHint.textContent = `Off guide by ${Math.round(currentDistance)} units · steer back to the cyan line.`;
        } else {
          accuracyHint.textContent = `Recent trace: ${accuracy}% within corridor · ${requiredAccuracy}% required to verify.`;
        }
      }

      function measureAccuracy(start, end) {
        const distance = Math.hypot(end.x - start.x, end.y - start.y);
        const steps = Math.max(1, Math.ceil(distance / 5));
        let endDistance = 0;
        for (let i = 1; i <= steps; i++) {
          const progress = i / steps;
          const point = {
            x: start.x + (end.x - start.x) * progress,
            y: start.y + (end.y - start.y) * progress
          };
          endDistance = nearestBlueprintDistance(point);
          const withinBlueprint = endDistance <= accuracyTolerance;
          accuracyWindow.push(withinBlueprint);
          accuracySamples++;
          if (withinBlueprint) accurateSamples++;
          if (accuracyWindow.length > accuracyWindowSize) {
            if (accuracyWindow.shift()) accurateSamples--;
            accuracySamples--;
          }
        }
        updateAccuracyDisplay(endDistance);
        updateTutorialDisplay(endDistance);
        return endDistance;
      }

      function traceSegment(start, end) {
        if (Math.hypot(end.x - start.x, end.y - start.y) < .5) return;
        const sporeImpact = checkSporeCollisions(performance.now(), start, end);
        if (sporeImpact === "reset") return;
        if (levelIndex === 0) tutorialMoved = true;
        tracePoints.push(end);
        emitTrail(end);
        if (tracePoints.length > 2400) tracePoints.shift();
        measureAccuracy(start, end);

        while (reachedCheckpoints < checkpointCount) {
          const checkpoint = patternPoint(reachedCheckpoints / checkpointCount);
          if (distanceToSegment(checkpoint, start, end) > 19) break;
          reachedCheckpoints++;
        }
        updateProgressDisplay();

        if (reachedCheckpoints === checkpointCount) {
          const accuracy = currentAccuracy();
          if (accuracy >= requiredAccuracy) {
            won = true;
            interactionMode = null;
            canvas.classList.remove("is-dragging");
            const tracer = tracerPosition();
            burst(tracer.x, tracer.y);
            statusTitle.textContent = "Blueprint verified";
            statusText.textContent = `${level.name} traced with ${accuracy}% accuracy.`;
            accuracyHint.textContent = `${accuracy}% match verified against the blueprint.`;
            updateTutorialDisplay();
            nextButton.disabled = false;
          } else {
            if (!failedAttempt) {
              failedAttempt = true;
              livesRemaining--;
              updateLivesDisplay();
              statusTitle.textContent = "Blueprint mismatch";
            }
            if (livesRemaining === 0) {
              livesRemaining = 3;
              startLevel(levelIndex, true);
              statusTitle.textContent = "Chapter restarted";
              statusText.textContent = `All hearts spent · ${level.name} reset with three hearts.`;
              return;
            }
            statusText.textContent = `All nodes touched · ${accuracy}% accuracy. One heart spent · ${livesRemaining} ${livesRemaining === 1 ? "heart" : "hearts"} remain. Trace closer or restart to retry.`;
          }
          if (sporeImpact === "hit" && !won) {
            statusTitle.textContent = "Spore collision!";
            statusText.textContent = `An awakened spore struck the tracer. ${livesRemaining} ${livesRemaining === 1 ? "heart remains" : "hearts remain"}; move clear of the glow.`;
          }
          return;
        }

        statusText.textContent = `${reachedCheckpoints} / ${checkpointCount} nodes · ${level.hint}`;
        if (sporeImpact === "hit") {
          statusTitle.textContent = "Spore collision!";
          statusText.textContent = `An awakened spore struck the tracer. ${livesRemaining} ${livesRemaining === 1 ? "heart remains" : "hearts remain"}; move clear of the glow.`;
        }
      }

      canvas.addEventListener("pointerdown", event => {
        if (!gameStarted || won) return;
        const pointerPosition = toWorld(event);
        const graphPosition = toGraphWorld(pointerPosition);
        const tracer = tracerPosition();
        const driverDistance = Math.hypot(graphPosition.x - driver.x, graphPosition.y - driver.y);
        const tracerDistance = Math.hypot(graphPosition.x - tracer.x, graphPosition.y - tracer.y);
        if (driverDistance < 38) {
          interactionMode = "driver";
          statusTitle.textContent = "Moving driver joint";
        } else if (tracerDistance < 34) {
          interactionMode = "tracer";
          statusTitle.textContent = "Moving tracer joint";
        } else {
          interactionMode = "pan";
          pointerStart = pointerPosition;
          graphOffsetStart = { x: graphOffset.x, y: graphOffset.y };
          statusTitle.textContent = "Moving network";
        }
        lastJointPointerPosition = interactionMode === "pan" ? null : graphPosition;
        canvas.classList.add("is-dragging");
        canvas.setPointerCapture(event.pointerId);
      });

      canvas.addEventListener("pointermove", event => {
        if (!interactionMode) return;
        const pointerPosition = toWorld(event);
        if (interactionMode === "pan") {
          graphOffset.x = Math.max(-120, Math.min(120, graphOffsetStart.x + pointerPosition.x - pointerStart.x));
          graphOffset.y = Math.max(-70, Math.min(70, graphOffsetStart.y + pointerPosition.y - pointerStart.y));
          return;
        }
        const previous = tracerPosition();
        const graphPosition = toGraphWorld(pointerPosition);
        const pointerDelta = {
          x: graphPosition.x - lastJointPointerPosition.x,
          y: graphPosition.y - lastJointPointerPosition.y
        };
        lastJointPointerPosition = graphPosition;
        const controlDirection = empPhase(performance.now()) === "active" ? -1 : 1;
        if (interactionMode === "driver") {
          driver.x += pointerDelta.x * controlDirection;
          driver.y += pointerDelta.y * controlDirection;
        } else {
          driver = driverPositionForTracer({
            x: previous.x + pointerDelta.x * controlDirection,
            y: previous.y + pointerDelta.y * controlDirection
          });
        }
        clampDriver();
        traceSegment(previous, tracerPosition());
      });

      function stopInteraction() {
        if (!interactionMode) return;
        const previousMode = interactionMode;
        interactionMode = null;
        lastJointPointerPosition = null;
        canvas.classList.remove("is-dragging");
        if (!won) {
          statusTitle.textContent = previousMode === "pan"
            ? "Network repositioned"
            : reachedCheckpoints === checkpointCount ? "Refine the blueprint match" : "Trace paused";
        }
      }

      canvas.addEventListener("pointerup", stopInteraction);
      canvas.addEventListener("pointercancel", stopInteraction);
      canvas.addEventListener("lostpointercapture", stopInteraction);
      canvas.addEventListener("keydown", event => {
        if (!gameStarted || won) return;
        const key = event.key.toLowerCase();
        const directions = {
          arrowleft: [-1, 0],
          arrowright: [1, 0],
          arrowup: [0, -1],
          arrowdown: [0, 1]
        };
        if (directions[key]) {
          event.preventDefault();
          const direction = directions[key];
          const step = event.altKey ? 12 : 4;
          const joint = event.shiftKey ? "tracer" : "driver";
          const controlDirection = empPhase(performance.now()) === "active" ? -1 : 1;
          moveJoint(joint, direction[0] * step * controlDirection, direction[1] * step * controlDirection);
          if (!won && reachedCheckpoints < checkpointCount) {
            statusTitle.textContent = controlDirection < 0
              ? "EMP pulse · joint controls reversed"
              : `${joint === "driver" ? "Driver" : "Tracer"} joint moved`;
          }
          return;
        }

        const panDirections = { a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
        if (panDirections[key]) {
          event.preventDefault();
          const direction = panDirections[key];
          const step = event.shiftKey ? 20 : 8;
          graphOffset.x = Math.max(-120, Math.min(120, graphOffset.x + direction[0] * step));
          graphOffset.y = Math.max(-70, Math.min(70, graphOffset.y + direction[1] * step));
          statusTitle.textContent = "Network repositioned";
        }
      });

      resetButton.addEventListener("click", () => startLevel(levelIndex));
      mainMenu.addEventListener("keydown", event => {
        if (event.key === "Tab") {
          event.preventDefault();
          startButton.focus();
        }
      });
      startButton.addEventListener("click", () => {
        gameStarted = true;
        hazardClockStart = performance.now();
        levelClockStart = hazardClockStart;
        spores.forEach(spore => { spore.wasColliding = false; });
        sporeInvulnerableUntil = 0;
        updateSporeStatus(hazardClockStart);
        updateEmpStatus(levelClockStart);
        mainMenu.hidden = true;
        gameCard.classList.remove("menu-open");
        stage.inert = false;
        hud.inert = false;
        canvas.focus({ preventScroll: true });
      });
      nextButton.addEventListener("click", () => {
        if (won) startLevel(levelIndex + 1);
      });
      scaleRange.addEventListener("input", () => {
        pantographScale = Number(scaleRange.value) / 100;
        scaleOutput.textContent = `${pantographScale.toFixed(2)}×`;
        startLevel(levelIndex, true);
        statusTitle.textContent = "Scale adjusted";
        statusText.textContent = `Trace reset at ${pantographScale.toFixed(2)}×. The miniature updates with each joint movement.`;
      });

      function burst(x, y) {
        for (let i = 0; i < 32; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.2 + Math.random() * 4;
          particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: .65 + Math.random() * .5,
            color: "#68f2ff",
            size: 2 + Math.random() * 1.5
          });
        }
      }

      function emitTrail(point) {
        if (particles.length >= 180) return;
        for (let i = 0; i < 2 && particles.length < 180; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = .15 + Math.random() * .55;
          particles.push({
            x: point.x + (Math.random() - .5) * 4,
            y: point.y + (Math.random() - .5) * 4,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: .22 + Math.random() * .28,
            color: "#69efff",
            size: .8 + Math.random() * 1.5
          });
        }
      }

      function update(dt) {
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

      function drawHyphaeNetwork(time) {
        ctx.save();
        ctx.globalAlpha = .32;
        ctx.lineCap = "round";
        for (let i = 0; i < networkEdges.length; i++) {
          const edge = networkEdges[i];
          const start = networkNodes[edge[0]];
          const end = networkNodes[edge[1]];
          const bend = (i % 3 - 1) * 10;
          ctx.beginPath();
          ctx.moveTo(start[0], start[1]);
          ctx.quadraticCurveTo((start[0] + end[0]) / 2 + bend, (start[1] + end[1]) / 2 - bend, end[0], end[1]);
          ctx.strokeStyle = "rgba(126, 187, 153, .52)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        for (let i = 0; i < networkNodes.length; i++) {
          const node = networkNodes[i];
          const pulse = 1 + Math.sin(time * .0015 + i) * .22;
          ctx.beginPath();
          ctx.arc(node[0], node[1], (i % 4 === 0 ? 3.2 : 2) * pulse, 0, Math.PI * 2);
          ctx.fillStyle = i % 4 === 0 ? "rgba(176, 222, 169, .75)" : "rgba(123, 194, 157, .68)";
          ctx.fill();
        }
        ctx.restore();
      }

      function drawTarget(time) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const point = patternPoint(i / 160);
          if (i === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        }
        ctx.closePath();
        ctx.shadowColor = "#f4c96b";
        ctx.shadowBlur = 12;
        ctx.strokeStyle = "rgba(244, 201, 107, .54)";
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;

        for (let i = 0; i < checkpointCount; i++) {
          const point = patternPoint(i / checkpointCount);
          const complete = i < reachedCheckpoints;
          const active = i === reachedCheckpoints && !won;
          const pulse = active ? 1 + Math.sin(time * .006) * .18 : 1;
          ctx.beginPath();
          ctx.arc(point.x, point.y, (active ? 7 : complete ? 4.5 : 3) * pulse, 0, Math.PI * 2);
          ctx.fillStyle = complete ? "#a9d681" : active ? "#ffe39b" : "rgba(244, 201, 107, .52)";
          ctx.fill();
          if (active) {
            ctx.beginPath();
            ctx.arc(point.x, point.y, 12 * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(244, 201, 107, .72)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      function drawSpores(time) {
        spores.forEach((spore, index) => {
          const active = isSporeActive(spore, time);
          const position = sporePosition(spore, time);
          const pulse = .9 + (Math.sin(time * .006 + index * 2) + 1) * .05;
          ctx.save();
          ctx.beginPath();
          ctx.arc(position.x, position.y, sporeCollisionRadius, 0, Math.PI * 2);
          ctx.fillStyle = active ? "rgba(255, 111, 174, .12)" : "rgba(180, 168, 196, .035)";
          ctx.fill();
          ctx.setLineDash(active ? [] : [3, 5]);
          ctx.strokeStyle = active ? "rgba(255, 139, 191, .78)" : "rgba(180, 168, 196, .38)";
          ctx.lineWidth = active ? 1.5 : 1;
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.moveTo(position.x, position.y + spore.radius * .55);
          ctx.lineTo(position.x, position.y + spore.radius + 7);
          ctx.strokeStyle = active ? "rgba(255, 160, 202, .9)" : "rgba(183, 166, 191, .5)";
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.shadowColor = active ? "#ff6fae" : "#a28db4";
          ctx.shadowBlur = active ? 22 : 5;
          ctx.beginPath();
          ctx.arc(position.x, position.y, spore.radius * (active ? pulse + .15 : pulse), 0, Math.PI * 2);
          ctx.fillStyle = active ? "#ff78b5" : "#766c86";
          ctx.fill();
          ctx.shadowBlur = 0;
          for (let seed = 0; seed < 3; seed++) {
            const angle = seed * Math.PI * 2 / 3 + time * .0004;
            ctx.beginPath();
            ctx.arc(
              position.x + Math.cos(angle) * (spore.radius + 4),
              position.y + Math.sin(angle) * (spore.radius + 4),
              1.8,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = active ? "rgba(255, 205, 223, .95)" : "rgba(191, 176, 204, .64)";
            ctx.fill();
          }
          ctx.fillStyle = active ? "rgba(255, 196, 220, .96)" : "rgba(193, 184, 204, .72)";
          ctx.font = "700 8px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(active ? "ACTIVE SPORE" : "DORMANT SPORE", position.x, position.y + spore.radius + 19);
          ctx.restore();
        });
      }

      function drawEmpPulse(time) {
        const phase = empPhase(time);
        if (phase === "quiet") return;
        const cycle = Math.max(0, time - levelClockStart) % empPeriod;
        const pulseProgress = phase === "active"
          ? (cycle - empPulseStart) / empActiveDuration
          : 0;
        ctx.save();
        ctx.fillStyle = phase === "active" ? "rgba(77, 151, 255, .055)" : "rgba(244, 201, 107, .025)";
        ctx.fillRect(0, 0, W, H);
        ctx.lineWidth = phase === "active" ? 2 : 1;
        for (let ring = 0; ring < 3; ring++) {
          const progress = phase === "active" ? (pulseProgress + ring / 3) % 1 : .45 + ring * .025;
          const radius = phase === "active" ? 90 + progress * 520 : 210 + ring * 18;
          const opacity = phase === "active" ? .32 * (1 - progress) : .16;
          ctx.beginPath();
          ctx.arc(pivot.x, pivot.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = phase === "active"
            ? `rgba(108, 190, 255, ${opacity})`
            : `rgba(244, 201, 107, ${opacity})`;
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawTrace() {
        if (tracePoints.length < 2) return;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tracePoints[0].x, tracePoints[0].y);
        for (let i = 1; i < tracePoints.length; i++) {
          const current = tracePoints[i];
          const next = tracePoints[i + 1];
          if (next) {
            ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2);
          } else {
            ctx.lineTo(current.x, current.y);
          }
        }
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "#21dcf5";
        ctx.shadowBlur = 22;
        ctx.strokeStyle = "rgba(62, 227, 247, .48)";
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.shadowBlur = 11;
        ctx.strokeStyle = "rgba(89, 237, 250, .96)";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.shadowBlur = 4;
        ctx.strokeStyle = "rgba(220, 255, 255, .76)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      function drawLink(start, end, color, width) {
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        line(start.x, start.y, end.x, end.y, color, width);
        ctx.restore();
      }

      function drawJoint(point, radius, color, label, time) {
        const selected = (label === "DRIVER" && interactionMode === "driver")
          || (label === "TRACER" && interactionMode === "tracer");
        const pulse = selected ? 1 + Math.sin(time * .012) * .12 : 1;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = label === "TRACER" || label === "DRIVER" ? 21 : 12;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(241, 247, 217, .8)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius * pulse + 4, 0, Math.PI * 2);
        ctx.stroke();
        if (label) {
          ctx.fillStyle = "rgba(237, 242, 217, .82)";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textBaseline = "middle";
          ctx.fillText(label, point.x + radius + 10, point.y);
        }
        ctx.restore();
      }

      function drawPantograph(time) {
        const dx = driver.x - pivot.x;
        const dy = driver.y - pivot.y;
        const length = Math.hypot(dx, dy) || 1;
        const normal = { x: -dy / length, y: dx / length };
        const tracer = tracerPosition();
        const jointA = {
          x: pivot.x + dx * .46 + normal.x * 46,
          y: pivot.y + dy * .46 + normal.y * 46
        };
        const jointB = {
          x: pivot.x + dx * .73 - normal.x * 30,
          y: pivot.y + dy * .73 - normal.y * 30
        };

        drawLink(pivot, driver, "rgba(169, 214, 129, .86)", 5);
        drawLink(pivot, tracer, "rgba(80, 225, 241, .92)", 3.5);
        drawLink(driver, jointA, "rgba(142, 207, 160, .76)", 3);
        drawLink(jointA, tracer, "rgba(142, 207, 160, .76)", 3);
        drawLink(pivot, jointA, "rgba(121, 183, 153, .62)", 2);
        drawLink(jointA, jointB, "rgba(121, 183, 153, .7)", 2.5);
        drawLink(jointB, driver, "rgba(121, 183, 153, .66)", 2);
        drawLink(jointB, tracer, "rgba(121, 183, 153, .66)", 2);

        drawJoint(pivot, 9, "#91bc83", "PIVOT", time);
        drawJoint(jointA, 7, "#7fc8a0", "", time);
        drawJoint(jointB, 6, "#7fc8a0", "", time);
        drawJoint(driver, 12, "#b8e889", "DRIVER", time);
        drawJoint(tracer, 10, "#53e9f4", "TRACER", time);
      }

      function draw(time) {
        const sporeTime = gameStarted ? time : hazardClockStart;
        updateSporeStatus(sporeTime);
        updateEmpStatus(gameStarted ? time : levelClockStart);
        drawBackground(time);
        drawEmpPulse(time);
        ctx.save();
        ctx.translate(graphOffset.x, graphOffset.y);
        drawHyphaeNetwork(time);
        drawSpores(sporeTime);
        drawTarget(time);
        drawTrace();
        drawPantograph(time);
        for (const p of particles) {
          ctx.globalAlpha = Math.min(1, Math.max(0, p.life * 2.5));
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.restore();
        ctx.globalAlpha = 1;
        if (time < damageFlashUntil) {
          const fade = (damageFlashUntil - time) / 420;
          ctx.fillStyle = `rgba(255, 83, 135, ${.12 * fade})`;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.fillStyle = "rgba(237, 242, 217, .55)";
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.fillText(`PANTOGRAPH · ${pantographScale.toFixed(2)}×`, 24, 574);
        ctx.textAlign = "right";
        ctx.fillText(`${String(reachedCheckpoints).padStart(2, "0")} / ${checkpointCount} NODES`, W - 24, 574);
        ctx.textAlign = "left";
        drawMiniature();
      }

      function drawMiniature() {
        const width = miniature.width;
        const height = miniature.height;
        miniatureCtx.clearRect(0, 0, width, height);
        miniatureCtx.fillStyle = "rgba(13, 27, 29, .9)";
        miniatureCtx.fillRect(0, 0, width, height);
        miniatureCtx.strokeStyle = "rgba(169, 214, 129, .08)";
        miniatureCtx.lineWidth = 1;
        for (let x = 18; x < width; x += 18) {
          miniatureCtx.beginPath();
          miniatureCtx.moveTo(x, 0);
          miniatureCtx.lineTo(x, height);
          miniatureCtx.stroke();
        }
        for (let y = 16; y < height; y += 16) {
          miniatureCtx.beginPath();
          miniatureCtx.moveTo(0, y);
          miniatureCtx.lineTo(width, y);
          miniatureCtx.stroke();
        }

        const smallPivot = { x: 65, y: height / 2 };
        const mechanismScale = .075;
        const miniatureDriver = {
          x: smallPivot.x + (driver.x - pivot.x) * mechanismScale,
          y: smallPivot.y + (driver.y - pivot.y) * mechanismScale
        };
        const tracer = tracerPosition();
        const miniatureTracer = {
          x: smallPivot.x + (tracer.x - pivot.x) * mechanismScale,
          y: smallPivot.y + (tracer.y - pivot.y) * mechanismScale
        };
        miniatureCtx.lineCap = "round";
        miniatureCtx.lineWidth = 2;
        miniatureCtx.strokeStyle = "rgba(169, 214, 129, .9)";
        miniatureCtx.beginPath();
        miniatureCtx.moveTo(smallPivot.x, smallPivot.y);
        miniatureCtx.lineTo(miniatureDriver.x, miniatureDriver.y);
        miniatureCtx.stroke();
        miniatureCtx.strokeStyle = "rgba(80, 225, 241, .92)";
        miniatureCtx.beginPath();
        miniatureCtx.moveTo(smallPivot.x, smallPivot.y);
        miniatureCtx.lineTo(miniatureTracer.x, miniatureTracer.y);
        miniatureCtx.stroke();
        miniatureCtx.beginPath();
        miniatureCtx.arc(smallPivot.x, smallPivot.y, 3, 0, Math.PI * 2);
        miniatureCtx.fillStyle = "#91bc83";
        miniatureCtx.fill();
        for (const joint of [
          { point: miniatureDriver, color: "#b8e889" },
          { point: miniatureTracer, color: "#53e9f4" }
        ]) {
          miniatureCtx.beginPath();
          miniatureCtx.arc(joint.point.x, joint.point.y, 3, 0, Math.PI * 2);
          miniatureCtx.fillStyle = joint.color;
          miniatureCtx.fill();
        }

        miniatureCtx.strokeStyle = "rgba(169, 214, 129, .2)";
        miniatureCtx.beginPath();
        miniatureCtx.moveTo(76, 8);
        miniatureCtx.lineTo(76, height - 8);
        miniatureCtx.stroke();

        const blueprintCenter = { x: 128, y: height / 2 };
        const blueprintScale = .43;
        const blueprintPoint = point => ({
          x: blueprintCenter.x + (point.x - patternCenter.x) * blueprintScale,
          y: blueprintCenter.y + (point.y - patternCenter.y) * blueprintScale
        });
        miniatureCtx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const point = blueprintPoint(patternPoint(i / 100));
          if (i === 0) miniatureCtx.moveTo(point.x, point.y);
          else miniatureCtx.lineTo(point.x, point.y);
        }
        miniatureCtx.closePath();
        miniatureCtx.strokeStyle = "rgba(115, 214, 204, .78)";
        miniatureCtx.lineWidth = 1.5;
        miniatureCtx.setLineDash([2, 3]);
        miniatureCtx.stroke();
        miniatureCtx.setLineDash([]);

        if (tracePoints.length > 1) {
          miniatureCtx.beginPath();
          const first = blueprintPoint(tracePoints[0]);
          miniatureCtx.moveTo(first.x, first.y);
          for (let i = 1; i < tracePoints.length; i++) {
            const point = blueprintPoint(tracePoints[i]);
            miniatureCtx.lineTo(point.x, point.y);
          }
          miniatureCtx.strokeStyle = "rgba(75, 222, 243, .98)";
          miniatureCtx.lineWidth = 2;
          miniatureCtx.lineCap = "round";
          miniatureCtx.stroke();
        }

        for (let i = 0; i < checkpointCount; i++) {
          const point = blueprintPoint(patternPoint(i / checkpointCount));
          miniatureCtx.beginPath();
          miniatureCtx.arc(point.x, point.y, i < reachedCheckpoints ? 2 : i === reachedCheckpoints ? 2.8 : 1.2, 0, Math.PI * 2);
          miniatureCtx.fillStyle = i < reachedCheckpoints ? "#a9d681" : i === reachedCheckpoints ? "#ffe39b" : "rgba(115, 214, 204, .65)";
          miniatureCtx.fill();
        }
      }

      function frame(time) {
        const dt = lastTime ? Math.min((time - lastTime) / 1000, .04) : 0;
        lastTime = time;
        if (gameStarted) {
          update(dt);
          if (!won) checkSporeCollisions(time);
        }
        draw(time);
        requestAnimationFrame(frame);
      }

      startLevel(0);
      startButton.focus({ preventScroll: true });
      requestAnimationFrame(frame);
    })();
