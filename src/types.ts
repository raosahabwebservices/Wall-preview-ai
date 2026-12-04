export type Step = 'home' | 1 | 2 | 3 | 4;

export type SubscriptionPlanId = 'free' | 'starter' | 'pro' | 'business' | 'enterprise';

export interface CatalogueItem {
  id: string;
  name: string;
  details: string;
  size: string;
  price: string;
  imageUrl: string;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  shopName?: string;
  shopLogoUrl?: string;
  profilePhotoUrl?: string;
  email: string;
  phone: string;
  location: string;
  previewsUsed: number;
  freePreviewsLimit: number;
  isSubscribed: boolean;
  subscriptionPlan: SubscriptionPlanId;
  subscriptionApprovalStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  pdfsUploaded: number;
  pdfsLimit?: number;
  catalogues?: CatalogueItem[];
  createdAt: number;
}

export interface MaterialItem {
  id: string;
  name: string;
  category: string;
  color: string;
  pattern: string;
  description: string;
  imageUrl: string;
  sku?: string;
  price?: string;
}

export interface MaterialLayer {
  id: string;
  material: MaterialItem;
  area: string; // 'Full Wall' | 'Left Section' | 'Center Section' | 'Right Section' | 'TV Panel' | 'Bottom Section' | 'Top Section' | 'Custom Section'
}

export interface SavedDesign {
  id: string;
  title: string;
  previewUrl: string;
  layers: MaterialLayer[];
  roomImageUrl: string;
  createdAt: number;
}

export interface AppState {
  currentStep: Step;
  wallImage: File | null;
  wallImageUrl: string | null;
  imageDimensions: { width: number; height: number } | null;
  designScope: string; // 'Full Wall' | 'TV Wall' | 'Feature Wall' | 'Custom Interior Area'
  layers: MaterialLayer[]; // Multi-material combination layers
  savedDesigns: SavedDesign[];
  isGenerating: boolean;
  generatedPreview: string | null;
  generationError: string | null;
}
