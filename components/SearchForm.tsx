
import React, { useState } from 'react';
import { OCCUPATIONS, PROVINCES, CONTACT_TYPES, GENDERS, NETWORKS } from '../constants';
import type { SearchParams } from '../types';

interface SearchFormProps {
  onSearch: (params: SearchParams) => void;
  loading: boolean;
}

const SearchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    </svg>
);

export const SearchForm: React.FC<SearchFormProps> = ({ onSearch, loading }) => {
  const [occupation, setOccupation] = useState<string>('');
  const [province, setProvince] = useState<string>('');
  const [keywords, setKeywords] = useState<string>('');
  const [contactType, setContactType] = useState<string>('');
  const [gender, setGender] = useState<string>('');
  const [network, setNetwork] = useState<string>('');
  const [isRandom, setIsRandom] = useState<boolean>(true);
  const [limit, setLimit] = useState<string>('2000');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (occupation.trim()) {
      const numericLimit = parseInt(limit) || 2000;
      const finalLimit = Math.min(Math.max(numericLimit, 1), 5000);
      onSearch({ 
        occupation, 
        province, 
        keywords, 
        contactType, 
        gender, 
        network, 
        isRandom,
        limit: finalLimit
      });
    }
  };

  const handleClearOccupation = () => setOccupation('');

  const handleLimitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    // Chỉ giữ lại số
    val = val.replace(/[^0-9]/g, '');
    // Loại bỏ số 0 ở đầu nếu không phải là số duy nhất
    if (val.length > 1 && val.startsWith('0')) {
      val = val.replace(/^0+/, '');
    }
    setLimit(val);
  };

  const handleLimitBlur = () => {
    if (limit === '' || parseInt(limit) < 1) {
      setLimit('1');
    } else if (parseInt(limit) > 5000) {
      setLimit('5000');
    }
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="relative">
          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5 flex justify-between items-center">
            <span>Ngành nghề / Đối tượng cần tìm *</span>
            <span className="text-[10px] text-indigo-500 font-normal">Nhập tự do</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              list="occupations-list"
              className="w-full px-4 py-2 pr-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-gray-400"
              placeholder="VD: Chủ shop, Giám đốc, Kỹ sư, Thợ xây..."
              required
              autoComplete="off"
            />
            {occupation && (
              <button 
                type="button" 
                onClick={handleClearOccupation}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            )}
          </div>
          <p className="mt-1 text-[10px] text-gray-400 italic">Gợi ý: Bạn có thể nhập bất kỳ ngành nghề hoặc đối tượng nào bạn muốn.</p>
          <datalist id="occupations-list">
            {OCCUPATIONS.map((occ) => <option key={occ} value={occ} />)}
          </datalist>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">Khu vực</label>
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            >
              <option value="">Toàn quốc</option>
              {PROVINCES.map((prov) => <option key={prov} value={prov}>{prov}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5 flex justify-between items-center">
              <span>Số lượng</span>
              <span className="text-[10px] text-gray-400 font-normal">Giới hạn: 1-5000</span>
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={limit}
                onChange={handleLimitChange}
                onBlur={handleLimitBlur}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                placeholder="Nhập số"
              />
              {limit && (
                <button 
                  type="button" 
                  onClick={() => setLimit('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
          <h4 className="text-xs font-black uppercase text-gray-400 dark:text-gray-500 mb-3 tracking-widest">Cấu hình Random & Viber</h4>
          <div className="grid grid-cols-1 gap-4">
             <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">Nhà mạng mục tiêu</label>
              <select
                value={network}
                onChange={(e) => setNetwork(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              >
                <option value="">Tất cả nhà mạng</option>
                {NETWORKS.map((n) => <option key={n.name} value={n.name}>{n.name}</option>)}
              </select>
            </div>
            
            <div className="flex flex-col gap-3 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-100 dark:border-purple-800/30">
              <div className="flex items-center justify-between">
                <div>
                    <span className="text-sm font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                        Tạo số ngẫu nhiên
                    </span>
                    <p className="text-[10px] text-purple-600/70 dark:text-purple-400/70 italic leading-tight mt-1">
                        Dãy số lộn xộn, không số đẹp, chống trùng lặp.
                    </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                    type="checkbox" 
                    checked={isRandom} 
                    onChange={(e) => setIsRandom(e.target.checked)}
                    className="sr-only peer" 
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-purple-600"></div>
                </label>
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={!occupation.trim() || loading}
          className="w-full flex items-center justify-center px-6 py-3.5 text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl font-bold shadow-lg shadow-purple-200 dark:shadow-none transition-all active:scale-95 disabled:opacity-50"
        >
          {loading ? (
            <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
          ) : <SearchIcon />}
          {loading ? 'Đang lọc dữ liệu Viber...' : 'Quét dữ liệu ngay'}
        </button>
      </form>
    </div>
  );
};
