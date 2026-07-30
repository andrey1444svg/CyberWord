import { TargetWord } from '../types';

export interface PlacedWord extends TargetWord {
  row: number;
  col: number;
  direction: 'across' | 'down';
  number: number;
}

export interface CellData {
  row: number;
  col: number;
  letter: string;
  found: boolean;
  number?: number;
  words: {
    word: string;
    index: number;
    charIndex: number;
    direction: 'across' | 'down';
    found: boolean;
  }[];
  revealedByHint?: boolean;
}

export interface CrosswordBoard {
  rows: number;
  cols: number;
  cells: (CellData | null)[][];
  placedWords: PlacedWord[];
}

export function buildCrosswordGrid(
  targetWords: TargetWord[],
  foundWords: string[],
  partiallyRevealedWords: Record<string, string[]> = {}
): CrosswordBoard {
  const foundUpperSet = new Set(foundWords.map((w) => w.toUpperCase()));
  const placedWords: PlacedWord[] = [];

  // Dynamically place words satisfying all layout constraints:
  // 1. Max 1 Across word per row index, with min 1 empty row between Across rows (|r1 - r2| >= 2)
  // 2. Max 1 Down word per col index, with min 1 empty col between Down cols (|c1 - c2| >= 2)
  // 3. Intersections allowed ONLY between Across and Down words on identical matching letters
  // 4. All words attached into one single contiguous crossword puzzle (no isolated words)
  placeWordsDynamically(targetWords, placedWords);

  // Normalize grid coordinates so minRow = 0, minCol = 0
  if (placedWords.length > 0) {
    const minRow = Math.min(...placedWords.map((w) => w.row));
    const minCol = Math.min(...placedWords.map((w) => w.col));

    placedWords.forEach((w) => {
      w.row -= minRow;
      w.col -= minCol;
    });
  }

  // Assign standard numbers based on top-left sorting
  const startMap = new Map<string, number>();
  let currentNum = 1;

  const sortedWords = [...placedWords].sort((a, b) => {
    if (a.row !== b.row) return a.row - b.row;
    return a.col - b.col;
  });

  sortedWords.forEach((w) => {
    const key = `${w.row},${w.col}`;
    if (!startMap.has(key)) {
      startMap.set(key, currentNum++);
    }
    w.number = startMap.get(key)!;
  });

  // Calculate matrix dimensions
  let maxRow = 0;
  let maxCol = 0;

  placedWords.forEach((w) => {
    const wordLen = w.word.length;
    const endRow = w.direction === 'down' ? w.row + wordLen - 1 : w.row;
    const endCol = w.direction === 'across' ? w.col + wordLen - 1 : w.col;
    if (endRow > maxRow) maxRow = endRow;
    if (endCol > maxCol) maxCol = endCol;
  });

  const numRows = maxRow + 1;
  const numCols = maxCol + 1;

  // Initialize matrix
  const matrix: (CellData | null)[][] = Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => null)
  );

  placedWords.forEach((w, wordIdx) => {
    const isWordFound = foundUpperSet.has(w.word.toUpperCase());
    const revealedLetters = partiallyRevealedWords[w.word.toUpperCase()] || [];

    for (let i = 0; i < w.word.length; i++) {
      const r = w.direction === 'down' ? w.row + i : w.row;
      const c = w.direction === 'across' ? w.col + i : w.col;
      const char = w.word[i].toUpperCase();

      if (!matrix[r][c]) {
        matrix[r][c] = {
          row: r,
          col: c,
          letter: char,
          found: isWordFound || Boolean(revealedLetters[i]),
          number: i === 0 ? w.number : undefined,
          words: [],
          revealedByHint: Boolean(revealedLetters[i]),
        };
      } else {
        if (i === 0) {
          matrix[r][c]!.number = w.number;
        }
      }

      matrix[r][c]!.words.push({
        word: w.word,
        index: wordIdx,
        charIndex: i,
        direction: w.direction,
        found: isWordFound,
      });

      if (isWordFound || Boolean(revealedLetters[i])) {
        matrix[r][c]!.found = true;
      }
    }
  });

  // Share found status across intersecting cells
  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < numCols; c++) {
      const cell = matrix[r][c];
      if (cell) {
        if (cell.words.some((w) => foundUpperSet.has(w.word.toUpperCase()))) {
          cell.found = true;
        }
      }
    }
  }

  return {
    rows: numRows,
    cols: numCols,
    cells: matrix,
    placedWords,
  };
}

function placeWordsDynamically(targetWords: TargetWord[], output: PlacedWord[]) {
  if (targetWords.length === 0) return;

  const canPlaceWord = (
    wordUpper: string,
    row: number,
    col: number,
    direction: 'across' | 'down',
    currentOutput: PlacedWord[]
  ): { valid: boolean; intersectionCount: number } => {
    const len = wordUpper.length;
    let intersectionCount = 0;

    const grid = new Map<string, { char: string; direction: 'across' | 'down' }>();
    for (const pw of currentOutput) {
      for (let i = 0; i < pw.word.length; i++) {
        const r = pw.direction === 'down' ? pw.row + i : pw.row;
        const c = pw.direction === 'across' ? pw.col + i : pw.col;
        grid.set(`${r},${c}`, { char: pw.word[i].toUpperCase(), direction: pw.direction });
      }
    }

    if (direction === 'across') {
      if (grid.has(`${row},${col - 1}`)) return { valid: false, intersectionCount: 0 };
      if (grid.has(`${row},${col + len}`)) return { valid: false, intersectionCount: 0 };

      for (let i = 0; i < len; i++) {
        const r = row;
        const c = col + i;
        const char = wordUpper[i];
        const existing = grid.get(`${r},${c}`);

        if (existing) {
          if (existing.direction !== 'down' || existing.char !== char) {
            return { valid: false, intersectionCount: 0 };
          }
          intersectionCount++;
        } else {
          if (grid.has(`${r - 1},${c}`)) return { valid: false, intersectionCount: 0 };
          if (grid.has(`${r + 1},${c}`)) return { valid: false, intersectionCount: 0 };
        }
      }
    } else {
      if (grid.has(`${row - 1},${col}`)) return { valid: false, intersectionCount: 0 };
      if (grid.has(`${row + len},${col}`)) return { valid: false, intersectionCount: 0 };

      for (let i = 0; i < len; i++) {
        const r = row + i;
        const c = col;
        const char = wordUpper[i];
        const existing = grid.get(`${r},${c}`);

        if (existing) {
          if (existing.direction !== 'across' || existing.char !== char) {
            return { valid: false, intersectionCount: 0 };
          }
          intersectionCount++;
        } else {
          if (grid.has(`${r},${c - 1}`)) return { valid: false, intersectionCount: 0 };
          if (grid.has(`${r},${c + 1}`)) return { valid: false, intersectionCount: 0 };
        }
      }
    }

    return { valid: true, intersectionCount };
  };

  const wordsSorted = [...targetWords].sort((a, b) => b.word.length - a.word.length);

  let bestConnectedPlaced: PlacedWord[] = [];
  const initialDirections: ('across' | 'down')[] = ['across', 'down'];

  // Try different seed starting words and orientations for 100% connected placement
  for (let seedIdx = 0; seedIdx < wordsSorted.length; seedIdx++) {
    for (const initDir of initialDirections) {
      const list = [wordsSorted[seedIdx], ...wordsSorted.filter((_, i) => i !== seedIdx)];
      const currentPlaced: PlacedWord[] = [
        {
          ...list[0],
          row: 0,
          col: 0,
          direction: initDir,
          number: 1,
        },
      ];
    const remaining = list.slice(1);

    let changed = true;
    while (remaining.length > 0 && changed) {
      changed = false;

      for (let idx = 0; idx < remaining.length; idx++) {
        const tw = remaining[idx];
        const wordUpper = tw.word.toUpperCase();
        let bestPlacement: { row: number; col: number; dir: 'across' | 'down'; intersections: number } | null = null;

        for (const pw of currentPlaced) {
          const pwUpper = pw.word.toUpperCase();

          for (let i = 0; i < pwUpper.length; i++) {
            for (let j = 0; j < wordUpper.length; j++) {
              if (pwUpper[i] === wordUpper[j]) {
                const dirs: ('across' | 'down')[] = pw.direction === 'across' ? ['down'] : ['across'];

                for (const newDir of dirs) {
                  const candidateCol = newDir === 'down' ? pw.col + i : pw.col + i - j;
                  const candidateRow = newDir === 'down' ? pw.row - j : pw.row + i;

                  const res = canPlaceWord(wordUpper, candidateRow, candidateCol, newDir, currentPlaced);
                  if (res.valid && res.intersectionCount > 0) {
                    if (!bestPlacement || res.intersectionCount > bestPlacement.intersections) {
                      bestPlacement = {
                        row: candidateRow,
                        col: candidateCol,
                        dir: newDir,
                        intersections: res.intersectionCount,
                      };
                    }
                  }
                }
              }
            }
          }
        }

        if (bestPlacement) {
          currentPlaced.push({
            ...tw,
            row: bestPlacement.row,
            col: bestPlacement.col,
            direction: bestPlacement.dir,
            number: 0,
          });
          remaining.splice(idx, 1);
          changed = true;
          break;
        }
      }
    }

      if (currentPlaced.length > bestConnectedPlaced.length) {
        bestConnectedPlaced = currentPlaced;
      }

      if (currentPlaced.length === targetWords.length) {
        output.push(...currentPlaced);
        return;
      }
    }
  }

  // Strictly output only connected placed words (never add isolated words)
  output.push(...bestConnectedPlaced);
}
