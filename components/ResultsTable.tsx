
import React from 'react';
import type { Contact } from '../types';

declare const XLSX: any;

interface ResultsTableProps {
  results: Contact[];
  loading: boolean;
  error: string | null;
  hasSearched: boolean;
  searchOccupation?: string;
  progress?: { current: number; total: number };
}

const StarIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-yellow-400">
        <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z" clipRule="evenodd" />
    </svg>
);

const getNetworkBadge = (network?: string) => {
  const baseClass = "px-2 py-0.5 rounded text-[10px] font-black uppercase";
  switch (network?.toLowerCase()) {
    case 'viettel': return `${baseClass} bg-red-100 text-red-700`;
    case 'mobifone': return `${baseClass} bg-blue-100 text-blue-700`;
    case 'vinaphone': return `${baseClass} bg-indigo-100 text-indigo-700`;
    default: return `${baseClass} bg-gray-100 text-gray-700`;
  }
};

export const ResultsTable: React.FC<ResultsTableProps> = ({ results, loading, error, hasSearched, searchOccupation, progress }) => {
    
    const handleDownloadXLSX = () => {
        if (results.length === 0 || typeof XLSX === 'undefined') return;
        const headers = ["STT", "Họ Tên", "Ngành", "Khu vực", "Nhà mạng", "Số điện thoại", "Loại", "Đánh giá"];
        const data = results.map((c, i) => [i + 1, c.name, c.occupation, c.province, c.network || '', c.phone_number, c.type, c.rating]);
        const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Results');
        XLSX.writeFile(workbook, `contacts-${searchOccupation || 'export'}.xlsx`);
    };

    const handleDownloadTXT = () => {
        if (results.length === 0) return;
        const content = results.map(c => c.phone_number).join('\n');
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `sdt-${searchOccupation || 'export'}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    if (loading) {
      const percentage = progress ? Math.min(100, Math.round((progress.current / progress.total) * 100)) : 0;
      // Chu vi hình tròn r=58 là khoảng 364.4
      const dashArray = 364;
      // Để hiển thị vòng tròn quay liên tục mà vẫn có tiến độ, ta kết hợp offset tiến độ và animate-spin
      const dashOffset = dashArray - (dashArray * Math.max(0.1, percentage / 100)); // Luôn để ít nhất 10% để thấy vạch đang quay

      return (
        <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-gray-800 rounded-2xl shadow-xl transition-all duration-500">
          <div className="relative w-40 h-40 mb-8 flex items-center justify-center">
            {/* Vòng quay background tĩnh */}
            <svg className="absolute w-full h-full transform -rotate-90">
              <circle
                cx="80" cy="80" r="70"
                stroke="currentColor" strokeWidth="6"
                fill="transparent"
                className="text-gray-100 dark:text-gray-700"
              />
            </svg>
            
            {/* Vòng quay tiến độ xoay liên tục */}
            <svg className="absolute w-full h-full animate-spin duration-[2s]">
              <circle
                cx="80" cy="80" r="70"
                stroke="currentColor" strokeWidth="8"
                fill="transparent"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="text-indigo-600 transition-all duration-500 ease-in-out"
                strokeLinecap="round"
              />
            </svg>

            {/* Hiển thị % ở giữa */}
            <div className="flex flex-col items-center justify-center z-10">
              <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400 leading-none">
                {percentage}%
              </span>
              <span className="text-[10px] font-bold text-gray-400 uppercase mt-1">Đang xử lý</span>
            </div>
          </div>

          <div className="text-center">
            <h3 className="text-lg font-black text-gray-800 dark:text-white mb-2">
              Đang lọc số ngẫu nhiên & Chống trùng lặp...
            </h3>
            <div className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-900/30 px-4 py-2 rounded-full border border-indigo-100 dark:border-indigo-800/50">
              <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></span>
              <p className="text-sm text-indigo-700 dark:text-indigo-300 font-black">
                Đã tạo được: {progress?.current || 0} / {progress?.total || 0} số
              </p>
            </div>
            <p className="text-[10px] text-gray-400 italic mt-3">
              Thuật toán loại bỏ sim rác & số đẹp đang chạy theo thời gian thực.
            </p>
          </div>
        </div>
      );
    }

    if (error) return <div className="p-8 bg-red-50 text-red-600 rounded-2xl text-center font-bold">{error}</div>;
    if (!hasSearched) return (
      <div className="flex flex-col items-center justify-center p-20 bg-gray-50/50 dark:bg-gray-800/20 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-3xl">
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        </div>
        <h3 className="text-lg font-bold text-gray-400">Hệ thống sẵn sàng quét dữ liệu vô hạn</h3>
      </div>
    );

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-700 flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-900/20">
              <div className="flex items-center gap-2">
                <h2 className="font-black text-gray-800 dark:text-white">Dữ liệu quét được</h2>
                <span className="bg-green-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">{results.length} liên hệ</span>
              </div>
              <div className="flex gap-4">
                <button onClick={handleDownloadTXT} title="Xuất tệp SDT" className="text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-gray-800 flex items-center gap-1 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  Xuất SDT (.txt)
                </button>
                <button onClick={handleDownloadXLSX} className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Tải Excel
                </button>
              </div>
            </div>
            <div className="overflow-auto flex-grow max-h-[600px]">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 dark:bg-gray-900/50 sticky top-0 z-10">
                        <tr>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">STT</th>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Họ Tên / Đơn vị</th>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Nhà mạng</th>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Số điện thoại</th>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Khu vực</th>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">ĐG</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {results.map((c, i) => (
                            <tr key={c.phone_number + i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors animate-in fade-in slide-in-from-left-2 duration-300">
                                <td className="px-4 py-4 text-xs text-gray-400 font-mono">{i + 1}</td>
                                <td className="px-4 py-4">
                                  <div className="font-bold text-gray-900 dark:text-gray-100 text-sm">{c.name}</div>
                                  <div className="text-[10px] text-gray-400">{c.occupation}</div>
                                </td>
                                <td className="px-4 py-4"><span className={getNetworkBadge(c.network)}>{c.network || 'N/A'}</span></td>
                                <td className="px-4 py-4">
                                  <a href={`tel:${c.phone_number}`} className="text-indigo-600 dark:text-indigo-400 font-black text-sm hover:underline">{c.phone_number}</a>
                                </td>
                                <td className="px-4 py-4 text-xs text-gray-500">{c.province}</td>
                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-1 text-yellow-500 font-bold text-xs"><StarIcon /> {c.rating}</div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
