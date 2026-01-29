export enum PuzzleType {
  COVER = 'COVER',
  WORD_SEARCH = 'WORD_SEARCH',
  TRIVIA = 'TRIVIA',
  WORD_SCRAMBLE = 'WORD_SCRAMBLE',
  SUDOKU = 'SUDOKU'
}

export interface WordSearchData {
  grid: string[][];
  words: string[];
  theme: string;
}

export interface TriviaQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number; // 0-3
}

export interface TriviaData {
  theme: string;
  questions: TriviaQuestion[];
}

export interface WordScrambleData {
  theme: string;
  pairs: { original: string; scrambled: string }[];
}

export interface SudokuData {
  difficulty: 'Easy' | 'Medium' | 'Hard';
  grid: (number | null)[][]; // The playable grid
  solution: number[][]; // The solved grid
}

export interface CoverData {
  title: string;
  subtitle: string;
  author: string;
  description: string;
  theme: string;
}

export interface PuzzlePage {
  id: string;
  type: PuzzleType;
  title: string;
  isSolution?: boolean;
  data: WordSearchData | TriviaData | WordScrambleData | SudokuData | CoverData;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface BookConfig {
  topic: string;
  count: number;
  types: PuzzleType[];
  difficulty?: 'Easy' | 'Medium' | 'Hard';
}

export type PaperSize = 'A4' | 'Letter';
export type Orientation = 'portrait' | 'landscape';

export interface PrintSettings {
  paperSize: PaperSize;
  orientation: Orientation;
  pageRange: string;
}