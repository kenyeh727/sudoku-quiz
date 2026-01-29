// --- Word Search Logic ---

export function generateWordSearchGrid(words: string[], size: number = 15): { grid: string[][], placedWords: string[] } {
  // Initialize empty grid
  const grid: string[][] = Array(size).fill(null).map(() => Array(size).fill(''));
  const placedWords: string[] = [];

  const directions = [
    [0, 1],   // horizontal
    [1, 0],   // vertical
    [1, 1],   // diagonal down-right
    [-1, 1],  // diagonal up-right
  ];

  for (const word of words) {
    let placed = false;
    let attempts = 0;
    const maxAttempts = 50;

    while (!placed && attempts < maxAttempts) {
      attempts++;
      const direction = directions[Math.floor(Math.random() * directions.length)];
      const [dr, dc] = direction;

      // Random start position
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);

      // Check boundary
      const endR = r + (word.length - 1) * dr;
      const endC = c + (word.length - 1) * dc;

      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

      // Check overlap
      let canPlace = true;
      for (let i = 0; i < word.length; i++) {
        const nr = r + i * dr;
        const nc = c + i * dc;
        const charAtGrid = grid[nr][nc];
        if (charAtGrid !== '' && charAtGrid !== word[i]) {
          canPlace = false;
          break;
        }
      }

      if (canPlace) {
        for (let i = 0; i < word.length; i++) {
          grid[r + i * dr][c + i * dc] = word[i];
        }
        placedWords.push(word);
        placed = true;
      }
    }
  }

  // Fill empty spaces with random letters
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }

  return { grid, placedWords };
}


// --- Sudoku Logic ---

// Simple backtracking solver to generate a valid board
function isValid(board: number[][], row: number, col: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === num) return false;
    if (board[i][col] === num) return false;
    if (board[3 * Math.floor(row / 3) + Math.floor(i / 3)][3 * Math.floor(col / 3) + i % 3] === num) return false;
  }
  return true;
}

function solveSudoku(board: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        for (let num = 1; num <= 9; num++) {
          if (isValid(board, r, c, num)) {
            board[r][c] = num;
            if (solveSudoku(board)) return true;
            board[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

export function generateSudoku(difficulty: 'Easy' | 'Medium' | 'Hard'): { grid: (number|null)[][], solution: number[][] } {
  // 1. Generate a solved board
  const solution: number[][] = Array(9).fill(0).map(() => Array(9).fill(0));
  
  // Fill diagonal 3x3 matrices first (independent)
  for(let k=0; k<9; k+=3) {
      const nums = [1,2,3,4,5,6,7,8,9].sort(() => Math.random() - 0.5);
      let idx = 0;
      for(let r=0; r<3; r++){
          for(let c=0; c<3; c++){
              solution[k+r][k+c] = nums[idx++];
          }
      }
  }
  
  solveSudoku(solution);

  // 2. Remove digits based on difficulty
  const grid = solution.map(row => [...row]); // deep copy
  let attempts = difficulty === 'Easy' ? 30 : difficulty === 'Medium' ? 45 : 55;

  while (attempts > 0) {
    let r = Math.floor(Math.random() * 9);
    let c = Math.floor(Math.random() * 9);
    while (grid[r][c] === 0) {
      r = Math.floor(Math.random() * 9);
      c = Math.floor(Math.random() * 9);
    }
    grid[r][c] = 0;
    attempts--;
  }

  return {
    solution,
    grid: grid.map(row => row.map(cell => cell === 0 ? null : cell))
  };
}
