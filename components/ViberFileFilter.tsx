
import React, { useState, useRef } from 'react';
import { filterViberNumbers } from '../services/geminiService';
import { ViberFilterResult } from '../types';

declare const XLSX: any;

export const ViberFileFilter: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [results, setResults] = useState<ViberFilterResult[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setResults([]);
    setProgress(0);

    let phoneNumbers: string[] = [];

    try {
      if (file.name.endsWith('.txt')) {
        const text = await file.text();
        phoneNumbers = text.split(/\r?\n/).map(s => s.trim()).filter(s => s.length >= 10);
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data);
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
        phoneNumbers = json.flat().map((s: any) => String(s).trim()).filter((s: string) => /^\d{10,11}$/.test(s));
      }

      // Lọc trùng lặp đầu vào
      phoneNumbers = Array.from(new Set(phoneNumbers));
      setTotal(phoneNumbers.length);

      if (phoneNumbers.length === 0) {
        alert("Không tìm thấy số điện thoại hợp lệ trong tệp.");
        setLoading(false);
        return;
      }

      const filtered = await filterViberNumbers(phoneNumbers, (count) => {
        setProgress(count);
      });
      setResults(filtered);
    } catch (error) {
      alert("Lỗi khi xử lý tệp: " + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const highProb = results.filter(r => r.status === 'High Probability').map(r => r.phone_number);
    if (highProb.length === 0) return;

    const content = highProb.join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `viber-filtered-${new Date().getTime()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const percentage = total > 0 ? Math.round((progress / total) * 100) : 0;

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700">
      <h2 className="text-xl font-black text-gray-800 dark:text-white mb-4 flex items-center gap-2">
        <svg className="w-6 h-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
        Lọc Viber từ danh sách có sẵn
      </h2>
      
      <div 
        onClick={() => !loading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all group ${loading ? 'border-gray-100 cursor-not-allowed' : 'border-gray-200 dark:border-gray-700 cursor-pointer hover:border-indigo-500'}`}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          className="hidden" 
          accept=".txt,.xlsx,.xls"
          disabled={loading}
        />
        <svg className={`w-12 h-12 mx-auto mb-3 transition-colors ${loading ? 'text-gray-200' : 'text-gray-400 group-hover:text-indigo-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p className="text-sm font-bold text-gray-600 dark:text-gray-400">
          {loading ? 'Đang trong quá trình xử lý...' : 'Kéo thả hoặc nhấp để tải tệp (.txt, .xlsx)'}
        </p>
        <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-tighter">AI phân tích khả năng hoạt động thực tế trên Viber</p>
      </div>

      {loading && (
        <div className="mt-8 animate-in fade-in duration-300">
          <div className="flex justify-between items-end mb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></div>
                <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Đang phân tích dữ liệu</span>
              </div>
              <p className="text-[10px] text-gray-400 italic">Hệ thống đang kiểm tra từng số điện thoại...</p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 leading-none">{percentage}%</span>
              <div className="text-[10px] font-bold text-gray-400 uppercase mt-0.5">{progress} / {total} số</div>
            </div>
          </div>
          <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3 overflow-hidden shadow-inner border border-gray-200 dark:border-gray-600">
            <div 
              className="bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 h-full rounded-full transition-all duration-500 ease-out relative shadow-[0_0_10px_rgba(99,102,241,0.5)]" 
              style={{ width: `${percentage}%` }}
            >
              <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:20px_20px] animate-[progress-bar-stripes_1s_linear_infinite]"></div>
            </div>
          </div>
        </div>
      )}

      {results.length > 0 && !loading && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-green-50 dark:bg-green-900/20 p-5 rounded-2xl border border-green-100 dark:border-green-800/30 flex flex-col items-center shadow-sm">
              <div className="bg-green-100 dark:bg-green-800/40 p-2 rounded-lg mb-2">
                <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
              </div>
              <div className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-1">Xác suất cao</div>
              <div className="text-3xl font-black text-green-700 dark:text-green-400">
                {results.filter(r => r.status === 'High Probability').length}
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-900/20 p-5 rounded-2xl border border-gray-100 dark:border-gray-800/30 flex flex-col items-center shadow-sm">
              <div className="bg-gray-200 dark:bg-gray-800/40 p-2 rounded-lg mb-2">
                <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
              </div>
              <div className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Loại bỏ</div>
              <div className="text-3xl font-black text-gray-600 dark:text-gray-400">
                {results.filter(r => r.status === 'Low Probability').length}
              </div>
            </div>
          </div>
          
          <button 
            onClick={handleExport}
            className="w-full py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-black rounded-xl shadow-lg shadow-green-200 dark:shadow-none transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            TẢI DANH SÁCH TIỀM NĂNG (.TXT)
          </button>
          <p className="text-center text-[10px] text-gray-400 mt-4 font-medium italic">Gợi ý: Danh sách này đã được tối ưu cho các chiến dịch gửi tin Viber Marketing chuyên nghiệp.</p>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes progress-bar-stripes {
          from { background-position: 1rem 0; }
          to { background-position: 0 0; }
        }
      `}} />
    </div>
  );
};
