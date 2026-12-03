import type { Color, Gender, Pattern, Season, Slot, Status, Occasion, WardrobeColor, WardrobeKind } from "./constants";

export interface User {
  id: string;
  name: string;
  gender: Gender;
  created_at: string;
  last_seen_at: string | null;
}

export interface Wardrobe {
  id: string;
  user_id: string;
  name: string;
  icon: string | null;                 // DB'de tür bu sütunda tutulur; uygulama `kind` olarak okur
  kind: WardrobeKind;
  color: WardrobeColor;
  sort_order: number;
  created_at: string;
  item_count?: number;
}

export interface Item {
  id: string;
  user_id: string;
  wardrobe_id: string;
  name: string | null;
  slot: Slot;
  category: string;
  color_main: Color;
  color_secondary: Color | null;
  pattern: Pattern;
  formality: number;
  seasons: Season[];
  warmth: number;
  brand: string | null;
  price: number | null;
  bought_on: string | null;
  photo_path: string;
  thumb_path: string;
  status: Status;
  created_at: string;
}

export interface Outfit {
  id: string;
  user_id: string;
  name: string | null;
  signature: string;
  favorite: boolean;
  created_at: string;
}

export interface Wear {
  id: string;
  user_id: string;
  outfit_id: string | null;
  worn_on: string;
  occasion: Occasion | null;
  rating: number | null;
  note: string | null;
  photo_path: string | null;
  thumb_path: string | null;
  created_at: string;
}
