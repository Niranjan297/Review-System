import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Send, 
  ThumbsUp, 
  ThumbsDown, 
  Minus, 
  History, 
  Loader2, 
  Trash2,
  Star,
  Quote,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Filter,
  FileText
} from 'lucide-react';
import { classifyReviews, ReviewAnalysis } from './services/geminiService';
import { generateProjectReport } from './services/reportService';

interface ReviewEntry extends ReviewAnalysis {
  id: string;
  text: string;
  timestamp: number;
}

type FilterType = 'All' | 'Positive' | 'Negative' | 'Neutral';

export default function App() {
  const [review, setReview] = useState('');
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<ReviewEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('review_history_v3');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem('review_history_v3', JSON.stringify(history));
  }, [history]);

  const filteredHistory = useMemo(() => {
    if (activeFilter === 'All') return history;
    return history.filter(item => item.sentiment === activeFilter);
  }, [history, activeFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!review.trim() || loading) return;

    setLoading(true);
    setError(null);

    try {
      const reviewTexts = isBulkMode 
        ? review.split('\n').map(r => r.trim()).filter(r => r.length > 0)
        : [review.trim()];

      if (reviewTexts.length === 0) {
        setLoading(false);
        return;
      }

      const analyses = await classifyReviews(reviewTexts);
      
      const newEntries: ReviewEntry[] = analyses.map((analysis, index) => ({
        id: crypto.randomUUID(),
        text: reviewTexts[index],
        ...analysis,
        timestamp: Date.now(),
      }));

      setHistory(prev => [...newEntries, ...prev].slice(0, 100));
      setReview('');
    } catch (err) {
      setError('Failed to analyze reviews. Please check your API key or try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const deleteEntry = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const clearHistory = () => {
    if (window.confirm('Clear all review history?')) {
      setHistory([]);
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case 'positive': return <ThumbsUp className="w-4 h-4 text-emerald-500" />;
      case 'negative': return <ThumbsDown className="w-4 h-4 text-rose-500" />;
      default: return <Minus className="w-4 h-4 text-amber-500" />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case 'positive': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'negative': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-amber-50 text-amber-700 border-amber-100';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center justify-center p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200 mb-4"
          >
            <Star className="w-8 h-8 text-white fill-white" />
          </motion.div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Bulk Review Analyzer Pro
          </h1>
          <p className="text-lg text-slate-600 max-w-xl mx-auto">
            Analyze single or multiple reviews instantly. Group by sentiment and detect toxicity.
          </p>
          <div className="pt-4">
            <button
              onClick={generateProjectReport}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-all shadow-sm"
            >
              <FileText className="w-4 h-4" />
              Download Project Report (.docx)
            </button>
          </div>
        </div>

        {/* Main Input Area */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 md:p-8"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer group">
                <div 
                  onClick={() => setIsBulkMode(!isBulkMode)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${isBulkMode ? 'bg-indigo-600' : 'bg-slate-200'}`}
                >
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${isBulkMode ? 'translate-x-6' : 'translate-x-0'}`} />
                </div>
                <span className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  Bulk Mode (One review per line)
                </span>
              </label>
              
              {isBulkMode && (
                <span className="text-xs text-indigo-600 font-medium bg-indigo-50 px-2 py-1 rounded-md">
                  {review.split('\n').filter(l => l.trim()).length} reviews detected
                </span>
              )}
            </div>

            <div className="relative">
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder={isBulkMode ? "Paste multiple reviews here, each on a new line..." : "Enter a customer review here..."}
                className="w-full min-h-[180px] p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none text-slate-800 placeholder:text-slate-400"
                disabled={loading}
              />
            </div>

            {error && (
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm text-rose-600 bg-rose-50 p-3 rounded-lg border border-rose-100"
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={loading || !review.trim()}
              className="w-full flex items-center justify-center gap-2 py-4 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-2xl shadow-lg shadow-indigo-100 transition-all active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing {isBulkMode ? 'Batch' : 'Review'}...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  {isBulkMode ? 'Analyze Batch' : 'Analyze Review'}
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* History Section */}
        <div className="space-y-6 pt-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-2">
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-xl">
              <History className="w-6 h-6 text-indigo-600" />
              <h2>Analysis Results</h2>
            </div>
            
            <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
              {(['All', 'Positive', 'Negative', 'Neutral'] as FilterType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeFilter === f 
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' 
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {filteredHistory.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200"
                >
                  <Filter className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400">No {activeFilter !== 'All' ? activeFilter.toLowerCase() : ''} reviews found.</p>
                </motion.div>
              ) : (
                filteredHistory.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 20, opacity: 0 }}
                    className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group relative"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getSentimentColor(item.sentiment)}`}>
                          {getSentimentIcon(item.sentiment)}
                          {item.sentiment}
                        </span>
                        
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          item.toxicity === 'Yes' 
                            ? 'bg-rose-100 text-rose-700 border-rose-200' 
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {item.toxicity === 'Yes' ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                          Toxicity: {item.toxicity}
                        </span>

                        <span className="text-[10px] text-slate-400 font-mono ml-auto">
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </span>
                      </div>

                      <div className="space-y-3">
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">AI Summary</p>
                          <p className="text-slate-800 font-medium leading-snug">
                            {item.summary}
                          </p>
                        </div>

                        <div className="relative">
                          <Quote className="absolute -left-1 -top-1 w-4 h-4 text-slate-100 -z-0" />
                          <p className="text-sm text-slate-600 leading-relaxed pl-4 relative z-10 italic">
                            {item.text}
                          </p>
                        </div>
                      </div>

                      <button 
                        onClick={() => deleteEntry(item.id)}
                        className="absolute top-6 right-6 sm:opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-rose-500 transition-all"
                        aria-label="Delete analysis"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {history.length > 0 && (
            <div className="flex justify-center pt-4">
              <button 
                onClick={clearHistory}
                className="text-sm text-slate-400 hover:text-rose-500 transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" />
                Clear All History
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-auto pt-12 pb-6 text-center text-slate-400 text-sm">
        <p>© {new Date().getFullYear()} Pro Review Analyzer • Powered by Gemini AI</p>
      </footer>
    </div>
  );
}
