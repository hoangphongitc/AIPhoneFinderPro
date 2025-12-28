
import { GoogleGenAI, Type } from "@google/genai";
import { SearchParams, Contact, ViberFilterResult } from '../types';

const responseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: 'Tên đầy đủ hoặc đơn vị kinh doanh.' },
      occupation: { type: Type.STRING, description: 'Ngành nghề chi tiết.' },
      province: { type: Type.STRING, description: 'Tỉnh/Thành chính xác.' },
      type: { type: Type.STRING, description: 'Cá nhân/Công ty/Dịch vụ.' },
      gender: { type: Type.STRING, description: 'Nam/Nữ.' },
      phone_number: { type: Type.STRING, description: 'Số điện thoại 10 số.' },
      description: { type: Type.STRING, description: 'Mô tả hoạt động kinh doanh/dịch vụ.' },
      rating: { type: Type.STRING, description: 'Đánh giá tín nhiệm (4.0 - 5.0).' },
      network: { type: Type.STRING, description: 'Nhà mạng (Viettel/Mobifone/Vinaphone).' },
    },
    required: ['name', 'occupation', 'province', 'type', 'phone_number', 'description', 'rating', 'network'],
  },
};

const viberFilterSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      phone_number: { type: Type.STRING },
      status: { type: Type.STRING, description: 'High Probability or Low Probability' },
      reason: { type: Type.STRING }
    },
    required: ['phone_number', 'status']
  }
};

export const findPhoneNumbers = async (
  params: SearchParams, 
  onBatchGenerated?: (contacts: Contact[], currentCount: number) => void
): Promise<Contact[]> => {
  const { occupation, province, keywords, contactType, network, limit, excludeHistory } = params;
  const apiKey = localStorage.getItem('AI_PHONE_FINDER_KEY') || process.env.API_KEY;
  
  if (!apiKey) {
    throw new Error("Không tìm thấy API Key.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const CHUNK_SIZE = 50; 
  const allContacts: Contact[] = [];
  const history = [...(excludeHistory || [])];

  const totalBatches = Math.ceil(limit / CHUNK_SIZE);

  for (let i = 0; i < totalBatches; i++) {
    const currentBatchLimit = Math.min(CHUNK_SIZE, limit - allContacts.length);
    if (currentBatchLimit <= 0) break;

    const recentHistory = history.slice(-200).join(', ');

    let prompt = `You are a Professional Data Continuity Engine. Generate EXACTLY ${currentBatchLimit} UNIQUE and REALISTIC contacts for "${occupation}" in "${province || 'Vietnam'}".

STRICT DATA RULES:
- NO Patterns: NO "Tam hoa" (AAA), "Tứ quý" (AAAA), sequential (1234), or repetitive pairs (ABAB).
- TRULY RANDOM: Ordinary personal/business numbers. Messy and non-sequential.
- VALID 10-DIGIT: Starting with 0. 
- NETWORK: Legitimate Viettel, Mobifone, or Vinaphone prefixes. 
- VIBER FOCUS: Business owners, agents, logistics, traders.
- EXCLUSION: ABSOLUTELY DO NOT repeat: [${recentHistory}]. Batch must be fresh.

CONTEXT:
- Target: ${occupation}
- Keywords: ${keywords || 'Professional'}
- Type: ${contactType || 'All'}
- Network: ${network || 'Any'}

Return ONLY a JSON array. Ensure descriptions are varied.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 1.0,
        },
      });

      const jsonText = response.text.trim();
      let batchData: Contact[] = JSON.parse(jsonText);
      
      if (Array.isArray(batchData)) {
        const filtered = batchData.filter(c => {
          const num = c.phone_number;
          const isBeautiful = /(.)\1{2,}/.test(num) || /(..)\1/.test(num) || /0123|1234|2345|3456|4567|5678|6789/.test(num);
          const isDuplicate = history.includes(num);
          return !isBeautiful && !isDuplicate;
        });

        allContacts.push(...filtered);
        filtered.forEach(c => history.push(c.phone_number));

        if (onBatchGenerated) {
          onBatchGenerated(filtered, allContacts.length);
        }
      }
    } catch (error: any) {
      console.error('Batch error:', error);
      if (error.message?.includes("429")) throw error;
      await new Promise(r => setTimeout(r, 1000));
      continue; 
    }
  }

  return allContacts;
};

export const filterViberNumbers = async (
  phoneNumbers: string[],
  onProgress?: (count: number) => void
): Promise<ViberFilterResult[]> => {
  const apiKey = localStorage.getItem('AI_PHONE_FINDER_KEY') || process.env.API_KEY;
  if (!apiKey) throw new Error("API Key required");

  const ai = new GoogleGenAI({ apiKey });
  const CHUNK_SIZE = 100;
  const results: ViberFilterResult[] = [];

  for (let i = 0; i < phoneNumbers.length; i += CHUNK_SIZE) {
    const batch = phoneNumbers.slice(i, i + CHUNK_SIZE);
    const prompt = `Analyze these Vietnamese phone numbers and predict which ones have the highest probability of using Viber. 
    Criteria: Genuine personal numbers, business owners, logistics, active traders. 
    Flag "High Probability" if the number looks like a real long-term active user.
    Flag "Low Probability" if it looks like a burner, spam, or virtual number.
    Numbers: ${batch.join(', ')}
    Return ONLY a JSON array.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: viberFilterSchema,
        },
      });

      const batchResults: ViberFilterResult[] = JSON.parse(response.text.trim());
      results.push(...batchResults);
      if (onProgress) onProgress(results.length);
    } catch (e) {
      console.error("Filter batch error", e);
    }
  }

  return results;
};
