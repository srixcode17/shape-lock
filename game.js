(() => {
  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 720;

  const PALETTE = {
    ivory: "#FAF5EB",
    ivoryTint: "#F3EBDD",
    panel: "#FFFDF9",
    panelWell: "#F4EDE0",
    panelBorder: "#E5DAC8",
    panelCharcoalBorder: "rgba(26, 35, 46, 0.24)",
    panelWellBorder: "rgba(26, 35, 46, 0.14)",
    gridLine: "#E3D7C4",
    shadow: "rgba(18, 24, 33, 0.12)",
    shadowStrong: "rgba(15, 21, 30, 0.22)",
    charcoalBase: "#16202B",
    charcoalLight: "#1F2D3C",
    charcoalDeep: "#101720",
    brownDark: "#3E2B1E",
    brownDarkHover: "#513A2A",
    brownMid: "#6D5747",
    brownMuted: "#9A8574",
    coral: {
      base: "#E67A6B",
      light: "#F29D91",
      dark: "#C85F51",
    },
    teal: {
      base: "#5A9B95",
      light: "#7AB7B1",
      dark: "#427D78",
    },
    lavender: {
      base: "#9684B5",
      light: "#B3A4CE",
      dark: "#786698",
    },
    gold: {
      base: "#E5B64C",
      light: "#F2CE75",
      dark: "#C69731",
    },
  };

  const LAYOUT = {
    boardCols: 10,
    boardRows: 16,
    cellSize: 36,
    leftCol: { x: 64, w: 320 },
    centerCol: { x: 440, y: 48, w: 400, h: 624 },
    rightCol: { x: 896, w: 320 },
    pauseBtn: { x: 64, y: 536, w: 320, h: 60 },
    restartBtn: { x: 64, y: 612, w: 320, h: 60 },
  };

  // Level 1 target pattern (5 x 4 at bottom-center)
  const LEVEL1_PATTERN = [
    ["teal", null, null, null, "teal"],
    ["teal", null, null, null, "teal"],
    ["teal", null, "lavender", null, "teal"],
    ["teal", "lavender", "lavender", "lavender", "teal"],
  ];

  // Level 2 dual target patterns (two 4 x 4 zones)
  const LEVEL2_PATTERN_A = [
    [null, null, null, null],
    [null, "gold", "gold", null],
    [null, "gold", "gold", null],
    ["teal", "teal", "teal", "teal"],
  ];

  const LEVEL2_PATTERN_B = [
    ["teal", null, null, null],
    ["teal", null, null, null],
    ["teal", null, "lavender", null],
    ["teal", "lavender", "lavender", "lavender"],
  ];

  // Deterministic, non-cycling 4-piece sequence for Level 2
  const LEVEL2_SEQUENCE = ["I", "O", "I", "T"];

  const LEVELS = {
    1: {
      title: "TARGET PATTERN",
      subtitle: "BUILD INSIDE LOCK ZONE",
      hasSentinel: false,
      sequence: null,
      completionBonus: 500,
      zones: [
        {
          label: "LOCK ZONE",
          startCol: 2,
          startRow: 12,
          cols: 5,
          rows: 4,
          pattern: LEVEL1_PATTERN,
        },
      ],
    },
    2: {
      title: "TARGET PATTERNS",
      subtitle: "COMPLETE BOTH ZONES",
      hasSentinel: true,
      sequence: LEVEL2_SEQUENCE,
      completionBonus: 800,
      zones: [
        {
          label: "ZONE A",
          startCol: 0,
          startRow: 12,
          cols: 4,
          rows: 4,
          pattern: LEVEL2_PATTERN_A,
        },
        {
          label: "ZONE B",
          startCol: 6,
          startRow: 12,
          cols: 4,
          rows: 4,
          pattern: LEVEL2_PATTERN_B,
        },
      ],
    },
  };

  const SHAPES = {
    I: {
      color: "teal",
      rotatable: true,
      matrix: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
    },
    O: {
      color: "gold",
      rotatable: false,
      matrix: [
        [1, 1],
        [1, 1],
      ],
    },
    T: {
      color: "lavender",
      rotatable: true,
      matrix: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0],
      ],
    },
    L: {
      color: "coral",
      rotatable: true,
      matrix: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0],
      ],
    },
    Z: {
      color: "coral",
      rotatable: true,
      matrix: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0],
      ],
    },
  };

  const SHAPE_TYPES = Object.keys(SHAPES);

  const SCORING = {
    pointsPerCorrectCell: 100,
    sentinelPenalty: 50,
  };

  const TIMING = {
    fallInterval: 0.65,
    softDropInterval: 0.055,
    dasDelay: 0.16,
    dasRepeat: 0.055,
    sentinelStepInterval: 0.45,
    levelDurationSeconds: 120,
  };

  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    return;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const state = {
    level: 1,
    board: createEmptyBoard(),
    bag: [],
    level2Index: 0,
    activePiece: null,
    nextShapeType: null,
    fallTimer: 0,
    timeRemaining: TIMING.levelDurationSeconds,
    timerAccumulator: 0,
    score: 0,
    levelStartScore: 0,
    earnedStars: 0,
    isPaused: false,
    isOutOfPieces: false,
    isGameOver: false,
    gameOverReason: null,
    isLevelComplete: false,
    hoveredButton: null,
    lockEffects: [],
    dropTrails: [],
    sentinel: {
      row: 7,
      col: 4,
      width: 2,
      dir: 1,
      stepTimer: 0,
      flashTimer: 0,
    },
    feedback: {
      kind: "neutral",
      message: "0 / 12 TARGET CELLS",
      timer: 0,
    },
    patternStatus: {
      matchedCount: 0,
      totalTargetCells: 12,
      misplacedCount: 0,
      isComplete: false,
      zones: [],
    },
    keys: {
      left: false,
      right: false,
      down: false,
    },
    horizontalRepeat: {
      dir: 0,
      holdTime: 0,
      repeatTime: 0,
    },
  };

  /**
   * Formats remaining seconds as MM:SS for the HUD timer.
   */
  function formatTimer(totalSeconds) {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(clamped / 60);
    const seconds = clamped % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  /**
   * Computes earned stars (1–3) from remaining seconds at level completion.
   */
  function calculateEarnedStars(remainingSeconds) {
    if (remainingSeconds >= 60) {
      return 3;
    }
    if (remainingSeconds >= 30) {
      return 2;
    }
    return 1;
  }

  /**
   * Computes modal card and button bounds dynamically so victory star layout and hit-testing align.
   */
  function getModalButtonRects() {
    const { x, y, w, h } = LAYOUT.centerCol;
    const isVictory = state.isLevelComplete;
    const cardW = 340;
    const cardH = isVictory ? 368 : 324;
    const cardX = x + (w - cardW) / 2;
    const cardY = y + (h - cardH) / 2;
    const btnW = 260;
    const btnX = cardX + (cardW - btnW) / 2;

    return {
      cardX,
      cardY,
      cardW,
      cardH,
      primary: { x: btnX, y: isVictory ? cardY + 238 : cardY + 198, w: btnW, h: 48 },
      secondary: { x: btnX, y: cardY + 298, w: btnW, h: 42 },
    };
  }

  /**
   * Returns true when a blocking end-of-round modal is visible.
   */
  function isModalOpen() {
    return state.isLevelComplete || state.isOutOfPieces || state.isGameOver;
  }

  /**
   * Returns true when the active falling piece can receive gameplay updates and input.
   */
  function canControlActivePiece() {
    return Boolean(state.activePiece && !state.isPaused && !isModalOpen());
  }

  /**
   * Clears held movement key states and horizontal auto-repeat timers.
   */
  function clearHeldKeys() {
    state.keys.left = false;
    state.keys.right = false;
    state.keys.down = false;
    state.horizontalRepeat.dir = 0;
    state.horizontalRepeat.holdTime = 0;
    state.horizontalRepeat.repeatTime = 0;
  }

  /**
   * Triggers the official Game Over state (time expired or board full at spawn).
   */
  function triggerGameOver(reason = "timeUp") {
    if (reason === "timeUp") {
      state.timeRemaining = 0;
    }
    state.timerAccumulator = 0;
    state.isGameOver = true;
    state.gameOverReason = reason;
    state.isPaused = false;
    state.activePiece = null;
    clearHeldKeys();
    state.feedback = {
      kind: "wrong",
      message: reason === "boardFull" ? "BOARD FULL — GAME OVER" : "TIME UP — GAME OVER",
      timer: 0,
    };
  }

  /**
   * Returns the configuration object for the active level (1 or 2).
   */
  function getLevelConfig() {
    return LEVELS[state.level] || LEVELS[1];
  }

  /**
   * Creates an empty 10 x 16 board array.
   */
  function createEmptyBoard() {
    return Array.from({ length: LAYOUT.boardRows }, () =>
      Array(LAYOUT.boardCols).fill(null)
    );
  }

  /**
   * Returns a deep copy of a 2D shape matrix.
   */
  function cloneMatrix(matrix) {
    return matrix.map((row) => row.slice());
  }

  /**
   * Rotates a square matrix 90 degrees clockwise.
   */
  function rotateMatrixCW(matrix) {
    const n = matrix.length;
    const rotated = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        rotated[c][n - 1 - r] = matrix[r][c];
      }
    }
    return rotated;
  }

  /**
   * Draws the next shape type from a shuffled 5-shape bag (Level 1).
   */
  function drawFromBag() {
    if (state.bag.length === 0) {
      state.bag = SHAPE_TYPES.slice();
      for (let i = state.bag.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = state.bag[i];
        state.bag[i] = state.bag[j];
        state.bag[j] = tmp;
      }
    }
    return state.bag.pop();
  }

  /**
   * Finds the topmost occupied row index within a shape matrix.
   */
  function getTopOccupiedRow(matrix) {
    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (matrix[r][c]) {
          return r;
        }
      }
    }
    return 0;
  }

  /**
   * Checks whether a shape matrix fits at (gridX, gridY) without leaving the board
   * or overlapping any permanently locked cells.
   */
  function isValidPosition(matrix, gridX, gridY) {
    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (!matrix[r][c]) {
          continue;
        }
        const bx = gridX + c;
        const by = gridY + r;
        if (bx < 0 || bx >= LAYOUT.boardCols || by < 0 || by >= LAYOUT.boardRows) {
          return false;
        }
        if (state.board[by][bx] !== null) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Checks whether a shape matrix at (gridX, gridY) touches the moving Sentinel hazard.
   */
  function doesPieceTouchSentinel(matrix, gridX, gridY) {
    if (!getLevelConfig().hasSentinel) {
      return false;
    }
    const sRow = state.sentinel.row;
    const sColStart = state.sentinel.col;
    const sColEnd = state.sentinel.col + state.sentinel.width - 1;

    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (!matrix[r][c]) {
          continue;
        }
        const bx = gridX + c;
        const by = gridY + r;
        if (by === sRow && bx >= sColStart && bx <= sColEnd) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Computes the lowest valid row for the active piece based on board geometry and locked blocks.
   */
  function getHardDropY(piece) {
    let testY = piece.y;
    while (isValidPosition(piece.matrix, piece.x, testY + 1)) {
      testY += 1;
    }
    return testY;
  }

  /**
   * Returns whether a vertical drop path from piece.y to targetY crosses the Sentinel.
   */
  function doesDropHitSentinel(piece, targetY) {
    if (!getLevelConfig().hasSentinel) {
      return false;
    }
    for (let y = piece.y; y <= targetY; y += 1) {
      if (doesPieceTouchSentinel(piece.matrix, piece.x, y)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Maps a board cell (col, row) to its role inside the active level's target zones,
   * or null if outside all target zones.
   */
  function getLockZoneExpectation(boardCol, boardRow) {
    const zones = getLevelConfig().zones;
    for (let i = 0; i < zones.length; i += 1) {
      const zone = zones[i];
      const localCol = boardCol - zone.startCol;
      const localRow = boardRow - zone.startRow;
      if (
        localCol >= 0 &&
        localCol < zone.cols &&
        localRow >= 0 &&
        localRow < zone.rows
      ) {
        return zone.pattern[localRow][localCol] !== null ? "target" : "empty";
      }
    }
    return null;
  }

  /**
   * Compares locked blocks inside every target zone against the active level's patterns.
   */
  function evaluateTargetPatterns() {
    const zones = getLevelConfig().zones;
    let totalMatched = 0;
    let totalRequired = 0;
    let totalMisplaced = 0;
    const zoneStatuses = [];

    for (let i = 0; i < zones.length; i += 1) {
      const zone = zones[i];
      let matchedCount = 0;
      let totalTargetCells = 0;
      let misplacedCount = 0;

      for (let r = 0; r < zone.rows; r += 1) {
        for (let c = 0; c < zone.cols; c += 1) {
          const boardRow = zone.startRow + r;
          const boardCol = zone.startCol + c;
          const expectsBlock = zone.pattern[r][c] !== null;
          const hasBlock = state.board[boardRow][boardCol] !== null;

          if (expectsBlock) {
            totalTargetCells += 1;
            if (hasBlock) {
              matchedCount += 1;
            }
          } else if (hasBlock) {
            misplacedCount += 1;
          }
        }
      }

      totalMatched += matchedCount;
      totalRequired += totalTargetCells;
      totalMisplaced += misplacedCount;
      zoneStatuses.push({
        label: zone.label,
        matchedCount,
        totalTargetCells,
        misplacedCount,
        isComplete: matchedCount === totalTargetCells && misplacedCount === 0,
      });
    }

    return {
      matchedCount: totalMatched,
      totalTargetCells: totalRequired,
      misplacedCount: totalMisplaced,
      zones: zoneStatuses,
      isComplete: zoneStatuses.every((z) => z.isComplete),
    };
  }

  /**
   * Builds the default idle status pill text for the current level and pattern state.
   */
  function getDefaultStatusFeedback() {
    const status = state.patternStatus;
    if (status.misplacedCount > 0) {
      return {
        kind: "wrong",
        message: `${status.misplacedCount} MISPLACED — RESTART`,
      };
    }
    if (state.level === 2 && status.zones.length === 2) {
      const zA = status.zones[0];
      const zB = status.zones[1];
      return {
        kind: "neutral",
        message: `A: ${zA.matchedCount}/${zA.totalTargetCells}  •  B: ${zB.matchedCount}/${zB.totalTargetCells}`,
      };
    }
    return {
      kind: "neutral",
      message: `${status.matchedCount} / ${status.totalTargetCells} TARGET CELLS`,
    };
  }

  /**
   * Creates an active piece object positioned cleanly at the top-center spawn row.
   */
  function createSpawnedPiece(type) {
    const def = SHAPES[type];
    const matrix = cloneMatrix(def.matrix);
    const spawnX = Math.floor((LAYOUT.boardCols - matrix[0].length) / 2);
    const spawnY = -getTopOccupiedRow(matrix);

    return {
      type,
      color: def.color,
      rotatable: def.rotatable,
      matrix,
      x: spawnX,
      y: spawnY,
      visualX: spawnX,
      visualY: spawnY - 0.35,
      visualAngle: 0,
    };
  }

  /**
   * Spawns the next piece according to the current level's rules.
   */
  function spawnNextPiece() {
    if (state.isLevelComplete) {
      state.activePiece = null;
      return;
    }

    const cfg = getLevelConfig();
    let type = null;

    if (cfg.sequence) {
      if (state.level2Index >= cfg.sequence.length) {
        state.activePiece = null;
        state.nextShapeType = null;
        state.isOutOfPieces = true;
        clearHeldKeys();
        return;
      }
      type = cfg.sequence[state.level2Index];
      state.nextShapeType =
        state.level2Index + 1 < cfg.sequence.length
          ? cfg.sequence[state.level2Index + 1]
          : null;
    } else {
      type = state.nextShapeType || drawFromBag();
      state.nextShapeType = drawFromBag();
    }

    const candidate = createSpawnedPiece(type);
    if (!isValidPosition(candidate.matrix, candidate.x, candidate.y)) {
      triggerGameOver("boardFull");
      return;
    }

    state.activePiece = candidate;
    state.fallTimer = 0;
  }

  /**
   * Safely handles a Sentinel collision: deducts points, flashes the Sentinel,
   * and retries the exact same active piece at spawn without advancing the sequence.
   */
  function handleSentinelCollision() {
    const piece = state.activePiece;
    if (!piece) {
      return;
    }

    state.score = Math.max(0, state.score - SCORING.sentinelPenalty);
    state.sentinel.flashTimer = 0.45;
    state.activePiece = createSpawnedPiece(piece.type);
    state.fallTimer = 0;
    state.keys.down = false;
    state.feedback = {
      kind: "wrong",
      message: `SENTINEL HIT! -${SCORING.sentinelPenalty} PTS`,
      timer: 1.8,
    };
  }

  /**
   * Permanently locks the active piece into the board, updates score and placement feedback,
   * and evaluates level completion.
   */
  function lockActivePiece() {
    const piece = state.activePiece;
    if (!piece) {
      return;
    }

    let placedCorrect = 0;
    let placedWrong = 0;

    for (let r = 0; r < piece.matrix.length; r += 1) {
      for (let c = 0; c < piece.matrix[r].length; c += 1) {
        if (!piece.matrix[r][c]) {
          continue;
        }
        const bx = piece.x + c;
        const by = piece.y + r;
        if (by >= 0 && by < LAYOUT.boardRows && bx >= 0 && bx < LAYOUT.boardCols) {
          state.board[by][bx] = piece.color;
          const expectation = getLockZoneExpectation(bx, by);
          if (expectation === "target") {
            placedCorrect += 1;
            state.lockEffects.push({ col: bx, row: by, kind: "correct", alpha: 0.9 });
          } else if (expectation === "empty") {
            placedWrong += 1;
            state.lockEffects.push({ col: bx, row: by, kind: "wrong", alpha: 0.95 });
          } else {
            state.lockEffects.push({ col: bx, row: by, kind: "neutral", alpha: 0.65 });
          }
        }
      }
    }

    state.activePiece = null;

    if (placedCorrect > 0) {
      state.score += placedCorrect * SCORING.pointsPerCorrectCell;
    }

    const cfg = getLevelConfig();
    if (cfg.sequence) {
      state.level2Index += 1;
    }

    const status = evaluateTargetPatterns();
    state.patternStatus = status;

    if (status.isComplete) {
      state.score += cfg.completionBonus;
      state.earnedStars = calculateEarnedStars(state.timeRemaining);
      state.isLevelComplete = true;
      state.nextShapeType = null;
      clearHeldKeys();
      state.feedback = {
        kind: "correct",
        message: `COMPLETE! +${cfg.completionBonus} BONUS`,
        timer: 0,
      };
      return;
    }

    if (placedWrong > 0) {
      state.feedback = {
        kind: "wrong",
        message: "INCORRECT CELL — RESTART",
        timer: 2.2,
      };
    } else if (placedCorrect > 0) {
      const earned = placedCorrect * SCORING.pointsPerCorrectCell;
      state.feedback = {
        kind: "correct",
        message: `GOOD FIT! +${earned} PTS`,
        timer: 1.8,
      };
    } else {
      state.feedback = {
        kind: "neutral",
        message: state.level === 2 ? "OUTSIDE TARGET ZONES" : "STAGED OUTSIDE LOCK ZONE",
        timer: 1.4,
      };
    }

    spawnNextPiece();

    if (state.isOutOfPieces) {
      state.feedback = {
        kind: "wrong",
        message: "OUT OF PIECES — RESTART",
        timer: 0,
      };
    }
  }

  /**
   * Attempts to shift the falling piece horizontally.
   */
  function tryMoveHorizontal(dx) {
    if (!canControlActivePiece()) {
      return false;
    }
    const piece = state.activePiece;
    if (isValidPosition(piece.matrix, piece.x + dx, piece.y)) {
      if (doesPieceTouchSentinel(piece.matrix, piece.x + dx, piece.y)) {
        handleSentinelCollision();
        return false;
      }
      piece.x += dx;
      return true;
    }
    return false;
  }

  /**
   * Attempts to step the falling piece down by one cell, locking it if blocked.
   */
  function stepDown() {
    if (!canControlActivePiece()) {
      return false;
    }
    const piece = state.activePiece;
    if (isValidPosition(piece.matrix, piece.x, piece.y + 1)) {
      if (doesPieceTouchSentinel(piece.matrix, piece.x, piece.y + 1)) {
        handleSentinelCollision();
        return false;
      }
      piece.y += 1;
      return true;
    }
    lockActivePiece();
    return false;
  }

  /**
   * Rotates the falling piece 90 degrees clockwise with wall-kick adjustments.
   */
  function tryRotatePiece() {
    if (!canControlActivePiece()) {
      return;
    }
    const piece = state.activePiece;

    if (!piece.rotatable) {
      return;
    }

    const rotated = rotateMatrixCW(piece.matrix);
    const kickOffsets = [
      [0, 0],
      [-1, 0],
      [1, 0],
      [-2, 0],
      [2, 0],
      [0, 1],
      [-1, 1],
      [1, 1],
    ];

    for (let i = 0; i < kickOffsets.length; i += 1) {
      const [ox, oy] = kickOffsets[i];
      if (isValidPosition(rotated, piece.x + ox, piece.y + oy)) {
        if (doesPieceTouchSentinel(rotated, piece.x + ox, piece.y + oy)) {
          handleSentinelCollision();
          return;
        }
        piece.matrix = rotated;
        piece.x += ox;
        piece.y += oy;
        piece.visualAngle -= Math.PI / 2;
        return;
      }
    }
  }

  /**
   * Drops the falling piece straight to the lowest valid row and locks it permanently,
   * unless intercepted by the Sentinel hazard.
   */
  function hardDrop() {
    if (!canControlActivePiece()) {
      return;
    }
    const piece = state.activePiece;

    const startY = piece.y;
    const targetY = getHardDropY(piece);
    if (doesDropHitSentinel(piece, targetY)) {
      handleSentinelCollision();
      return;
    }

    if (targetY > startY) {
      for (let r = 0; r < piece.matrix.length; r += 1) {
        for (let c = 0; c < piece.matrix[r].length; c += 1) {
          if (piece.matrix[r][c]) {
            state.dropTrails.push({
              col: piece.x + c,
              startRow: startY + r,
              endRow: targetY + r,
              color: piece.color,
              alpha: 0.24,
            });
          }
        }
      }
      piece.y = targetY;
      piece.visualY = targetY;
    }
    lockActivePiece();
  }

  /**
   * Initializes or resets the specified level (1 or 2).
   */
  function startLevel(levelNumber, baseScore = 0) {
    state.level = levelNumber === 2 ? 2 : 1;
    state.board = createEmptyBoard();
    state.bag = [];
    state.level2Index = 0;
    state.activePiece = null;
    state.nextShapeType = null;
    state.fallTimer = 0;
    state.timeRemaining = TIMING.levelDurationSeconds;
    state.timerAccumulator = 0;
    state.levelStartScore = baseScore;
    state.score = baseScore;
    state.earnedStars = 0;
    state.isPaused = false;
    state.isOutOfPieces = false;
    state.isGameOver = false;
    state.gameOverReason = null;
    state.isLevelComplete = false;
    state.hoveredButton = null;
    canvas.style.cursor = "default";
    state.lockEffects = [];
    state.dropTrails = [];
    state.sentinel = {
      row: 7,
      col: 4,
      width: 2,
      dir: 1,
      stepTimer: 0,
      flashTimer: 0,
    };
    state.patternStatus = evaluateTargetPatterns();
    const initialFeedback = getDefaultStatusFeedback();
    state.feedback = {
      kind: initialFeedback.kind,
      message: initialFeedback.message,
      timer: 0,
    };
    clearHeldKeys();
    spawnNextPiece();
  }

  /**
   * Restarts the current level cleanly.
   */
  function restartCurrentLevel() {
    startLevel(state.level, state.level === 1 ? 0 : state.levelStartScore);
  }

  /**
   * Toggles pause state while gameplay is active.
   */
  function togglePause() {
    if (isModalOpen()) {
      return;
    }
    state.isPaused = !state.isPaused;
    clearHeldKeys();
  }

  /**
   * Advances the predictable Sentinel patrol on Level 2 and checks active piece collisions.
   */
  function updateSentinel(dt) {
    if (!getLevelConfig().hasSentinel) {
      return;
    }
    if (state.sentinel.flashTimer > 0) {
      state.sentinel.flashTimer = Math.max(0, state.sentinel.flashTimer - dt);
    }

    state.sentinel.stepTimer += dt;
    while (state.sentinel.stepTimer >= TIMING.sentinelStepInterval) {
      state.sentinel.stepTimer -= TIMING.sentinelStepInterval;
      state.sentinel.col += state.sentinel.dir;
      const maxCol = LAYOUT.boardCols - state.sentinel.width;
      if (state.sentinel.col >= maxCol) {
        state.sentinel.col = maxCol;
        state.sentinel.dir = -1;
      } else if (state.sentinel.col <= 0) {
        state.sentinel.col = 0;
        state.sentinel.dir = 1;
      }

      if (
        state.activePiece &&
        doesPieceTouchSentinel(
          state.activePiece.matrix,
          state.activePiece.x,
          state.activePiece.y
        )
      ) {
        handleSentinelCollision();
      }
    }
  }

  /**
   * Updates active falling timer, Sentinel patrol, smooth animations, and feedback effects.
   */
  function update(dt) {
    const clampedDt = Math.min(dt, 0.05);

    for (let i = state.lockEffects.length - 1; i >= 0; i -= 1) {
      state.lockEffects[i].alpha -= clampedDt * 2.4;
      if (state.lockEffects[i].alpha <= 0) {
        state.lockEffects.splice(i, 1);
      }
    }

    for (let i = state.dropTrails.length - 1; i >= 0; i -= 1) {
      state.dropTrails[i].alpha -= clampedDt * 1.6;
      if (state.dropTrails[i].alpha <= 0) {
        state.dropTrails.splice(i, 1);
      }
    }

    if (state.feedback.timer > 0) {
      state.feedback.timer -= clampedDt;
      if (state.feedback.timer <= 0) {
        state.feedback.timer = 0;
        const fallback = getDefaultStatusFeedback();
        state.feedback.kind = fallback.kind;
        state.feedback.message = fallback.message;
      }
    }

    if (!canControlActivePiece()) {
      return;
    }

    // Single-loop level countdown timer (ticks once per elapsed second)
    state.timerAccumulator += clampedDt;
    while (state.timerAccumulator >= 1 && state.timeRemaining > 0) {
      state.timerAccumulator -= 1;
      state.timeRemaining -= 1;
      if (state.timeRemaining <= 0) {
        triggerGameOver("timeUp");
        return;
      }
    }

    updateSentinel(clampedDt);

    const desiredDir =
      state.keys.left && !state.keys.right
        ? -1
        : state.keys.right && !state.keys.left
        ? 1
        : 0;

    if (desiredDir !== 0) {
      if (state.horizontalRepeat.dir !== desiredDir) {
        state.horizontalRepeat.dir = desiredDir;
        state.horizontalRepeat.holdTime = 0;
        state.horizontalRepeat.repeatTime = 0;
      } else {
        state.horizontalRepeat.holdTime += clampedDt;
        if (state.horizontalRepeat.holdTime >= TIMING.dasDelay) {
          state.horizontalRepeat.repeatTime += clampedDt;
          while (state.horizontalRepeat.repeatTime >= TIMING.dasRepeat) {
            state.horizontalRepeat.repeatTime -= TIMING.dasRepeat;
            tryMoveHorizontal(desiredDir);
          }
        }
      }
    } else {
      state.horizontalRepeat.dir = 0;
      state.horizontalRepeat.holdTime = 0;
      state.horizontalRepeat.repeatTime = 0;
    }

    const activeInterval = state.keys.down
      ? TIMING.softDropInterval
      : TIMING.fallInterval;
    state.fallTimer += clampedDt;
    while (state.fallTimer >= activeInterval) {
      state.fallTimer -= activeInterval;
      const moved = stepDown();
      if (!moved || !state.activePiece) {
        break;
      }
    }

    if (state.activePiece) {
      const piece = state.activePiece;
      const moveLerp = 1 - Math.exp(-26 * clampedDt);
      const rotLerp = Math.exp(-24 * clampedDt);
      piece.visualX += (piece.x - piece.visualX) * moveLerp;
      piece.visualY += (piece.y - piece.visualY) * moveLerp;
      piece.visualAngle *= rotLerp;
      if (Math.abs(piece.visualAngle) < 0.002) {
        piece.visualAngle = 0;
      }
    }
  }

  /**
   * Traces a rounded rectangle path.
   */
  function traceRoundedRect(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * Draws an elevated rounded panel with a soft shadow and crisp border.
   */
  function drawPanel(x, y, w, h, radius = 18, options = {}) {
    const {
      fill = PALETTE.panel,
      border = PALETTE.panelCharcoalBorder,
      borderWidth = 1.5,
      shadowColor = PALETTE.shadow,
      shadowBlur = 20,
      shadowOffsetY = 7,
    } = options;

    ctx.save();
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = shadowOffsetY;
    traceRoundedRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();

    if (border) {
      ctx.save();
      traceRoundedRect(x, y, w, h, radius);
      ctx.strokeStyle = border;
      ctx.lineWidth = borderWidth;
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * Draws a subtle muted-teal accent bar centered near the top of a card.
   */
  function drawPanelTealAccent(x, y, w, accentWidth = 44) {
    ctx.save();
    const ax = x + (w - accentWidth) / 2;
    traceRoundedRect(ax, y, accentWidth, 3, 1.5);
    ctx.fillStyle = "rgba(90, 155, 149, 0.72)";
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws uppercase or regular text with explicit letter spacing.
   */
  function drawTrackedText(text, x, y, spacing, align = "left") {
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const totalWidth =
      widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);

    let cursorX = x;
    if (align === "center") {
      cursorX = x - totalWidth / 2;
    } else if (align === "right") {
      cursorX = x - totalWidth;
    }

    ctx.save();
    ctx.textAlign = "left";
    for (let i = 0; i < chars.length; i += 1) {
      ctx.fillText(chars[i], cursorX, y);
      cursorX += widths[i] + spacing;
    }
    ctx.restore();
  }

  /**
   * Draws a single warm geometric puzzle block with subtle bevel and inner facet.
   */
  function drawBlock(x, y, size, colorKey, alpha = 1) {
    const swatch = PALETTE[colorKey];
    if (!swatch) {
      return;
    }

    const pad = Math.max(2, Math.round(size * 0.08));
    const bx = x + pad;
    const by = y + pad;
    const bs = size - pad * 2;
    const radius = Math.max(4, Math.round(bs * 0.22));

    ctx.save();
    ctx.globalAlpha = alpha;
    traceRoundedRect(bx, by, bs, bs, radius);
    ctx.fillStyle = swatch.base;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = swatch.light;
    ctx.fillRect(bx, by, bs, Math.max(3, Math.round(bs * 0.16)));

    ctx.fillStyle = swatch.dark;
    ctx.fillRect(
      bx,
      by + bs - Math.max(3, Math.round(bs * 0.14)),
      bs,
      Math.max(3, Math.round(bs * 0.14))
    );
    ctx.restore();

    traceRoundedRect(bx, by, bs, bs, radius);
    ctx.strokeStyle = swatch.dark;
    ctx.lineWidth = 1;
    ctx.stroke();

    const innerSize = Math.round(bs * 0.26);
    if (innerSize >= 5) {
      const ix = bx + (bs - innerSize) / 2;
      const iy = by + (bs - innerSize) / 2;
      traceRoundedRect(ix, iy, innerSize, innerSize, Math.max(2, Math.round(innerSize * 0.3)));
      ctx.fillStyle = "rgba(255, 253, 249, 0.28)";
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws a subtle check badge on a correctly matched target cell.
   */
  function drawCellMatchBadge(x, y, size) {
    const cx = x + size - 9;
    const cy = y + 9;
    ctx.save();
    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.teal.dark;
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 2.6, cy + 0.1);
    ctx.lineTo(cx - 0.6, cy + 2.1);
    ctx.lineTo(cx + 2.8, cy - 1.9);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws an unmistakable warning overlay on a block placed in an empty-required Lock Zone cell.
   */
  function drawCellIncorrectBadge(x, y, size) {
    const pad = Math.max(2, Math.round(size * 0.08));
    const bx = x + pad;
    const by = y + pad;
    const bs = size - pad * 2;
    const radius = Math.max(4, Math.round(bs * 0.22));

    ctx.save();
    traceRoundedRect(bx, by, bs, bs, radius);
    ctx.fillStyle = "rgba(230, 122, 107, 0.32)";
    ctx.fill();
    ctx.strokeStyle = PALETTE.coral.dark;
    ctx.lineWidth = 2;
    ctx.stroke();

    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = 5.5;
    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.coral.dark;
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.65, cy - r * 0.65);
    ctx.lineTo(cx + r * 0.65, cy + r * 0.65);
    ctx.moveTo(cx + r * 0.65, cy - r * 0.65);
    ctx.lineTo(cx - r * 0.65, cy + r * 0.65);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a subtle ghost outline for the hard-drop landing position.
   */
  function drawGhostBlock(x, y, size, blockedBySentinel = false) {
    const pad = Math.max(3, Math.round(size * 0.1));
    const bx = x + pad;
    const by = y + pad;
    const bs = size - pad * 2;
    const radius = Math.max(4, Math.round(bs * 0.2));

    ctx.save();
    traceRoundedRect(bx, by, bs, bs, radius);
    ctx.fillStyle = blockedBySentinel
      ? "rgba(230, 122, 107, 0.18)"
      : "rgba(250, 245, 235, 0.06)";
    ctx.fill();
    ctx.strokeStyle = blockedBySentinel
      ? "rgba(242, 157, 145, 0.72)"
      : "rgba(250, 245, 235, 0.36)";
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws the warm ivory canvas background with subtle geometric accents.
   */
  function drawBackground() {
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    ctx.strokeStyle = PALETTE.ivoryTint;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(0, 0, 220, 0, Math.PI / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH, CANVAS_HEIGHT, 240, Math.PI, Math.PI * 1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH, CANVAS_HEIGHT, 280, Math.PI, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws the top-left game title card with the 4-color geometric emblem.
   */
  function drawTitleCard() {
    const { x, w } = LAYOUT.leftCol;
    const y = 48;
    const h = 144;

    drawPanel(x, y, w, h, 18);
    drawPanelTealAccent(x, y + 10, w, 46);

    const tileSize = 14;
    const gap = 4;
    const emblemW = tileSize * 2 + gap;
    const ex = x + (w - emblemW) / 2;
    const ey = y + 24;
    const emblemColors = [
      ["coral", "gold"],
      ["lavender", "teal"],
    ];

    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        const tx = ex + c * (tileSize + gap);
        const ty = ey + r * (tileSize + gap);
        traceRoundedRect(tx, ty, tileSize, tileSize, 4);
        ctx.fillStyle = PALETTE[emblemColors[r][c]].base;
        ctx.fill();
      }
    }

    ctx.save();
    ctx.fillStyle = PALETTE.brownDark;
    ctx.font = '700 28px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    drawTrackedText("SHAPE LOCK", x + w / 2, y + 86, 3.2, "center");

    ctx.fillStyle = PALETTE.brownMuted;
    ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
    drawTrackedText(
      state.level === 2 ? "DUAL PATTERN CHALLENGE" : "TARGET PATTERN PUZZLE",
      x + w / 2,
      y + 118,
      2.0,
      "center"
    );
    ctx.restore();
  }

  /**
   * Draws a single stat row inside the HUD panel.
   */
  function drawStatRow(x, y, w, h, label, value, accentColor) {
    drawPanel(x, y, w, h, 14, {
      fill: PALETTE.panelWell,
      border: PALETTE.panelWellBorder,
      borderWidth: 1.25,
      shadowColor: "rgba(18, 24, 33, 0.05)",
      shadowBlur: 8,
      shadowOffsetY: 2,
    });

    // Subtle left vertical accent bar
    ctx.save();
    traceRoundedRect(x + 8, y + 14, 4, h - 28, 2);
    ctx.fillStyle = accentColor;
    ctx.fill();

    const dotSize = 10;
    traceRoundedRect(x + 22, y + (h - dotSize) / 2, dotSize, dotSize, 3);
    ctx.fillStyle = accentColor;
    ctx.fill();

    ctx.fillStyle = PALETTE.brownMid;
    ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    drawTrackedText(label, x + 44, y + h / 2, 2.0, "left");

    ctx.fillStyle = PALETTE.brownDark;
    ctx.font = '700 28px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(value, x + w - 20, y + h / 2 + 1);
    ctx.restore();
  }

  /**
   * Draws the HUD stats panel showing Level, Score and Timer.
   */
  function drawHudPanel() {
    const { x, w } = LAYOUT.leftCol;
    const y = 212;
    const h = 304;

    drawPanel(x, y, w, h, 18);
    drawPanelTealAccent(x, y + 9, w, 40);

    const innerX = x + 20;
    const innerW = w - 40;
    const rowH = 74;
    const rowGap = 15;

    drawStatRow(
      innerX,
      y + 24,
      innerW,
      rowH,
      "LEVEL",
      String(state.level).padStart(2, "0"),
      PALETTE.teal.base
    );
    drawStatRow(
      innerX,
      y + 24 + (rowH + rowGap),
      innerW,
      rowH,
      "SCORE",
      String(state.score).padStart(4, "0"),
      PALETTE.coral.base
    );
    drawStatRow(
      innerX,
      y + 24 + (rowH + rowGap) * 2,
      innerW,
      rowH,
      "TIMER",
      formatTimer(state.timeRemaining),
      PALETTE.lavender.base
    );
  }

  /**
   * Draws the Pause/Resume and Restart action buttons below the HUD.
   */
  function drawActionButtons() {
    // Subtle hairline separator between HUD card and controls
    ctx.save();
    ctx.strokeStyle = "rgba(26, 35, 46, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.leftCol.x + 28, 526);
    ctx.lineTo(LAYOUT.leftCol.x + LAYOUT.leftCol.w - 28, 526);
    ctx.stroke();
    ctx.restore();

    const pauseBtn = LAYOUT.pauseBtn;
    const pauseGrad = ctx.createLinearGradient(0, pauseBtn.y, 0, pauseBtn.y + pauseBtn.h);
    if (state.hoveredButton === "pause") {
      pauseGrad.addColorStop(0, PALETTE.charcoalLight);
      pauseGrad.addColorStop(1, PALETTE.charcoalBase);
    } else {
      pauseGrad.addColorStop(0, PALETTE.charcoalBase);
      pauseGrad.addColorStop(1, PALETTE.charcoalDeep);
    }

    drawPanel(pauseBtn.x, pauseBtn.y, pauseBtn.w, pauseBtn.h, 16, {
      fill: pauseGrad,
      border: "rgba(90, 155, 149, 0.48)",
      borderWidth: 1.5,
      shadowColor: PALETTE.shadowStrong,
      shadowBlur: 16,
      shadowOffsetY: 6,
    });

    // Subtle top sheen inside Pause button
    ctx.save();
    traceRoundedRect(pauseBtn.x + 12, pauseBtn.y + 2, pauseBtn.w - 24, 1.5, 1);
    ctx.fillStyle = "rgba(255, 253, 249, 0.12)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    const iconCenterX = pauseBtn.x + pauseBtn.w / 2 - 48;
    const iconCenterY = pauseBtn.y + pauseBtn.h / 2;
    ctx.fillStyle = PALETTE.teal.light;

    if (state.isPaused) {
      ctx.beginPath();
      ctx.moveTo(iconCenterX - 5, iconCenterY - 8);
      ctx.lineTo(iconCenterX + 8, iconCenterY);
      ctx.lineTo(iconCenterX - 5, iconCenterY + 8);
      ctx.closePath();
      ctx.fill();
    } else {
      traceRoundedRect(iconCenterX - 6, iconCenterY - 8, 4.5, 16, 2);
      ctx.fill();
      traceRoundedRect(iconCenterX + 2, iconCenterY - 8, 4.5, 16, 2);
      ctx.fill();
    }

    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '700 15px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    drawTrackedText(
      state.isPaused ? "RESUME" : "PAUSE",
      pauseBtn.x + pauseBtn.w / 2 + 12,
      iconCenterY + 1,
      2.6,
      "center"
    );
    ctx.restore();

    const restartBtn = LAYOUT.restartBtn;
    const hasMisplaced =
      state.patternStatus.misplacedCount > 0 || state.isOutOfPieces || state.isGameOver;
    const restartGrad = ctx.createLinearGradient(0, restartBtn.y, 0, restartBtn.y + restartBtn.h);
    if (hasMisplaced) {
      if (state.hoveredButton === "restart") {
        restartGrad.addColorStop(0, "#FCE7E3");
        restartGrad.addColorStop(1, "#F5D4CE");
      } else {
        restartGrad.addColorStop(0, "#FDF1EE");
        restartGrad.addColorStop(1, "#F8E2DD");
      }
    } else if (state.hoveredButton === "restart") {
      restartGrad.addColorStop(0, "#F9F4EA");
      restartGrad.addColorStop(1, "#EDE4D3");
    } else {
      restartGrad.addColorStop(0, PALETTE.panel);
      restartGrad.addColorStop(1, PALETTE.panelWell);
    }

    const restartBorder = hasMisplaced ? PALETTE.coral.base : PALETTE.panelCharcoalBorder;
    const restartLabel =
      state.level === 2 && hasMisplaced ? "RESTART LEVEL 2" : "RESTART";

    drawPanel(restartBtn.x, restartBtn.y, restartBtn.w, restartBtn.h, 16, {
      fill: restartGrad,
      border: restartBorder,
      borderWidth: 1.5,
      shadowColor: PALETTE.shadow,
      shadowBlur: 14,
      shadowOffsetY: 5,
    });

    ctx.save();
    const rIconX =
      state.level === 2 && hasMisplaced
        ? restartBtn.x + restartBtn.w / 2 - 92
        : restartBtn.x + restartBtn.w / 2 - 58;
    const rIconY = restartBtn.y + restartBtn.h / 2;
    ctx.strokeStyle = PALETTE.coral.dark;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(rIconX, rIconY, 8, Math.PI * 0.2, Math.PI * 1.75);
    ctx.stroke();

    ctx.fillStyle = PALETTE.coral.dark;
    ctx.beginPath();
    ctx.moveTo(rIconX + 8, rIconY - 7);
    ctx.lineTo(rIconX + 3, rIconY - 1);
    ctx.lineTo(rIconX + 10, rIconY - 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hasMisplaced ? PALETTE.coral.dark : PALETTE.brownDark;
    ctx.font = '700 15px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    drawTrackedText(restartLabel, restartBtn.x + restartBtn.w / 2 + 14, rIconY + 1, 2.2, "center");
    ctx.restore();
  }

  /**
   * Draws the predictable moving Sentinel hazard on Level 2.
   */
  function drawSentinel(gridX, gridY, cellSize) {
    if (!getLevelConfig().hasSentinel) {
      return;
    }

    const rowY = gridY + state.sentinel.row * cellSize;
    const trackY = rowY + cellSize / 2;

    // Subtle horizontal patrol track
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = "rgba(250, 245, 235, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gridX + 8, trackY);
    ctx.lineTo(gridX + LAYOUT.boardCols * cellSize - 8, trackY);
    ctx.stroke();
    ctx.restore();

    // Sentinel bar (2 cells wide)
    const sx = gridX + state.sentinel.col * cellSize + 3;
    const sy = rowY + 4;
    const sw = state.sentinel.width * cellSize - 6;
    const sh = cellSize - 8;
    const isFlashing = state.sentinel.flashTimer > 0;

    ctx.save();
    traceRoundedRect(sx, sy, sw, sh, 8);
    ctx.fillStyle = isFlashing ? PALETTE.coral.base : "#4A3426";
    ctx.fill();

    ctx.strokeStyle = isFlashing ? PALETTE.coral.light : PALETTE.gold.base;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Direction chevron inside Sentinel
    const cx = sx + sw / 2;
    const cy = sy + sh / 2;
    const dir = state.sentinel.dir;
    ctx.strokeStyle = PALETTE.ivory;
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 5 * dir, cy - 5);
    ctx.lineTo(cx + 3 * dir, cy);
    ctx.lineTo(cx - 5 * dir, cy + 5);
    ctx.stroke();

    // Small warning dots at ends
    ctx.fillStyle = isFlashing ? PALETTE.ivory : PALETTE.coral.base;
    ctx.beginPath();
    ctx.arc(sx + 10, cy, 2.5, 0, Math.PI * 2);
    ctx.arc(sx + sw - 10, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws the active falling shape with smooth position and rotation interpolation.
   */
  function drawActivePiece(gridX, gridY, cellSize) {
    const piece = state.activePiece;
    if (!piece) {
      return;
    }

    const matrix = piece.matrix;
    const rows = matrix.length;
    const cols = matrix[0].length;

    const ghostY = getHardDropY(piece);
    const blockedBySentinel = doesDropHitSentinel(piece, ghostY);
    if (ghostY > piece.y) {
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (matrix[r][c]) {
            drawGhostBlock(
              gridX + (piece.x + c) * cellSize,
              gridY + (ghostY + r) * cellSize,
              cellSize,
              blockedBySentinel
            );
          }
        }
      }
    }

    const centerX = gridX + (piece.visualX + cols / 2) * cellSize;
    const centerY = gridY + (piece.visualY + rows / 2) * cellSize;

    ctx.save();
    ctx.translate(centerX, centerY);
    if (piece.visualAngle !== 0) {
      ctx.rotate(piece.visualAngle);
    }

    const offsetX = -(cols * cellSize) / 2;
    const offsetY = -(rows * cellSize) / 2;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (matrix[r][c]) {
          drawBlock(offsetX + c * cellSize, offsetY + r * cellSize, cellSize, piece.color);
        }
      }
    }
    ctx.restore();
  }

  /**
   * Draws a 5-point achievement star in either earned (golden) or unearned (muted) style.
   */
  function drawAchievementStar(cx, cy, outerRadius, innerRadius, earned) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const sx = cx + Math.cos(angle) * radius;
      const sy = cy + Math.sin(angle) * radius;
      if (i === 0) {
        ctx.moveTo(sx, sy);
      } else {
        ctx.lineTo(sx, sy);
      }
    }
    ctx.closePath();

    ctx.lineJoin = "round";
    if (earned) {
      ctx.save();
      ctx.shadowColor = "rgba(229, 182, 76, 0.35)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = PALETTE.gold.base;
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = PALETTE.gold.dark;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else {
      ctx.fillStyle = PALETTE.panelWell;
      ctx.fill();
      ctx.strokeStyle = "rgba(154, 133, 116, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws either the Level Complete or Level 2 Retry overlay inside the centered board area.
   */
  function drawBoardModalOverlay() {
    const { x, y, w, h } = LAYOUT.centerCol;

    ctx.save();
    ctx.fillStyle = "rgba(250, 245, 235, 0.78)";
    traceRoundedRect(x + 2, y + 2, w - 4, h - 4, 20);
    ctx.fill();
    ctx.restore();

    const modalRects = getModalButtonRects();
    const { cardX, cardY, cardW, cardH } = modalRects;

    drawPanel(cardX, cardY, cardW, cardH, 20, {
      fill: PALETTE.panel,
      border: PALETTE.panelBorder,
      shadowColor: PALETTE.shadowStrong,
      shadowBlur: 24,
      shadowOffsetY: 10,
    });

    const isVictory = state.isLevelComplete;
    const isGameOver = state.isGameOver;
    const isBoardFullOver = isGameOver && state.gameOverReason === "boardFull";
    const cfg = getLevelConfig();

    const badgeW = 166;
    const badgeH = 28;
    const badgeX = cardX + (cardW - badgeW) / 2;
    const badgeY = cardY + 24;
    drawPanel(badgeX, badgeY, badgeW, badgeH, 14, {
      fill: isVictory ? PALETTE.teal.base : PALETTE.coral.base,
      border: null,
      shadowColor: "transparent",
      shadowBlur: 0,
      shadowOffsetY: 0,
    });

    ctx.save();
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    const badgeLabel = isVictory
      ? state.level === 1
        ? "LEVEL 1 COMPLETE"
        : "LEVEL 2 COMPLETE"
      : isGameOver
      ? isBoardFullOver
        ? "TOP LIMIT REACHED"
        : "TIME EXPIRED"
      : "PUZZLE INCOMPLETE";
    drawTrackedText(badgeLabel, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5, 1.6, "center");

    ctx.fillStyle = PALETTE.brownDark;
    ctx.font = '700 24px "Segoe UI", system-ui, -apple-system, sans-serif';
    const titleLabel = isVictory
      ? state.level === 1
        ? "TARGET LOCKED!"
        : "DUAL LOCK VICTORY!"
      : isGameOver
      ? "GAME OVER"
      : "OUT OF PIECES";
    drawTrackedText(titleLabel, cardX + cardW / 2, cardY + 78, 2.0, "center");

    ctx.fillStyle = PALETTE.brownMid;
    ctx.font = '600 13px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textAlign = "center";
    const subLabel = isVictory
      ? state.level === 1
        ? "You reproduced the exact pattern."
        : "Both target patterns reproduced."
      : isGameOver
      ? isBoardFullOver
        ? "Locked blocks blocked the spawn area."
        : "Time ran out before locking the target."
      : "Both target zones must be completed.";
    ctx.fillText(subLabel, cardX + cardW / 2, cardY + 108);

    if (isVictory) {
      const starY = cardY + 146;
      const starSpacing = 46;
      const centerStarX = cardX + cardW / 2;
      for (let i = 0; i < 3; i += 1) {
        drawAchievementStar(
          centerStarX + (i - 1) * starSpacing,
          starY,
          17,
          7.5,
          i < state.earnedStars
        );
      }
    }

    const summaryW = 276;
    const summaryH = 40;
    const summaryX = cardX + (cardW - summaryW) / 2;
    const summaryY = isVictory ? cardY + 182 : cardY + 142;
    drawPanel(summaryX, summaryY, summaryW, summaryH, 12, {
      fill: PALETTE.panelWell,
      border: PALETTE.panelBorder,
      shadowColor: "transparent",
      shadowBlur: 0,
      shadowOffsetY: 0,
    });

    ctx.fillStyle = isVictory ? PALETTE.teal.dark : PALETTE.coral.dark;
    ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
    const summaryText = isVictory
      ? `SCORE ${String(state.score).padStart(4, "0")}  (+${cfg.completionBonus} BONUS)`
      : isGameOver
      ? `SCORE ${String(state.score).padStart(4, "0")}  •  ${state.patternStatus.matchedCount}/${state.patternStatus.totalTargetCells} MATCHED`
      : `MATCHED ${state.patternStatus.matchedCount} / ${state.patternStatus.totalTargetCells} CELLS`;
    drawTrackedText(
      summaryText,
      summaryX + summaryW / 2,
      summaryY + summaryH / 2 + 0.5,
      1.3,
      "center"
    );
    ctx.restore();

    // Primary modal button
    const primaryBtn = modalRects.primary;
    const primaryFill =
      state.hoveredButton === "modalPrimary" ? PALETTE.brownDarkHover : PALETTE.brownDark;
    drawPanel(primaryBtn.x, primaryBtn.y, primaryBtn.w, primaryBtn.h, 14, {
      fill: primaryFill,
      border: primaryFill,
      shadowColor: PALETTE.shadowStrong,
      shadowBlur: 12,
      shadowOffsetY: 4,
    });

    ctx.save();
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    const primaryLabel = isVictory
      ? state.level === 1
        ? "NEXT: LEVEL 2"
        : "PLAY FROM LEVEL 1"
      : isGameOver
      ? "RESTART"
      : "RESTART LEVEL 2";
    drawTrackedText(
      primaryLabel,
      primaryBtn.x + primaryBtn.w / 2,
      primaryBtn.y + primaryBtn.h / 2 + 1,
      2.0,
      "center"
    );
    ctx.restore();

    // Secondary modal button (replay current level)
    if (isVictory) {
      const secBtn = modalRects.secondary;
      const secFill =
        state.hoveredButton === "modalSecondary" ? PALETTE.panelWell : PALETTE.panel;
      drawPanel(secBtn.x, secBtn.y, secBtn.w, secBtn.h, 12, {
        fill: secFill,
        border: PALETTE.panelBorder,
        shadowColor: "transparent",
        shadowBlur: 0,
        shadowOffsetY: 0,
      });

      ctx.save();
      ctx.fillStyle = PALETTE.brownMid;
      ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textBaseline = "middle";
      drawTrackedText(
        state.level === 1 ? "REPLAY LEVEL 1" : "REPLAY LEVEL 2",
        secBtn.x + secBtn.w / 2,
        secBtn.y + secBtn.h / 2 + 0.5,
        1.8,
        "center"
      );
      ctx.restore();
    }
  }

  /**
   * Draws the centered 10 x 16 falling-block game board, target zones, Sentinel,
   * locked blocks, and active piece.
   */
  function drawGameBoard() {
    const { x, y, w, h } = LAYOUT.centerCol;
    const { boardCols, boardRows, cellSize } = LAYOUT;

    drawPanel(x, y, w, h, 22, {
      fill: PALETTE.panel,
      border: PALETTE.panelBorder,
      shadowColor: PALETTE.shadowStrong,
      shadowBlur: 24,
      shadowOffsetY: 8,
    });

    const gridW = boardCols * cellSize;
    const gridH = boardRows * cellSize;
    const gridX = x + (w - gridW) / 2;
    const gridY = y + (h - gridH) / 2;

    ctx.save();
    traceRoundedRect(gridX, gridY, gridW, gridH, 12);

    // Deep charcoal and dark navy base gradient
    const boardGrad = ctx.createLinearGradient(gridX, gridY, gridX, gridY + gridH);
    boardGrad.addColorStop(0, "#121821");
    boardGrad.addColorStop(0.52, "#16212E");
    boardGrad.addColorStop(1, "#0F151E");
    ctx.fillStyle = boardGrad;
    ctx.fill();
    ctx.clip();

    // Subtle muted teal ambient lighting for gentle depth
    const tealGlow = ctx.createRadialGradient(
      gridX + gridW * 0.5,
      gridY + gridH * 0.38,
      20,
      gridX + gridW * 0.5,
      gridY + gridH * 0.48,
      gridH * 0.72
    );
    tealGlow.addColorStop(0, "rgba(90, 155, 149, 0.16)");
    tealGlow.addColorStop(0.55, "rgba(66, 125, 120, 0.06)");
    tealGlow.addColorStop(1, "rgba(15, 21, 30, 0)");
    ctx.fillStyle = tealGlow;
    ctx.fillRect(gridX, gridY, gridW, gridH);

    // Gentle top recessed inner shadow
    const topDepth = ctx.createLinearGradient(gridX, gridY, gridX, gridY + 26);
    topDepth.addColorStop(0, "rgba(5, 8, 13, 0.45)");
    topDepth.addColorStop(1, "rgba(5, 8, 13, 0)");
    ctx.fillStyle = topDepth;
    ctx.fillRect(gridX, gridY, gridW, 26);

    // Fine, elegant grid lines
    ctx.strokeStyle = "rgba(250, 245, 235, 0.075)";
    ctx.lineWidth = 1;

    for (let col = 1; col < boardCols; col += 1) {
      const lx = Math.round(gridX + col * cellSize) + 0.5;
      ctx.beginPath();
      ctx.moveTo(lx, gridY);
      ctx.lineTo(lx, gridY + gridH);
      ctx.stroke();
    }

    for (let row = 1; row < boardRows; row += 1) {
      const ly = Math.round(gridY + row * cellSize) + 0.5;
      ctx.beginPath();
      ctx.moveTo(gridX, ly);
      ctx.lineTo(gridX + gridW, ly);
      ctx.stroke();
    }

    // Draw all target Lock Zones for the active level
    const zones = getLevelConfig().zones;
    for (let z = 0; z < zones.length; z += 1) {
      const zone = zones[z];
      const zoneStatus = state.patternStatus.zones[z];
      const lockX = gridX + zone.startCol * cellSize;
      const lockY = gridY + zone.startRow * cellSize;
      const lockW = zone.cols * cellSize;
      const lockH = zone.rows * cellSize;

      ctx.fillStyle =
        zoneStatus && zoneStatus.isComplete
          ? "rgba(90, 155, 149, 0.16)"
          : "rgba(90, 155, 149, 0.08)";
      ctx.fillRect(lockX, lockY, lockW, lockH);

      for (let r = 0; r < zone.rows; r += 1) {
        for (let c = 0; c < zone.cols; c += 1) {
          const targetColor = zone.pattern[r][c];
          const cellX = lockX + c * cellSize;
          const cellY = lockY + r * cellSize;
          if (targetColor) {
            const swatch = PALETTE[targetColor];
            ctx.save();
            traceRoundedRect(cellX + 4, cellY + 4, cellSize - 8, cellSize - 8, 6);
            ctx.fillStyle = swatch ? `${swatch.base}2E` : "rgba(90, 155, 149, 0.18)";
            ctx.fill();
            ctx.strokeStyle = swatch ? `${swatch.light}88` : "rgba(122, 183, 177, 0.5)";
            ctx.lineWidth = 1.25;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      ctx.save();
      ctx.setLineDash([5, 5]);
      if (zoneStatus && zoneStatus.misplacedCount > 0) {
        ctx.strokeStyle = "rgba(242, 157, 145, 0.88)";
      } else if (zoneStatus && zoneStatus.isComplete) {
        ctx.strokeStyle = "rgba(122, 183, 177, 0.92)";
      } else {
        ctx.strokeStyle = "rgba(122, 183, 177, 0.62)";
      }
      ctx.lineWidth = 1.5;
      traceRoundedRect(lockX + 1, lockY + 1, lockW - 2, lockH - 2, 6);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle =
        zoneStatus && zoneStatus.isComplete
          ? PALETTE.teal.light
          : zoneStatus && zoneStatus.misplacedCount > 0
          ? PALETTE.coral.light
          : "rgba(250, 245, 235, 0.68)";
      ctx.font = '700 9px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textBaseline = "middle";
      drawTrackedText(zone.label, lockX + lockW / 2, lockY - 10, 1.8, "center");
    }

    // Hard-drop motion trails
    for (let i = 0; i < state.dropTrails.length; i += 1) {
      const trail = state.dropTrails[i];
      const swatch = PALETTE[trail.color];
      if (!swatch) {
        continue;
      }
      ctx.save();
      ctx.globalAlpha = trail.alpha;
      ctx.fillStyle = swatch.light;
      const tx = gridX + trail.col * cellSize + 6;
      const ty = gridY + trail.startRow * cellSize + 4;
      const th = Math.max(cellSize, (trail.endRow - trail.startRow + 1) * cellSize - 8);
      traceRoundedRect(tx, ty, cellSize - 12, th, 6);
      ctx.fill();
      ctx.restore();
    }

    // Permanently locked blocks + persistent correct/incorrect Lock Zone indicators
    for (let r = 0; r < boardRows; r += 1) {
      for (let c = 0; c < boardCols; c += 1) {
        const colorKey = state.board[r][c];
        if (!colorKey) {
          continue;
        }
        const bx = gridX + c * cellSize;
        const by = gridY + r * cellSize;
        drawBlock(bx, by, cellSize, colorKey);

        const expectation = getLockZoneExpectation(c, r);
        if (expectation === "target") {
          drawCellMatchBadge(bx, by, cellSize);
        } else if (expectation === "empty") {
          drawCellIncorrectBadge(bx, by, cellSize);
        }
      }
    }

    // Brief lock flash effect
    for (let i = 0; i < state.lockEffects.length; i += 1) {
      const fx = state.lockEffects[i];
      ctx.save();
      ctx.globalAlpha = fx.alpha;
      traceRoundedRect(
        gridX + fx.col * cellSize + 3,
        gridY + fx.row * cellSize + 3,
        cellSize - 6,
        cellSize - 6,
        7
      );
      if (fx.kind === "correct") {
        ctx.fillStyle = PALETTE.teal.light;
      } else if (fx.kind === "wrong") {
        ctx.fillStyle = PALETTE.coral.base;
      } else {
        ctx.fillStyle = "#FFFDF9";
      }
      ctx.fill();
      ctx.restore();
    }

    // Level 2 moving Sentinel hazard
    drawSentinel(gridX, gridY, cellSize);

    // Active falling shape
    if (!isModalOpen()) {
      drawActivePiece(gridX, gridY, cellSize);
    }

    // Pause overlay inside board well
    if (state.isPaused && !isModalOpen()) {
      ctx.fillStyle = "rgba(250, 245, 235, 0.84)";
      ctx.fillRect(gridX, gridY, gridW, gridH);

      ctx.save();
      ctx.fillStyle = PALETTE.brownDark;
      ctx.font = '700 22px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textBaseline = "middle";
      drawTrackedText("PAUSED", gridX + gridW / 2, gridY + gridH / 2 - 14, 3.0, "center");

      ctx.fillStyle = PALETTE.brownMid;
      ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
      drawTrackedText(
        "CLICK RESUME TO CONTINUE",
        gridX + gridW / 2,
        gridY + gridH / 2 + 16,
        1.4,
        "center"
      );
      ctx.restore();
    }

    ctx.restore();

    // Crisp outer border around the dark grid well
    ctx.save();
    traceRoundedRect(gridX, gridY, gridW, gridH, 12);
    ctx.strokeStyle = "rgba(90, 155, 149, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    if (isModalOpen()) {
      drawBoardModalOverlay();
    }
  }

  /**
   * Draws a mini-grid preview inside Target Pattern and Next Shape panels.
   */
  function drawMiniGrid(gridData, wellX, wellY, wellW, wellH, cellSize, options = {}) {
    const { highlightTargets = false } = options;
    const rows = gridData.length;
    const cols = gridData[0].length;
    const totalW = cols * cellSize;
    const totalH = rows * cellSize;
    const startX = wellX + (wellW - totalW) / 2;
    const startY = wellY + (wellH - totalH) / 2;

    ctx.save();
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cx = startX + c * cellSize;
        const cy = startY + r * cellSize;
        traceRoundedRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4, 5);
        ctx.fillStyle = "rgba(250, 245, 235, 0.03)";
        ctx.fill();
        ctx.strokeStyle = "rgba(250, 245, 235, 0.13)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.restore();

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const colorKey = gridData[r][c];
        if (colorKey) {
          const cellX = startX + c * cellSize;
          const cellY = startY + r * cellSize;
          if (highlightTargets) {
            ctx.save();
            traceRoundedRect(cellX + 1.5, cellY + 1.5, cellSize - 3, cellSize - 3, 6);
            ctx.fillStyle =
              colorKey === "gold"
                ? "rgba(229, 182, 76, 0.18)"
                : "rgba(122, 183, 177, 0.18)";
            ctx.fill();
            ctx.strokeStyle =
              colorKey === "gold"
                ? "rgba(242, 206, 117, 0.55)"
                : "rgba(122, 183, 177, 0.55)";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          }
          drawBlock(cellX, cellY, cellSize, colorKey);
        }
      }
    }
  }

  /**
   * Draws the Target Pattern(s) preview panel in the upper-right column
   * with a dark charcoal/navy surface, muted teal accents, and clear target highlights.
   */
  function drawTargetPatternPanel() {
    const { x, w } = LAYOUT.rightCol;
    const y = 48;
    const h = 344;
    const cfg = getLevelConfig();

    const cardGrad = ctx.createLinearGradient(0, y, 0, y + h);
    cardGrad.addColorStop(0, "#17212E");
    cardGrad.addColorStop(1, "#101720");

    drawPanel(x, y, w, h, 18, {
      fill: cardGrad,
      border: "rgba(90, 155, 149, 0.45)",
      borderWidth: 1.5,
      shadowColor: PALETTE.shadowStrong,
      shadowBlur: 22,
      shadowOffsetY: 8,
    });

    // Subtle top sheen
    ctx.save();
    traceRoundedRect(x + 14, y + 2, w - 28, 1.5, 1);
    ctx.fillStyle = "rgba(250, 245, 235, 0.1)";
    ctx.fill();
    ctx.restore();

    drawPanelTealAccent(x, y + 10, w, 46);

    ctx.save();
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '700 14px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    drawTrackedText(cfg.title, x + w / 2, y + 32, 2.2, "center");

    ctx.fillStyle = "rgba(250, 245, 235, 0.64)";
    ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
    drawTrackedText(cfg.subtitle, x + w / 2, y + 53, 1.4, "center");
    ctx.restore();

    const wellX = x + 24;
    const wellY = y + 72;
    const wellW = w - 48;
    const wellH = 196;

    drawPanel(wellX, wellY, wellW, wellH, 14, {
      fill: "#0D131B",
      border: "rgba(90, 155, 149, 0.28)",
      borderWidth: 1.25,
      shadowColor: "rgba(5, 8, 13, 0.45)",
      shadowBlur: 10,
      shadowOffsetY: 3,
    });

    // Subtle muted teal glow inside Target well
    ctx.save();
    traceRoundedRect(wellX, wellY, wellW, wellH, 14);
    ctx.clip();
    const wellGlow = ctx.createRadialGradient(
      wellX + wellW / 2,
      wellY + wellH / 2,
      12,
      wellX + wellW / 2,
      wellY + wellH / 2,
      wellW * 0.65
    );
    wellGlow.addColorStop(0, "rgba(90, 155, 149, 0.14)");
    wellGlow.addColorStop(0.65, "rgba(229, 182, 76, 0.04)");
    wellGlow.addColorStop(1, "rgba(13, 19, 27, 0)");
    ctx.fillStyle = wellGlow;
    ctx.fillRect(wellX, wellY, wellW, wellH);
    ctx.restore();

    if (cfg.zones.length === 1) {
      drawMiniGrid(cfg.zones[0].pattern, wellX, wellY, wellW, wellH, 38, {
        highlightTargets: true,
      });
    } else {
      // Side-by-side Zone A and Zone B target previews with independent completion indicators
      const miniCell = 28;
      const gridBoxW = 4 * miniCell;
      const gridBoxH = 4 * miniCell;
      const gap = 16;
      const startX = wellX + (wellW - (gridBoxW * 2 + gap)) / 2;
      const gridY = wellY + 56;

      for (let i = 0; i < cfg.zones.length; i += 1) {
        const zone = cfg.zones[i];
        const zStatus = state.patternStatus.zones[i];
        const boxX = startX + i * (gridBoxW + gap);

        // Header label + independent completion badge
        ctx.save();
        ctx.fillStyle =
          zStatus && zStatus.isComplete
            ? PALETTE.teal.light
            : zStatus && zStatus.misplacedCount > 0
            ? PALETTE.coral.light
            : "rgba(250, 245, 235, 0.82)";
        ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
        ctx.textBaseline = "middle";
        drawTrackedText(zone.label, boxX + gridBoxW / 2 - 10, wellY + 26, 1.4, "center");

        // Independent status indicator pill/dot
        const indX = boxX + gridBoxW / 2 + 28;
        const indY = wellY + 26;
        if (zStatus && zStatus.isComplete) {
          ctx.fillStyle = PALETTE.teal.base;
          ctx.beginPath();
          ctx.arc(indX, indY, 7, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = PALETTE.ivory;
          ctx.lineWidth = 1.8;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(indX - 3.2, indY + 0.2);
          ctx.lineTo(indX - 0.8, indY + 2.6);
          ctx.lineTo(indX + 3.4, indY - 2.4);
          ctx.stroke();
        } else if (zStatus && zStatus.misplacedCount > 0) {
          ctx.fillStyle = PALETTE.coral.base;
          ctx.beginPath();
          ctx.arc(indX, indY, 7, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = PALETTE.ivory;
          ctx.lineWidth = 1.8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(indX - 2.6, indY - 2.6);
          ctx.lineTo(indX + 2.6, indY + 2.6);
          ctx.moveTo(indX + 2.6, indY - 2.6);
          ctx.lineTo(indX - 2.6, indY + 2.6);
          ctx.stroke();
        } else {
          ctx.strokeStyle = "rgba(250, 245, 235, 0.42)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(indX, indY, 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        drawMiniGrid(zone.pattern, boxX, gridY, gridBoxW, gridBoxH, miniCell, {
          highlightTargets: true,
        });
      }
    }

    // Placement feedback & match status pill
    const pillX = x + 24;
    const pillY = y + 282;
    const pillW = w - 48;
    const pillH = 40;

    let pillFill = "#0F161F";
    let pillBorder = "rgba(90, 155, 149, 0.34)";
    let pillTextColor = "rgba(250, 245, 235, 0.88)";
    let dotColor = PALETTE.teal.light;

    if (state.feedback.kind === "correct") {
      pillFill = "#142A2B";
      pillBorder = PALETTE.teal.base;
      pillTextColor = "#A7DCD6";
      dotColor = PALETTE.teal.light;
    } else if (state.feedback.kind === "wrong") {
      pillFill = "#2B181A";
      pillBorder = PALETTE.coral.base;
      pillTextColor = "#F7B6AD";
      dotColor = PALETTE.coral.light;
    }

    drawPanel(pillX, pillY, pillW, pillH, 12, {
      fill: pillFill,
      border: pillBorder,
      borderWidth: 1.25,
      shadowColor: "rgba(5, 8, 13, 0.35)",
      shadowBlur: 8,
      shadowOffsetY: 2,
    });

    ctx.save();
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(pillX + 18, pillY + pillH / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pillTextColor;
    ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    drawTrackedText(
      state.feedback.message,
      pillX + pillW / 2 + 6,
      pillY + pillH / 2 + 0.5,
      1.1,
      "center"
    );
    ctx.restore();
  }

  /**
   * Draws the Next Shape preview panel in the lower-right column
   * with a matching dark charcoal/navy panel and illuminated preview stage.
   */
  function drawNextShapePanel() {
    const { x, w } = LAYOUT.rightCol;
    const y = 412;
    const h = 260;

    const cardGrad = ctx.createLinearGradient(0, y, 0, y + h);
    cardGrad.addColorStop(0, "#17212E");
    cardGrad.addColorStop(1, "#101720");

    drawPanel(x, y, w, h, 18, {
      fill: cardGrad,
      border: "rgba(90, 155, 149, 0.45)",
      borderWidth: 1.5,
      shadowColor: PALETTE.shadowStrong,
      shadowBlur: 22,
      shadowOffsetY: 8,
    });

    // Subtle top sheen
    ctx.save();
    traceRoundedRect(x + 14, y + 2, w - 28, 1.5, 1);
    ctx.fillStyle = "rgba(250, 245, 235, 0.1)";
    ctx.fill();
    ctx.restore();

    drawPanelTealAccent(x, y + 10, w, 46);

    ctx.save();
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '700 14px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textBaseline = "middle";
    drawTrackedText("NEXT SHAPE", x + w / 2, y + 32, 2.2, "center");

    ctx.fillStyle = "rgba(250, 245, 235, 0.64)";
    ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
    const subText =
      state.level === 2
        ? `PIECE ${Math.min(state.level2Index + 1, LEVEL2_SEQUENCE.length)} OF ${LEVEL2_SEQUENCE.length}`
        : "UPCOMING PIECE";
    drawTrackedText(subText, x + w / 2, y + 53, 1.4, "center");
    ctx.restore();

    const wellX = x + 24;
    const wellY = y + 76;
    const wellW = w - 48;
    const wellH = 160;

    drawPanel(wellX, wellY, wellW, wellH, 14, {
      fill: "#0D131B",
      border: "rgba(90, 155, 149, 0.28)",
      borderWidth: 1.25,
      shadowColor: "rgba(5, 8, 13, 0.45)",
      shadowBlur: 10,
      shadowOffsetY: 3,
    });

    // Subtle illuminated spotlight glow behind the next shape preview
    ctx.save();
    traceRoundedRect(wellX, wellY, wellW, wellH, 14);
    ctx.clip();
    const spotlight = ctx.createRadialGradient(
      wellX + wellW / 2,
      wellY + wellH / 2,
      8,
      wellX + wellW / 2,
      wellY + wellH / 2,
      wellW * 0.56
    );
    spotlight.addColorStop(0, "rgba(90, 155, 149, 0.22)");
    spotlight.addColorStop(0.5, "rgba(229, 182, 76, 0.06)");
    spotlight.addColorStop(1, "rgba(13, 19, 27, 0)");
    ctx.fillStyle = spotlight;
    ctx.fillRect(wellX, wellY, wellW, wellH);
    ctx.restore();

    const cellSize = 32;
    const empty4x4 = Array.from({ length: 4 }, () => Array(4).fill(null));
    drawMiniGrid(empty4x4, wellX, wellY, wellW, wellH, cellSize);

    if (state.nextShapeType && SHAPES[state.nextShapeType]) {
      const def = SHAPES[state.nextShapeType];
      const matrix = def.matrix;

      let minR = matrix.length;
      let maxR = -1;
      let minC = matrix[0].length;
      let maxC = -1;

      for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
          if (matrix[r][c]) {
            if (r < minR) minR = r;
            if (r > maxR) maxR = r;
            if (c < minC) minC = c;
            if (c > maxC) maxC = c;
          }
        }
      }

      const shapeCols = maxC - minC + 1;
      const shapeRows = maxR - minR + 1;
      const originX = wellX + (wellW - shapeCols * cellSize) / 2;
      const originY = wellY + (wellH - shapeRows * cellSize) / 2;

      for (let r = minR; r <= maxR; r += 1) {
        for (let c = minC; c <= maxC; c += 1) {
          if (matrix[r][c]) {
            drawBlock(
              originX + (c - minC) * cellSize,
              originY + (r - minR) * cellSize,
              cellSize,
              def.color
            );
          }
        }
      }
    } else if (state.level === 2) {
      ctx.save();
      ctx.fillStyle = "rgba(250, 245, 235, 0.72)";
      ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textBaseline = "middle";
      drawTrackedText(
        isModalOpen() ? "SEQUENCE COMPLETE" : "FINAL PIECE ACTIVE",
        wellX + wellW / 2,
        wellY + wellH / 2,
        1.5,
        "center"
      );
      ctx.restore();
    }
  }

  /**
   * Renders the full Shape Lock game screen.
   */
  function render() {
    drawBackground();
    drawTitleCard();
    drawHudPanel();
    drawActionButtons();
    drawGameBoard();
    drawTargetPatternPanel();
    drawNextShapePanel();
  }

  /**
   * Maps pointer coordinates from viewport space to the fixed 1280 x 720 canvas.
   */
  function getCanvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 1;
    const height = rect.height || 1;
    return {
      x: ((event.clientX - rect.left) * CANVAS_WIDTH) / width,
      y: ((event.clientY - rect.top) * CANVAS_HEIGHT) / height,
    };
  }

  /**
   * Checks whether a point lies inside a rectangular button.
   */
  function isPointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.w &&
      py >= rect.y &&
      py <= rect.y + rect.h
    );
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key;
    const isArrowOrSpace =
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === " " ||
      event.code === "Space";

    if (isArrowOrSpace) {
      event.preventDefault();
    }

    if (!canControlActivePiece()) {
      return;
    }

    if (key === "ArrowLeft") {
      if (!event.repeat) {
        state.keys.left = true;
        tryMoveHorizontal(-1);
        state.horizontalRepeat.dir = -1;
        state.horizontalRepeat.holdTime = 0;
        state.horizontalRepeat.repeatTime = 0;
      }
    } else if (key === "ArrowRight") {
      if (!event.repeat) {
        state.keys.right = true;
        tryMoveHorizontal(1);
        state.horizontalRepeat.dir = 1;
        state.horizontalRepeat.holdTime = 0;
        state.horizontalRepeat.repeatTime = 0;
      }
    } else if (key === "ArrowUp") {
      if (!event.repeat) {
        tryRotatePiece();
      }
    } else if (key === "ArrowDown") {
      if (!event.repeat) {
        state.keys.down = true;
        state.fallTimer = 0;
        stepDown();
      }
    } else if (key === " " || event.code === "Space") {
      if (!event.repeat) {
        hardDrop();
      }
    }
  });

  window.addEventListener("keyup", (event) => {
    if (event.key === "ArrowLeft") {
      state.keys.left = false;
    } else if (event.key === "ArrowRight") {
      state.keys.right = false;
    } else if (event.key === "ArrowDown") {
      state.keys.down = false;
    }
  });

  window.addEventListener("blur", clearHeldKeys);

  canvas.addEventListener("mousemove", (event) => {
    const pt = getCanvasPoint(event);
    const modalOpen = isModalOpen();
    const modalRects = getModalButtonRects();

    if (modalOpen && isPointInRect(pt.x, pt.y, modalRects.primary)) {
      state.hoveredButton = "modalPrimary";
      canvas.style.cursor = "pointer";
    } else if (
      state.isLevelComplete &&
      isPointInRect(pt.x, pt.y, modalRects.secondary)
    ) {
      state.hoveredButton = "modalSecondary";
      canvas.style.cursor = "pointer";
    } else if (isPointInRect(pt.x, pt.y, LAYOUT.pauseBtn) && !modalOpen) {
      state.hoveredButton = "pause";
      canvas.style.cursor = "pointer";
    } else if (isPointInRect(pt.x, pt.y, LAYOUT.restartBtn)) {
      state.hoveredButton = "restart";
      canvas.style.cursor = "pointer";
    } else {
      state.hoveredButton = null;
      canvas.style.cursor = "default";
    }
  });

  canvas.addEventListener("mouseleave", () => {
    state.hoveredButton = null;
    canvas.style.cursor = "default";
  });

  canvas.addEventListener("click", (event) => {
    const pt = getCanvasPoint(event);
    const modalOpen = isModalOpen();
    const modalRects = getModalButtonRects();

    if (modalOpen && isPointInRect(pt.x, pt.y, modalRects.primary)) {
      if (state.isLevelComplete) {
        if (state.level === 1) {
          startLevel(2, state.score);
        } else {
          startLevel(1, 0);
        }
      } else {
        restartCurrentLevel();
      }
    } else if (
      state.isLevelComplete &&
      isPointInRect(pt.x, pt.y, modalRects.secondary)
    ) {
      restartCurrentLevel();
    } else if (isPointInRect(pt.x, pt.y, LAYOUT.pauseBtn) && !modalOpen) {
      togglePause();
    } else if (isPointInRect(pt.x, pt.y, LAYOUT.restartBtn)) {
      restartCurrentLevel();
    }
  });

  startLevel(1, 0);

  let lastTimestamp = performance.now();

  function gameLoop(timestamp) {
    const dt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    update(dt);
    render();
    window.requestAnimationFrame(gameLoop);
  }

  window.requestAnimationFrame(gameLoop);
})();
