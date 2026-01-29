import React from 'react';
import { PuzzlePage, PuzzleType, WordSearchData, TriviaData, WordScrambleData, SudokuData, CoverData, PrintSettings } from '../types';

interface Props {
  pages: PuzzlePage[];
  printSettings?: PrintSettings;
  originalPageNumbers?: number[]; // To preserve page numbers when filtering
}

const BackgroundPattern = ({ type }: { type: PuzzleType }) => {
  const common = "absolute inset-0 pointer-events-none -z-10 opacity-[0.03] select-none";
  
  switch (type) {
    case PuzzleType.WORD_SEARCH:
      return (
        <div className={`${common} flex flex-wrap gap-4 p-8 items-center justify-center overflow-hidden font-mono text-4xl font-bold`}>
          {Array.from({ length: 400 }).map((_, i) => (
            <span key={i}>{String.fromCharCode(65 + Math.floor(Math.random() * 26))}</span>
          ))}
        </div>
      );
    case PuzzleType.TRIVIA:
      return (
        <div className={`${common} overflow-hidden`}>
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="qpattern" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                <text x="20" y="50" fontSize="40" fill="currentColor" fontFamily="serif">?</text>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#qpattern)" />
          </svg>
        </div>
      );
    case PuzzleType.WORD_SCRAMBLE:
      return (
        <div className={`${common} flex flex-wrap gap-8 p-12 items-center justify-center rotate-12`}>
          {Array.from({ length: 150 }).map((_, i) => (
            <span key={i} className="text-6xl font-serif">{"ABC".split("")[i%3]}</span>
          ))}
        </div>
      );
    case PuzzleType.SUDOKU:
      return (
        <div className={`${common}`}>
          <div className="absolute inset-0 border-[100px] border-slate-100 opacity-20 -rotate-45 scale-150"></div>
          <div className="absolute inset-0 flex items-center justify-center text-[20rem] font-serif font-bold opacity-10">9</div>
        </div>
      );
    default:
      return null;
  }
};

const Header = ({ title, subtitle, isSolution }: { title: string, subtitle: string, isSolution?: boolean }) => (
  <div className="mb-10 text-center relative">
    {isSolution && (
      <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-slate-900 text-white text-[10px] font-bold uppercase tracking-[0.3em] rounded-full">
        Answer Key
      </div>
    )}
    <h2 className="text-4xl font-serif font-bold uppercase tracking-wider mb-2 text-slate-900">{title}</h2>
    <div className="flex items-center justify-center gap-4">
      <div className="h-px bg-slate-300 w-12"></div>
      <p className="italic text-slate-500 font-medium font-serif">{subtitle}</p>
      <div className="h-px bg-slate-300 w-12"></div>
    </div>
  </div>
);

const Footer = ({ pageNum, children }: { pageNum: number, children?: React.ReactNode }) => (
  <div className="mt-auto pt-8">
    {children && (
      <div className="mb-4 pt-4 border-t border-slate-100">
         <p className="text-[10px] font-bold uppercase text-slate-300 mb-2 tracking-widest text-center">Solutions Ref (Upside Down)</p>
         <div className="rotate-180 origin-center opacity-40 hover:opacity-100 transition-opacity">
           {children}
         </div>
      </div>
    )}
    <div className="flex justify-between items-end text-xs font-mono text-slate-400 mt-2">
       <span>PuzzleForge Edition</span>
       <span>Page {pageNum}</span>
    </div>
  </div>
);

const CoverRender = ({ data }: { data: CoverData }) => (
  <div className="flex-1 flex flex-col items-center justify-between py-16 text-center h-full border-[12px] border-double border-slate-800 p-8">
    <div className="space-y-6">
      <div className="w-20 h-2 bg-slate-800 mx-auto"></div>
      <h1 className="text-6xl font-serif font-black text-slate-900 leading-tight uppercase tracking-tight">{data.title}</h1>
      <p className="text-2xl font-light text-slate-600 uppercase tracking-[0.2em]">{data.subtitle}</p>
    </div>

    <div className="relative w-64 h-64 flex items-center justify-center">
      <div className="absolute inset-0 border-[2px] border-slate-200 rotate-45"></div>
      <div className="absolute inset-0 border-[2px] border-slate-300 -rotate-12"></div>
      <div className="text-8xl font-serif text-slate-200 opacity-50">?</div>
    </div>

    <div className="space-y-8">
      <p className="text-lg font-serif italic text-slate-500 max-w-md mx-auto leading-relaxed">
        {data.description}
      </p>
      <div>
        <div className="w-12 h-1 bg-slate-300 mx-auto mb-4"></div>
        <p className="font-bold uppercase tracking-widest text-xs text-slate-400">Created By</p>
        <p className="text-xl font-bold text-slate-800 mt-1">{data.author}</p>
      </div>
    </div>
  </div>
);

const WordSearchRender = ({ data }: { data: WordSearchData }) => (
  <div className="flex-1 flex flex-col items-center">
    <div className="border-[3px] border-slate-900 p-2 mb-10 bg-white shadow-xl">
      <div className="grid gap-0 border border-slate-200 bg-white" style={{ gridTemplateColumns: `repeat(${data.grid.length}, minmax(0, 1fr))` }}>
        {data.grid.map((row, r) => (
          row.map((letter, c) => (
            <div key={`${r}-${c}`} className="w-9 h-9 flex items-center justify-center font-mono text-lg font-bold uppercase leading-none text-slate-800">
              {letter}
            </div>
          ))
        ))}
      </div>
    </div>

    <div className="w-full max-w-[170mm] bg-white/60 backdrop-blur-sm p-6 rounded-lg border border-slate-100">
      <h3 className="text-xs font-bold uppercase tracking-widest border-b-2 border-slate-200 mb-4 pb-2 text-slate-700">Hidden Words Bank</h3>
      <div className="grid grid-cols-3 gap-y-4 gap-x-8">
        {data.words.map((word, i) => (
          <div key={i} className="flex items-center text-sm">
            <div className="w-4 h-4 border border-slate-300 mr-3 rounded-[1px] bg-white flex-shrink-0"></div>
            <span className="font-serif tracking-wide text-slate-800 font-medium">{word}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const TriviaRender = ({ data }: { data: TriviaData }) => (
  <div className="flex-1 flex flex-col justify-start space-y-10 px-8">
      {data.questions.map((q, i) => (
        <div key={i} className="break-inside-avoid relative">
          <div className="flex gap-6">
             <span className="text-3xl font-serif font-bold text-slate-200 leading-none select-none">{String(i + 1).padStart(2, '0')}</span>
             <div className="flex-1">
                <p className="text-xl font-medium mb-4 text-slate-800 leading-snug font-serif">{q.question}</p>
                <div className="grid grid-cols-2 gap-x-12 gap-y-3">
                  {q.options.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center group">
                      <div className="w-5 h-5 border-2 border-slate-200 rounded-full mr-4 group-hover:border-indigo-400 transition-colors bg-white"></div>
                      <span className="text-slate-600 font-serif text-lg">{opt}</span>
                    </div>
                  ))}
                </div>
             </div>
          </div>
        </div>
      ))}
  </div>
);

const ScrambleRender = ({ data }: { data: WordScrambleData }) => (
  <div className="flex-1 flex flex-col items-center">
    <div className="w-full max-w-xl space-y-8 mt-4">
      {data.pairs.map((item, i) => (
        <div key={i} className="flex items-end justify-between gap-6 group">
           <div className="flex items-center gap-6">
              <span className="text-slate-200 font-bold font-serif text-2xl w-8 text-right italic">{i+1}</span>
              <span className="font-mono text-2xl tracking-[0.3em] font-bold text-slate-800 uppercase bg-slate-50 px-3 py-1 rounded">{item.scrambled}</span>
           </div>
           <div className="flex-1 border-b-2 border-slate-200 mb-2 h-full min-w-[120px]"></div>
           <div className="w-10 h-10 border-2 border-slate-100 rounded-lg bg-white shadow-inner"></div>
        </div>
      ))}
    </div>
    
    <div className="mt-16 p-8 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-center max-w-md backdrop-blur-sm">
        <p className="text-indigo-900/60 italic font-serif text-lg">Unscramble the characters to uncover the secrets of this topic.</p>
    </div>
  </div>
);

const SudokuRender = ({ data, isSolution }: { data: SudokuData, isSolution?: boolean }) => (
  <div className="flex-1 flex flex-col items-center justify-center -mt-4">
      <div className={`border-[6px] border-slate-900 grid grid-cols-9 w-[150mm] h-[150mm] shadow-2xl box-content bg-white overflow-hidden ${isSolution ? 'opacity-90' : ''}`}>
        {data.solution.map((row, r) => (
          row.map((val, c) => {
            const isRightBlockEdge = (c + 1) % 3 === 0 && c !== 8;
            const isBottomBlockEdge = (r + 1) % 3 === 0 && r !== 8;
            const isOriginal = data.grid[r][c] !== null;
            
            return (
              <div 
                key={`${r}-${c}`} 
                className={`
                  flex items-center justify-center text-4xl font-serif
                  ${isRightBlockEdge ? 'border-r-[4px] border-r-slate-900' : 'border-r border-r-slate-300'}
                  ${isBottomBlockEdge ? 'border-b-[4px] border-b-slate-900' : 'border-b border-b-slate-300'}
                  ${c === 8 ? 'border-r-0' : ''}
                  ${r === 8 ? 'border-b-0' : ''}
                  ${!isOriginal && isSolution ? 'bg-indigo-50/30' : 'bg-white'}
                `}
              >
                {isSolution ? (
                  <span className={`${isOriginal ? 'font-black text-slate-900' : 'font-medium text-indigo-600 italic'}`}>{val}</span>
                ) : (
                  <span className={isOriginal ? 'font-bold text-slate-900' : 'invisible'}>{val}</span>
                )}
              </div>
            );
          })
        ))}
      </div>
      
      <div className="mt-12 text-center max-w-[150mm]">
        {isSolution ? (
          <p className="text-slate-400 font-serif italic text-lg uppercase tracking-widest">Master Key - Confirmed</p>
        ) : (
          <p className="text-slate-500 font-serif italic text-lg">Use the power of deduction to fill the empty chambers.</p>
        )}
      </div>
  </div>
);

export const BookPreview: React.FC<Props> = ({ pages, printSettings, originalPageNumbers }) => {
  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400">
        <div className="text-center">
          <p className="text-lg">Your book is currently empty.</p>
          <p className="text-sm">Chat with the Editor to build your book.</p>
        </div>
      </div>
    );
  }

  // Determine Dimensions
  const size = printSettings?.paperSize || 'A4';
  const orientation = printSettings?.orientation || 'portrait';

  // Base dimensions styles
  let dimsClass = "w-[210mm] h-[297mm]"; // Default A4 Portrait
  if (size === 'A4') {
    dimsClass = orientation === 'portrait' ? "w-[210mm] h-[297mm]" : "w-[297mm] h-[210mm]";
  } else if (size === 'Letter') {
    dimsClass = orientation === 'portrait' ? "w-[215.9mm] h-[279.4mm]" : "w-[279.4mm] h-[215.9mm]";
  }

  const PAGE_CLASS = `${dimsClass} bg-white shadow-lg mx-auto mb-8 p-[20mm] print:shadow-none print:mb-0 print:w-full print:h-screen print:p-[20mm] overflow-hidden relative flex flex-col text-slate-900 z-10 box-border transition-all duration-300`;

  return (
    <div className="print:w-full">
      {pages.map((page, index) => (
        <div id={`page-${index}`} key={page.id} className={`${PAGE_CLASS} page-break`}>
          <BackgroundPattern type={page.type} />
          
          {page.type === PuzzleType.COVER ? (
             <CoverRender data={page.data as CoverData} />
          ) : (
            <>
              <Header 
                title={page.title} 
                isSolution={page.isSolution}
                subtitle={
                  page.type === PuzzleType.SUDOKU 
                  ? `Difficulty Profile: ${(page.data as SudokuData).difficulty}` 
                  : (page.data as any).theme || "Special Interest Edition"
                } 
              />
              
              {page.type === PuzzleType.WORD_SEARCH && <WordSearchRender data={page.data as WordSearchData} />}
              {page.type === PuzzleType.TRIVIA && <TriviaRender data={page.data as TriviaData} />}
              {page.type === PuzzleType.WORD_SCRAMBLE && <ScrambleRender data={page.data as WordScrambleData} />}
              {page.type === PuzzleType.SUDOKU && <SudokuRender data={page.data as SudokuData} isSolution={page.isSolution} />}
              
              <Footer pageNum={originalPageNumbers ? originalPageNumbers[index] : index}>
                {/* Minimal solution key for pages that are puzzles themselves */}
                {!page.isSolution && page.type === PuzzleType.TRIVIA && (
                  <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center text-[10px] text-slate-400 font-mono">
                      {(page.data as TriviaData).questions.map((q, i) => (
                        <span key={i}><span className="font-bold">{i+1}:</span> {q.options[q.correctAnswerIndex]}</span>
                      ))}
                  </div>
                )}
                
                {!page.isSolution && page.type === PuzzleType.WORD_SCRAMBLE && (
                  <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center text-[10px] text-slate-400 font-mono">
                      {(page.data as WordScrambleData).pairs.map((p, i) => (
                        <span key={i}><span className="font-bold">{i+1}:</span> {p.original}</span>
                      ))}
                  </div>
                )}
              </Footer>
            </>
          )}
        </div>
      ))}
    </div>
  );
};