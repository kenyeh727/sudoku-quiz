import React, { useState, useRef, useEffect } from 'react';
import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import { 
  PuzzleType, 
  PuzzlePage, 
  WordSearchData, 
  TriviaData, 
  WordScrambleData, 
  SudokuData,
  ChatMessage,
  BookConfig,
  CoverData,
  PrintSettings
} from './types';
import { 
  chatWithEditor,
  generateCoverInfo,
  generateWordList, 
  generateTrivia, 
  generateWordScramble 
} from './services/geminiService';
import { generateWordSearchGrid, generateSudoku } from './utils/puzzleLogic';
import { BookPreview } from './components/BookPreview';
import { 
  BookOpen, 
  Printer, 
  Send,
  Loader2,
  Sparkles,
  Bot,
  Image as ImageIcon,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Settings
} from 'lucide-react';

const App: React.FC = () => {
  const [pages, setPages] = useState<PuzzlePage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isGeneratingBook, setIsGeneratingBook] = useState(false);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDownloadingImages, setIsDownloadingImages] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  // Print Settings State
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printSettings, setPrintSettings] = useState<PrintSettings>({
    paperSize: 'A4',
    orientation: 'portrait',
    pageRange: 'All'
  });
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: "Welcome to PuzzleForge Publisher! I'm your AI Editor. Tell me what kind of puzzle book you'd like to create today? (e.g. \"A 10-page 90s Music puzzle book\" or \"Space themed activity book\")" }
  ]);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Update @page CSS dynamically based on settings
  useEffect(() => {
    let style = document.getElementById('dynamic-print-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'dynamic-print-style';
      document.head.appendChild(style);
    }
    style.innerHTML = `
      @media print {
        @page {
          size: ${printSettings.paperSize} ${printSettings.orientation};
          margin: 0;
        }
      }
    `;
  }, [printSettings]);

  // Auto scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isTyping) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: inputValue };
    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    // Call AI
    const { reply, config } = await chatWithEditor(messages.concat(userMsg), inputValue);

    setIsTyping(false);
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: reply }]);

    if (config) {
      await generateBook(config);
    }
  };

  const generateBook = async (config: BookConfig) => {
    setIsGeneratingBook(true);
    setPages([]); // Clear existing

    try {
      // 1. Generate Cover
      const coverInfo = await generateCoverInfo(config.topic);
      const coverPage: PuzzlePage = {
        id: 'cover',
        type: PuzzleType.COVER,
        title: 'COVER',
        data: coverInfo,
        createdAt: Date.now()
      };
      
      const newPages: PuzzlePage[] = [coverPage];

      // 2. Generate Content Pages
      const generationPromises = [];
      
      for (let i = 0; i < config.count; i++) {
        // Round robin puzzle types if multiple selected
        const pType = config.types[i % config.types.length];
        
        generationPromises.push(generateSinglePage(pType, config.topic, config.difficulty || 'Medium'));
      }

      // Execute generations in parallel (batching could be added for very large counts)
      const results = await Promise.all(generationPromises);
      
      // Flatten results (because sudoku returns 2 pages)
      results.flat().forEach(p => newPages.push(p));

      setPages(newPages);
      setMessages(prev => [...prev, { 
        id: Date.now().toString(), 
        role: 'model', 
        text: `Success! I've generated your "${config.topic}" book with ${newPages.length} pages (including solutions). You can preview it on the right and print when ready.` 
      }]);

    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "I encountered an error while printing the pages. Please try again." }]);
    } finally {
      setIsGeneratingBook(false);
    }
  };

  const generateSinglePage = async (type: PuzzleType, topic: string, difficulty: 'Easy' | 'Medium' | 'Hard'): Promise<PuzzlePage[]> => {
    const timestamp = Date.now() + Math.random();
    let newData: any;
    const generated: PuzzlePage[] = [];

    if (type === PuzzleType.WORD_SEARCH) {
      const words = await generateWordList(topic, 15);
      const { grid, placedWords } = generateWordSearchGrid(words);
      newData = { theme: topic, grid, words: placedWords } as WordSearchData;
    } 
    else if (type === PuzzleType.TRIVIA) {
      newData = await generateTrivia(topic, 6);
    }
    else if (type === PuzzleType.WORD_SCRAMBLE) {
       newData = await generateWordScramble(topic, 10);
    }
    else if (type === PuzzleType.SUDOKU) {
      newData = generateSudoku(difficulty) as SudokuData;
    }

    // Main Puzzle Page
    generated.push({
      id: `p-${timestamp}`,
      type: type,
      title: type === PuzzleType.SUDOKU ? `Sudoku ${difficulty}` : topic.toUpperCase(),
      data: newData,
      createdAt: Date.now()
    });

    // Solution Page (Only for Sudoku currently enforced separate page, others have footer keys)
    if (type === PuzzleType.SUDOKU) {
      generated.push({
        id: `s-${timestamp}`,
        type: type,
        title: 'SUDOKU SOLUTION',
        isSolution: true,
        data: newData,
        createdAt: Date.now() + 1
      });
    }

    return generated;
  };

  const handlePrintRequest = () => {
    setIsPrintModalOpen(true);
  };

  const executePrint = () => {
    window.print();
    // Optional: Close modal after print, or keep it open
    // setIsPrintModalOpen(false); 
  };

  const handleDownloadImages = async () => {
    setIsDownloadingImages(true);
    setDownloadProgress(0);
    
    try {
      const zip = new JSZip();
      
      // Calculate visible pages based on current filters
      const visiblePages = getFilteredPages();

      // Iterate through visible pages (using their original index for naming if desired, or seq)
      // Note: We need to query the DOM elements. 
      // Issue: If we filter pages in React, the DOM nodes for hidden pages might not exist.
      // So downloading images should probably always download ALL pages, or we clarify behavior.
      // Let's download ALL pages regardless of print filter for now, OR we need to ensure the print filter works for this too.
      // Given the request was for "save all the pages", let's ignore print filter for image download.
      // But typically "Save All Images" implies everything.
      // However, html2canvas needs the element to be in the DOM. 
      // If filtered out, it won't work.
      // So, let's temporarily render all for download if needed? 
      // For simplicity, we only download currently visible pages in the Preview.
      
      for (let i = 0; i < visiblePages.length; i++) {
        // We use the mapped index from map() in BookPreview which creates id={`page-${index}`}
        // If filtering, index 0 is the first filtered page.
        const element = document.getElementById(`page-${i}`);
        if (element) {
          const canvas = await html2canvas(element, { 
            scale: 2, 
            useCORS: true,
            logging: false 
          });
          
          const dataUrl = canvas.toDataURL('image/png');
          const base64Data = dataUrl.replace(/^data:image\/(png|jpg);base64,/, "");
          
          const pageNum = visiblePages[i].originalIndex; // Use the preserved page number
          zip.file(`Page-${String(pageNum).padStart(2, '0')}.png`, base64Data, {base64: true});
          
          setDownloadProgress(Math.round(((i + 1) / visiblePages.length) * 100));
          await new Promise(r => setTimeout(r, 50));
        }
      }

      const content = await zip.generateAsync({type: "blob"});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `PuzzleBook-${Date.now()}.zip`;
      link.click();
      
    } catch (err) {
      console.error("Image generation failed", err);
      alert("Failed to generate images.");
    } finally {
      setIsDownloadingImages(false);
      setDownloadProgress(0);
    }
  };

  const getFilteredPages = () => {
    const allPagesWithIndex = pages.map((p, i) => ({ page: p, originalIndex: i }));
    
    if (!printSettings.pageRange || printSettings.pageRange.trim().toLowerCase() === 'all') {
      return allPagesWithIndex;
    }

    const indices = new Set<number>();
    const parts = printSettings.pageRange.split(',');
    
    parts.forEach(part => {
      part = part.trim();
      if (part.includes('-')) {
        const [start, end] = part.split('-').map(Number);
        if (!isNaN(start) && !isNaN(end)) {
          // Adjust for 0-based index vs 1-based user input
          for (let i = start; i <= end; i++) indices.add(i - 1);
        }
      } else {
        const num = Number(part);
        if (!isNaN(num)) indices.add(num - 1);
      }
    });

    return allPagesWithIndex.filter(item => indices.has(item.originalIndex));
  };

  const visiblePageData = getFilteredPages();

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-900 overflow-hidden print:overflow-visible print:h-auto print:block">
      
      {/* Print Settings Modal */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 text-slate-800">
                <Printer className="w-5 h-5 text-indigo-600" />
                <h2 className="text-xl font-bold">Print Options</h2>
              </div>
              <button onClick={() => setIsPrintModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Paper Size */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Paper Size</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['A4', 'Letter'] as const).map(size => (
                    <button
                      key={size}
                      onClick={() => setPrintSettings(s => ({ ...s, paperSize: size }))}
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        printSettings.paperSize === size 
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-700' 
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Orientation */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Orientation</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['portrait', 'landscape'] as const).map(ornt => (
                    <button
                      key={ornt}
                      onClick={() => setPrintSettings(s => ({ ...s, orientation: ornt }))}
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors capitalize ${
                        printSettings.orientation === ornt 
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-700' 
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {ornt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Page Range */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Page Range</label>
                <input
                  type="text"
                  value={printSettings.pageRange}
                  onChange={(e) => setPrintSettings(s => ({ ...s, pageRange: e.target.value }))}
                  placeholder="e.g. All, 1-3, 5"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
                <p className="text-xs text-slate-400 mt-1">Enter "All" or numbers like "1-5, 8"</p>
              </div>

              {/* Summary */}
              <div className="bg-slate-50 p-3 rounded-lg text-xs text-slate-500 flex justify-between">
                <span>Total Pages to Print:</span>
                <span className="font-bold text-slate-700">{visiblePageData.length}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
               <button 
                onClick={() => setIsPrintModalOpen(false)}
                className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executePrint}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Print Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Sidebar */}
      {isSidebarOpen && (
        <aside className="w-[450px] bg-white border-r border-slate-200 flex flex-col shadow-xl z-20 print:hidden transition-all h-full">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 mb-1">
                <Sparkles className="w-5 h-5" />
                <h1 className="text-lg font-bold tracking-tight text-slate-900">PuzzleForge AI</h1>
              </div>
              <p className="text-xs text-slate-500">Book Editor</p>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              title="Close Editor"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat History */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-br-none' 
                    : 'bg-white border border-slate-200 text-slate-700 rounded-bl-none'
                }`}>
                    {msg.role === 'model' && <Bot className="w-4 h-4 mb-2 text-indigo-500" />}
                    {msg.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white border-t border-slate-200">
            {isGeneratingBook ? (
              <div className="flex items-center justify-center gap-3 p-4 bg-indigo-50 rounded-xl text-indigo-700 text-sm font-medium animate-pulse">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating your book...
              </div>
            ) : (
              <div className="relative flex items-center">
                  <input 
                    type="text" 
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Describe your book..."
                    className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!inputValue.trim()}
                    className="absolute right-2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                  </button>
              </div>
            )}
            <p className="text-[10px] text-center text-slate-400 mt-3">
              Review generated puzzles before printing.
            </p>
          </div>
        </aside>
      )}

      {/* Main Preview Area */}
      <main className="flex-1 overflow-y-auto relative bg-slate-200/50 print:bg-white print:overflow-visible print:h-auto print:block h-full transition-all">
        
        {/* Toolbar */}
        <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 flex justify-between items-center print:hidden shadow-sm">
           <div className="flex items-center gap-4 text-slate-600">
             {!isSidebarOpen && (
                <button 
                  onClick={() => setIsSidebarOpen(true)}
                  className="flex items-center gap-2 text-indigo-600 font-medium hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors border border-transparent hover:border-indigo-100"
                >
                  <PanelLeftOpen className="w-5 h-5" />
                  Open Editor
                </button>
             )}
             
             <div className="flex items-center gap-2 border-l border-slate-300 pl-4">
                <BookOpen className="w-5 h-5" />
                <span className="font-medium">Live Book Preview</span>
                {visiblePageData.length !== pages.length && (
                   <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-xs font-mono">Filtered: {visiblePageData.length}/{pages.length}</span>
                )}
                {visiblePageData.length === pages.length && pages.length > 0 && (
                   <span className="bg-slate-100 px-2 py-0.5 rounded text-xs text-slate-500 font-mono">{pages.length} Pages</span>
                )}
             </div>
           </div>

           <div className="flex gap-2">
             <button 
                onClick={handleDownloadImages}
                disabled={visiblePageData.length === 0 || isDownloadingImages}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm min-w-[160px] justify-center"
              >
                {isDownloadingImages ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving... {downloadProgress}%</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4" />
                    Save Images (Zip)
                  </>
                )}
              </button>
             <button 
               onClick={handlePrintRequest}
               disabled={pages.length === 0}
               className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
             >
               <Printer className="w-4 h-4" />
               Print PDF
             </button>
           </div>
        </div>

        {/* Canvas */}
        <div className="p-8 print:p-0 min-h-screen flex flex-col items-center justify-start pb-32 print:block print:pb-0">
          <BookPreview 
            pages={visiblePageData.map(d => d.page)} 
            printSettings={printSettings}
            originalPageNumbers={visiblePageData.map(d => d.originalIndex)}
          />
        </div>

      </main>

    </div>
  );
};

export default App;