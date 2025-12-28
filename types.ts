
export interface Contact {
  name: string;
  occupation: string;
  province: string;
  type: 'Cá nhân' | 'Công ty' | 'Dịch vụ';
  phone_number: string;
  description: string;
  rating: string;
  gender?: 'Nam' | 'Nữ';
  network?: string;
}

export interface SearchParams {
  occupation: string;
  province: string;
  keywords: string;
  contactType: string;
  gender: string;
  network: string;
  isRandom: boolean;
  limit: number;
  excludeHistory?: string[];
}

export interface ViberFilterResult {
  phone_number: string;
  status: 'High Probability' | 'Low Probability';
  reason?: string;
}
