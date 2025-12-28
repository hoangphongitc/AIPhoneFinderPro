
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { SearchForm } from './components/SearchForm';
import { ResultsTable } from './components/ResultsTable';
import { ViberFileFilter } from './components/ViberFileFilter';
import { findPhoneNumbers } from './services/geminiService';
import type { Contact, SearchParams } from './types';

function App() {
  const [activeTab, setActiveTab] = useState<'search' | 'filter'>('search');
  const [results, setResults] = useState<Contact[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [searchParams, setSearchParams] = useState<SearchParams | null>(null);
  
  // Tiến độ tìm kiếm
  const [progressCount, setProgressCount] = useState<number>(0);
  const [targetCount, setTargetCount] = useState<number>(0);
  
  const [showWelcome, setShowWelcome] = useState<boolean>(false);
  const [inputApiKey, setInputApiKey] = useState<string>(localStorage.getItem('AI_PHONE_FINDER_KEY') || '');

  useEffect(() => {
    const checkKey = async () => {
      const localKey = localStorage.getItem('AI_PHONE_FINDER_KEY');
      if (localKey) {
        setShowWelcome(false);
        return;
      }

      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setShowWelcome(!hasKey);
      } else {
        setShowWelcome(true);
      }
    };
    checkKey();
  }, []);

  const handleSaveKey = async () => {
    if (inputApiKey.trim()) {
      localStorage.setItem('AI_PHONE_FINDER_KEY', inputApiKey.trim());
      setShowWelcome(false);
      setError(null);
      if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        try { await window.aistudio.openSelectKey(); } catch (e) {}
      }
    } else {
      if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
        setShowWelcome(false);
      } else {
        alert("Vui lòng nhập key để tiếp tục.");
      }
    }
  };
  
  const allPhoneNumbers = useMemo(() => results.map(r => r.phone_number), [results]);

  const handleSearch = useCallback(async (params: SearchParams) => {
    setLoading(true);
    setError(null);
    setHasSearched(true);
    setSearchParams(params);
    setProgressCount(0);
    setTargetCount(params.limit);
    
    // Luôn làm sạch kết quả khi tìm kiếm mới
    setResults([]);
    
    try {
      await findPhoneNumbers(
        { ...params, excludeHistory: [] },
        (newBatch, currentTotal) => {
          setProgressCount(currentTotal);
          setResults(prev => {
            const existingIds = new Set(prev.map(r => r.phone_number));
            const uniqueBatch = newBatch.filter(b => !existingIds.has(b.phone_number));
            return [...prev, ...uniqueBatch];
          });
        }
      );
    } catch (err: any) {
      const errorMsg = err.message || '';
      if (errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
        setError("Lỗi: Key của bạn đã hết hạn ngạch sử dụng (Quota Exceeded).");
      } else if (errorMsg.includes("Requested entity was not found.") || errorMsg.includes("API_KEY")) {
        setShowWelcome(true);
        setError("Key không hợp lệ.");
      } else {
        setError('Đã xảy ra lỗi trong quá trình quét dữ liệu ngẫu nhiên.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const clearResults = () => {
    setResults([]);
    setHasSearched(false);
    setError(null);
  };

  if (showWelcome) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0f172a] p-4 font-sans">
        <div className="w-full max-w-lg bg-[#1e293b] rounded-2xl p-8 sm:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-gray-800 text-center animate-in fade-in zoom-in duration-300">
          <div className="flex justify-center mb-8">
             <svg className="w-16 h-16 text-[#22d3ee]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L14.5 9L22 11.5L14.5 14L12 21L9.5 14L2 11.5L9.5 9L12 2Z" fill="currentColor" fillOpacity="0.1" />
                <path d="M12 2L14.5 9L22 11.5L14.5 14L12 21L9.5 14L2 11.5L9.5 9L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
             </svg>
          </div>
          <h2 className="text-4xl font-black text-white mb-4 tracking-tight">Chào mừng bạn!</h2>
          <p className="text-[#94a3b8] text-lg mb-10 leading-relaxed">Để bắt đầu tìm kiếm dữ liệu, vui lòng nhập key để bắt đầu sử dụng dịch vụ</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input type="password" placeholder="Nhập key" value={inputApiKey} onChange={(e) => setInputApiKey(e.target.value)} className="flex-grow px-5 py-4 bg-[#0f172a] border border-gray-700 rounded-xl text-white outline-none focus:border-[#0ea5e9] transition-all" />
            <button onClick={handleSaveKey} className="px-10 py-4 bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-black rounded-xl shadow-lg transition-all active:scale-95">Lưu</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-800 dark:text-gray-200 transition-colors duration-300">
      <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-100 dark:border-gray-800 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">AI Phone Finder Pro - By IT</h1>
            <p className="text-xs font-medium text-gray-500">Thuật toán tạo số ngẫu nhiên & Chống trùng lặp tuyệt đối</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 p-1.5 rounded-lg border border-gray-200 dark:border-gray-700">
                <button onClick={() => setActiveTab('search')} className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'search' ? 'bg-white dark:bg-gray-700 shadow-sm text-indigo-600' : 'text-gray-500'}`}>Tìm kiếm</button>
                <button onClick={() => setActiveTab('filter')} className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'filter' ? 'bg-white dark:bg-gray-700 shadow-sm text-indigo-600' : 'text-gray-500'}`}>Lọc tệp</button>
            </div>
            {results.length > 0 && activeTab === 'search' && <button onClick={clearResults} className="text-xs font-bold text-red-500 hover:underline">Xóa hết</button>}
            <button onClick={() => setShowWelcome(true)} className="p-2 text-gray-400 hover:text-indigo-500" title="Đổi key"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg></button>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1">
            {activeTab === 'search' ? (
              <SearchForm onSearch={handleSearch} loading={loading} />
            ) : (
              <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-800/30">
                <h3 className="text-sm font-bold text-indigo-800 dark:text-indigo-300 mb-2">Hướng dẫn lọc tệp</h3>
                <ul className="text-[10px] text-indigo-700 dark:text-indigo-400 space-y-2 list-disc ml-4">
                  <li>Tải lên tệp chứa danh sách số điện thoại thô.</li>
                  <li>AI sẽ quét từng số để nhận diện hành vi "người dùng thật".</li>
                  <li>Loại bỏ sim rác, sim ảo, sim mới kích hoạt.</li>
                  <li>Tỷ lệ người dùng Viber cao.</li>
                </ul>
              </div>
            )}
            <div className="mt-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-800/30">
                <h3 className="text-sm font-bold text-indigo-800 dark:text-indigo-300 mb-1 flex items-center"><svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a8 8 0 100 16 8 8 0 000-16zm1 11H9v-2h2v2zm0-4H9V5h2v4z"/></svg>Bảo mật & Tốc độ</h3>
                <ul className="text-[10px] text-indigo-700 dark:text-indigo-400 space-y-1 list-disc ml-4">
                    <li>Chống số đẹp, số rác, sim ảo.</li>
                    <li>Vô hạn số lượng, né tránh số cũ.</li>
                    <li>Tỷ lệ người dùng Viber cao</li>
                </ul>
            </div>
          </div>
          <div className="lg:col-span-3">
            {error && <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl flex items-center justify-between text-red-700 dark:text-red-400 font-bold text-sm"><div>{error}</div><button onClick={() => setShowWelcome(true)} className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-black">Đổi key</button></div>}
            
            {activeTab === 'search' ? (
              <ResultsTable 
                results={results} 
                loading={loading} 
                error={null} 
                hasSearched={hasSearched} 
                searchOccupation={searchParams?.occupation}
                progress={{ current: progressCount, total: targetCount }}
              />
            ) : (
              <ViberFileFilter />
            )}
          </div>
        </div>
      </main>
      <footer className="text-center py-8 text-sm text-gray-400 border-t border-gray-100 dark:border-gray-800 mt-12">© 2024 AI Phone Finder - IT@ Solutions</footer>
    </div>
  );
}

export default App;
