import React, { useState, useEffect, useRef } from 'react';
import { Play, Printer, RefreshCw, Check, X, ArrowLeft } from 'lucide-react';

// --- Constants & Helper Functions ---

const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const OPERATIONS = [
  { id: 'multiply', label: 'Multiplication (×)', symbol: '×' },
  { id: 'divide', label: 'Division (÷)', symbol: '÷' },
  { id: 'add', label: 'Addition (+)', symbol: '+' },
  { id: 'subtract', label: 'Subtraction (-)', symbol: '-' },
];

const COUNTS = [20, 40, 80];

const generateWorksheet = (config) => {
  const questions = [];
  let numberPool = [];

  // 1. Determine the pool of numbers based on Include/Exclude
  if (config.filterType === 'include') {
    numberPool = config.selectedNumbers.length > 0 ? config.selectedNumbers : NUMBERS;
  } else {
    numberPool = NUMBERS.filter(n => !config.selectedNumbers.includes(n));
  }
  
  // Fallback if pool is empty
  if (numberPool.length === 0) numberPool = NUMBERS;

  const allNumbers = config.includeNegative ? [...Array(25).keys()].map(x => x - 12) : [...Array(13).keys()]; // Simple pool for the "other" term if unrestricted

  for (let i = 0; i < config.count; i++) {
    // Pick random operation from selected
    const opType = config.operations[Math.floor(Math.random() * config.operations.length)];
    
    let num1, num2, answer, symbol;

    // Helper to get random from array
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    // Helper to get random integer range
    const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    const term1Val = pick(numberPool); // The number from our specific checklist
    const term2Val = config.termLogic === 'restrict_both' ? pick(numberPool) : randInt(1, 12);

    switch (opType) {
      case 'multiply':
        symbol = '×';
        // If restrict term 2, term 1 is random, term 2 is from pool
        // If restrict term 1 (default logic usually), we make sure one of them is from pool
        if (config.termLogic === 'term2') {
           num1 = randInt(1, 12);
           num2 = term1Val;
        } else {
           num1 = term1Val;
           num2 = term2Val;
        }
        answer = num1 * num2;
        break;

      case 'divide':
        symbol = '÷';
        // Logic: result * divisor = dividend
        // We build the multiplication first, then reverse it so division is clean
        let divisor = term1Val;
        let quotient = term2Val;
        
        // If we are restricting specific terms, we need to map them to Dividend / Divisor = Quotient
        // Usually "Practice 7s" in division means dividing BY 7 or answer is 7.
        
        if (config.termLogic === 'term2') {
            divisor = term1Val; // Fixed divisor
            quotient = randInt(1, 12);
        } else {
            divisor = term1Val;
            quotient = term2Val; 
        }
        
        num1 = divisor * quotient; // The big number
        num2 = divisor;
        answer = quotient;
        break;

      case 'add':
        symbol = '+';
        num1 = term1Val;
        num2 = term2Val;
        answer = num1 + num2;
        break;

      case 'subtract':
        symbol = '-';
        // Ensure non-negative if needed
        if (!config.includeNegative) {
           let a = term1Val;
           let b = term2Val;
           if (a < b) [a, b] = [b, a]; // Swap to ensure positive result
           num1 = a;
           num2 = b;
        } else {
           num1 = term1Val;
           num2 = term2Val;
        }
        answer = num1 - num2;
        break;
        
      default: break;
    }

    questions.push({
      id: i,
      num1,
      num2,
      symbol,
      answer,
      userAnswer: '',
      status: 'unanswered', // unanswered, correct, incorrect
      opType
    });
  }

  return questions;
};

// --- Components ---

// 1. Configuration Screen
const ConfigScreen = ({ onStart }) => {
  const [config, setConfig] = useState({
    filterType: 'include', // include | exclude
    termLogic: 'term1', // term1 (Standard), term2 (Restrict 2nd), restrict_both
    selectedNumbers: [],
    includeNegative: false,
    count: 20,
    operations: ['multiply'],
    layout: 'horizontal', // horizontal | vertical
    mode: 'online' // online | print
  });

  const toggleNumber = (num) => {
    setConfig(prev => ({
      ...prev,
      selectedNumbers: prev.selectedNumbers.includes(num)
        ? prev.selectedNumbers.filter(n => n !== num)
        : [...prev.selectedNumbers, num]
    }));
  };

  const toggleOperation = (op) => {
    setConfig(prev => {
      const newOps = prev.operations.includes(op)
        ? prev.operations.filter(o => o !== op)
        : [...prev.operations, op];
      // Prevent empty operations
      return { ...prev, operations: newOps.length ? newOps : ['multiply'] };
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800 flex items-center justify-center">
      <div className="max-w-4xl w-full bg-white rounded-xl shadow-xl overflow-hidden border border-slate-200">
        <div className="bg-blue-600 p-6 text-white">
          <h1 className="text-3xl font-bold">Math Worksheet Generator</h1>
          <p className="opacity-90">Customize your practice session for screen or print.</p>
        </div>

        <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left Column: Numbers */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold border-b pb-2 text-slate-700">1. Number Selection</h2>
            
            <div className="space-y-3">
              <div className="flex gap-4 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    checked={config.filterType === 'include'} 
                    onChange={() => setConfig({...config, filterType: 'include'})}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span>Include Selected</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    checked={config.filterType === 'exclude'} 
                    onChange={() => setConfig({...config, filterType: 'exclude'})}
                    className="w-4 h-4 text-red-600"
                  />
                  <span>Exclude Selected</span>
                </label>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {NUMBERS.map(num => (
                  <button
                    key={num}
                    onClick={() => toggleNumber(num)}
                    className={`
                      p-3 rounded-lg font-medium transition-all text-sm sm:text-base
                      ${config.selectedNumbers.includes(num) 
                        ? (config.filterType === 'include' ? 'bg-blue-100 ring-2 ring-blue-500 text-blue-700' : 'bg-red-100 ring-2 ring-red-500 text-red-700') 
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}
                    `}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                 <label className="block text-sm font-medium text-slate-700 mb-1">Restriction Logic</label>
                 <select 
                    className="w-full p-2 border rounded-md bg-slate-50"
                    value={config.termLogic}
                    onChange={(e) => setConfig({...config, termLogic: e.target.value})}
                 >
                    <option value="term1">Standard (One term restricted)</option>
                    <option value="term2">Restrict 2nd Term</option>
                    <option value="restrict_both">Restrict Both Terms</option>
                 </select>
              </div>
              
              <label className="flex items-center gap-2 text-sm font-medium text-slate-600 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={config.includeNegative}
                  onChange={(e) => setConfig({...config, includeNegative: e.target.checked})}
                  className="rounded text-blue-600 focus:ring-blue-500" 
                />
                Allow Negative / Zero results
              </label>
            </div>
          </div>

          {/* Right Column: Settings */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold border-b pb-2 text-slate-700">2. Worksheet Settings</h2>

            <div className="space-y-4">
              {/* Count */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">How many calculations?</label>
                <div className="flex gap-2">
                  {COUNTS.map(c => (
                    <button
                      key={c}
                      onClick={() => setConfig({...config, count: c})}
                      className={`px-4 py-2 rounded-md text-sm font-medium flex-1 transition-colors ${config.count === c ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Operations */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Operations</label>
                <div className="grid grid-cols-2 gap-2">
                  {OPERATIONS.map(op => (
                    <button
                      key={op.id}
                      onClick={() => toggleOperation(op.id)}
                      className={`px-3 py-2 rounded-md text-sm text-left flex items-center gap-2 transition-colors ${config.operations.includes(op.id) ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-500' : 'bg-slate-100 text-slate-500'}`}
                    >
                      <span className="font-mono font-bold">{op.symbol}</span> {op.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Layout & Mode */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Format</label>
                    <select 
                        className="w-full p-2 border rounded-md bg-white"
                        value={config.layout}
                        onChange={(e) => setConfig({...config, layout: e.target.value})}
                    >
                        <option value="horizontal">Horizontal</option>
                        <option value="vertical">Vertical</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Mode</label>
                    <select 
                        className="w-full p-2 border rounded-md bg-white"
                        value={config.mode}
                        onChange={(e) => setConfig({...config, mode: e.target.value})}
                    >
                        <option value="online">Complete Online</option>
                        <option value="print">Print Worksheet</option>
                    </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button 
            onClick={() => onStart(config)}
            className="flex items-center gap-3 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-lg shadow-lg transform transition hover:-translate-y-1 active:translate-y-0"
          >
            {config.mode === 'print' ? <Printer className="w-6 h-6"/> : <Play className="w-6 h-6"/>}
            GO
          </button>
        </div>
      </div>
    </div>
  );
};

// 2. Online Worksheet Component
const OnlineWorksheet = ({ questions, config, onReset }) => {
  const [items, setItems] = itemsState(questions);
  const [startTime] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const inputRefs = useRef([]);

  // Timer effect
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Focus first input on load
  useEffect(() => {
    if (inputRefs.current[0]) inputRefs.current[0].focus();
  }, []);

  function itemsState(initial) {
      const [state, setState] = useState(initial);
      return [state, setState];
  }

  const handleKeyDown = (e, index) => {
    if (e.key === 'Enter') {
      const item = items[index];
      const isCorrect = parseInt(item.userAnswer) === item.answer;
      
      const newItems = [...items];
      newItems[index] = { ...item, status: isCorrect ? 'correct' : 'incorrect' };
      setItems(newItems);

      // Focus next
      if (index < items.length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleChange = (val, index) => {
    const newItems = [...items];
    newItems[index].userAnswer = val;
    // Reset status to un-colored if user types again after error
    if (newItems[index].status !== 'unanswered') {
        newItems[index].status = 'unanswered';
    }
    setItems(newItems);
  };

  // Stats
  const answeredCount = items.filter(i => i.status !== 'unanswered').length;
  const elapsed = Math.floor((now - startTime) / 1000);
  const formatTime = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Dynamic Grid Sizing to prevent scroll
  // We calculate columns based on count to roughly fit a landscape screen
  const getGridClass = () => {
    if (config.count <= 20) return 'grid-cols-4';
    if (config.count <= 40) return 'grid-cols-5';
    return 'grid-cols-8';
  };
  
  const textSizeClass = config.count > 40 ? 'text-lg' : 'text-2xl';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-white text-slate-800">
      {/* Header Bar */}
      <div className="h-16 bg-slate-100 border-b flex items-center justify-between px-6 shrink-0">
        <button onClick={onReset} className="flex items-center gap-2 text-slate-600 hover:text-blue-600 font-medium">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <h2 className="font-bold text-lg uppercase tracking-wider text-slate-500">
            {config.layout} Calculation • Online Mode
        </h2>
        <div className="flex items-center gap-6 font-mono text-lg">
            <div>{answeredCount} / {config.count} done</div>
            <div className="bg-slate-800 text-white px-3 py-1 rounded">{formatTime(elapsed)}</div>
        </div>
      </div>

      {/* Main Grid Container - flex-1 to take remaining height */}
      <div className={`flex-1 p-4 grid ${getGridClass()} gap-4 items-center justify-center content-center`}>
        {items.map((item, idx) => (
          <div 
            key={item.id} 
            className={`
                flex items-center justify-center rounded-lg transition-colors duration-300
                ${config.layout === 'vertical' ? 'flex-col p-4' : 'flex-row p-2 gap-2'}
                ${item.status === 'correct' ? 'bg-green-100' : item.status === 'incorrect' ? 'bg-red-100' : 'bg-slate-50'}
            `}
          >
            {config.layout === 'horizontal' ? (
                <div className={`flex items-center gap-2 ${textSizeClass} font-medium`}>
                    <span>{item.num1}</span>
                    <span>{item.symbol}</span>
                    <span>{item.num2}</span>
                    <span>=</span>
                </div>
            ) : (
                <div className={`flex flex-col items-end ${textSizeClass} font-medium leading-none`}>
                    <div className="pr-2">{item.num1}</div>
                    <div className="flex items-center gap-2 border-b-2 border-slate-400 w-full justify-end pr-2 pb-1">
                        <span className="text-slate-400 text-sm">{item.symbol}</span>
                        <span>{item.num2}</span>
                    </div>
                </div>
            )}
            
            <input
                ref={el => inputRefs.current[idx] = el}
                type="number"
                value={item.userAnswer}
                onChange={(e) => handleChange(e.target.value, idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`
                    text-center font-bold text-slate-900 outline-none border-2 rounded focus:ring-2 focus:ring-blue-400
                    ${config.layout === 'horizontal' ? 'w-20 h-12 ml-2' : 'w-24 h-12 mt-2'}
                    ${item.status === 'correct' ? 'border-green-400 bg-green-50' : item.status === 'incorrect' ? 'border-red-400 bg-red-50' : 'border-slate-300'}
                    ${textSizeClass}
                `}
                autoComplete="off"
            />
            
            {/* Feedback Icon for Horizontal (takes too much space in vertical usually) */}
            {config.layout === 'horizontal' && (
                <div className="w-6">
                    {item.status === 'correct' && <Check className="w-6 h-6 text-green-600"/>}
                    {item.status === 'incorrect' && <X className="w-6 h-6 text-red-600"/>}
                </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// 3. Print Worksheet Component
const PrintWorksheet = ({ questions, config, onReset }) => {
    const printRef = useRef();
    
    const handlePrint = () => {
        window.print();
    };

    // Logic to split questions into columns for A4
    // A4 is roughly 210mm x 297mm. 
    // 20 questions: 2 cols x 10 rows
    // 40 questions: 4 cols x 10 rows
    // 80 questions: 5 cols x 16 rows (tight squeeze, smaller font)
    
    const getGridCols = () => {
        if (config.count <= 20) return 'grid-cols-2';
        if (config.count <= 40) return 'grid-cols-4';
        return 'grid-cols-5';
    };

    return (
        <div className="min-h-screen bg-slate-200 p-8 flex flex-col items-center">
            {/* No-Print Control Bar */}
            <div className="print:hidden w-full max-w-[210mm] mb-6 flex justify-between items-center">
                <button onClick={onReset} className="flex items-center gap-2 text-slate-700 hover:text-blue-600 font-bold bg-white px-4 py-2 rounded shadow">
                    <ArrowLeft className="w-5 h-5" /> Edit Settings
                </button>
                <div className="text-slate-600">Preview Mode</div>
                <button onClick={handlePrint} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2 rounded shadow">
                    <Printer className="w-5 h-5" /> Print Now
                </button>
            </div>

            {/* The Sheet */}
            <div 
                ref={printRef}
                className="bg-white shadow-2xl print:shadow-none w-[210mm] min-h-[297mm] p-[15mm] mx-auto text-black"
                style={{ pageBreakAfter: 'always' }}
            >
                {/* Sheet Header */}
                <div className="flex justify-between items-end border-b-2 border-black pb-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-bold uppercase tracking-widest">{config.layout} Calculation</h1>
                        <p className="text-sm mt-1">Time: ___________  |  Score: ____ / {config.count}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-gray-500">Date: {new Date().toLocaleDateString()}</p>
                    </div>
                </div>

                {/* Questions Grid */}
                <div className={`grid ${getGridCols()} gap-y-12 gap-x-8`}>
                    {questions.map((q, i) => (
                        <div key={q.id} className="break-inside-avoid">
                            {config.layout === 'horizontal' ? (
                                <div className="flex items-center text-xl font-mono">
                                    <span className="w-8 text-right">{q.num1}</span>
                                    <span className="mx-2">{q.symbol}</span>
                                    <span className="w-8 text-left">{q.num2}</span>
                                    <span className="mx-2">=</span>
                                    <span className="border-b border-black w-16 h-8"></span>
                                </div>
                            ) : (
                                <div className="flex flex-col w-16 mx-auto font-mono text-xl">
                                    <div className="text-right pr-2">{q.num1}</div>
                                    <div className="flex justify-between border-b-2 border-black pr-2">
                                        <span>{q.symbol}</span>
                                        <span>{q.num2}</span>
                                    </div>
                                    {/* Working space for vertical */}
                                    <div className="h-16"></div> 
                                </div>
                            )}
                        </div>
                    ))}
                </div>
                
                {/* Footer */}
                <div className="mt-auto pt-8 border-t border-gray-300 text-center text-xs text-gray-400 hidden print:block fixed bottom-4 left-0 w-full">
                    Generated by Math Worksheet App
                </div>
            </div>

            {/* Helper styles for print */}
            <style>{`
                @media print {
                    @page { 
                        size: A4; 
                        margin: 0; 
                    }
                    body { 
                        background: white; 
                        -webkit-print-color-adjust: exact; 
                    }
                    .print\\:hidden { display: none !important; }
                    .print\\:shadow-none { box-shadow: none !important; }
                }
            `}</style>
        </div>
    );
};

// 4. Main App Orchestrator
export default function App() {
  const [appState, setAppState] = useState('setup'); // setup | active
  const [config, setConfig] = useState(null);
  const [questions, setQuestions] = useState([]);

  const handleStart = (newConfig) => {
    const generatedQuestions = generateWorksheet(newConfig);
    setConfig(newConfig);
    setQuestions(generatedQuestions);
    setAppState('active');
  };

  const handleReset = () => {
    setAppState('setup');
    setQuestions([]);
  };

  if (appState === 'setup') {
    return <ConfigScreen onStart={handleStart} />;
  }

  if (config.mode === 'online') {
    return <OnlineWorksheet questions={questions} config={config} onReset={handleReset} />;
  }

  return <PrintWorksheet questions={questions} config={config} onReset={handleReset} />;
}
