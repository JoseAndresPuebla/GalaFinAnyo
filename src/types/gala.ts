export interface EntryItem {
  id: string;
  name: string;
  subtitle?: string;
  imageUrl?: string;
  youtubeUrl?: string;
  youtubeStartSec?: number;
  youtubeDurationSec?: number;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  honorableMentions: EntryItem[];
  nominees: EntryItem[];
  winnerId: string | null;
}

export interface Gala {
  id: string;
  title: string;
  subtitle?: string;
  year?: string;
  createdAt: number;
  updatedAt: number;
  categories: Category[];
}

export interface CategoryValidation {
  valid: boolean;
  errors: string[];
}
