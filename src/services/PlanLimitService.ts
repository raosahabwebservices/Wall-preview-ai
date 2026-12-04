import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SubscriptionPlanId, UserProfile } from '../types';

export interface PlanTierConfig {
  id: SubscriptionPlanId;
  name: string;
  priceINR: number;
  previewLimit: number;
  catalogLimit: number;
  features: string[];
  description: string;
}

export const PLAN_TIERS: Record<SubscriptionPlanId, PlanTierConfig> = {
  free: {
    id: 'free',
    name: 'Free Trial',
    priceINR: 0,
    previewLimit: 5,
    catalogLimit: 3,
    features: ['5 Free AI Previews', '3 PDF Catalogues', 'Basic Showroom Profile'],
    description: 'For trying out AI wall previews and setting up initial store profile.',
  },
  starter: {
    id: 'starter',
    name: 'Basic (Starter)',
    priceINR: 999,
    previewLimit: 30,
    catalogLimit: 20,
    features: ['30 AI Previews / month', '20 PDF Catalogues', 'Digital Showroom & QR Code', 'WhatsApp Enquiries'],
    description: 'For small interior decor shops starting their digital journey.',
  },
  pro: {
    id: 'pro',
    name: 'Pro (Growing)',
    priceINR: 1999,
    previewLimit: 100,
    catalogLimit: 50,
    features: ['100 AI Previews / month', '50 PDF Catalogues', 'Custom Branding', 'Customer Leads Dashboard', 'Before/After Comparison'],
    description: 'For growing interior businesses and professional showrooms.',
  },
  business: {
    id: 'business',
    name: 'Business Pro',
    priceINR: 2999,
    previewLimit: 250,
    catalogLimit: 80,
    features: ['250 AI Previews / month', '80 PDF Catalogues', 'Advanced Analytics', 'Priority Support'],
    description: 'For established showrooms with high daily customer footfall.',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise Custom',
    priceINR: 4999,
    previewLimit: 999999, // Unlimited fair usage
    catalogLimit: 200,
    features: ['Multiple branches & staff accounts', 'Large product catalog (1,000+ items)', 'Custom branding & white-label', 'API / Integration options', 'Priority onboarding'],
    description: 'For large showrooms, retail chains, and wall decor manufacturers.',
  },
};

/**
 * Service layer to retrieve plan configuration
 */
export function getPlanConfig(planId: SubscriptionPlanId): PlanTierConfig {
  return PLAN_TIERS[planId] || PLAN_TIERS.free;
}

/**
 * Enforce preview generation quota based on user subscription plan
 */
export function enforcePreviewLimit(user: UserProfile | null): { allowed: boolean; limit: number; used: number; remaining: number; error?: string } {
  if (!user) {
    return { allowed: false, limit: 0, used: 0, remaining: 0, error: 'User not authenticated.' };
  }

  const planConfig = getPlanConfig(user.subscriptionPlan);
  const isApprovedSub = user.isSubscribed && user.subscriptionApprovalStatus === 'approved';
  
  const limit = isApprovedSub ? planConfig.previewLimit : (user.freePreviewsLimit ?? 5);
  const used = user.previewsUsed ?? 0;
  const remaining = Math.max(0, limit - used);

  if (!isApprovedSub && used >= limit) {
    return {
      allowed: false,
      limit,
      used,
      remaining: 0,
      error: `Aapke plan ke anusaar ${limit} free previews ki limit poori ho chuki hai. Kripya upgrade karein.`,
    };
  }

  return { allowed: true, limit, used, remaining };
}

/**
 * Enforce catalog upload capacity based on user subscription plan
 */
export function enforceCatalogLimit(user: UserProfile | null): { allowed: boolean; limit: number; uploaded: number; remaining: number; error?: string } {
  if (!user) {
    return { allowed: false, limit: 0, uploaded: 0, remaining: 0, error: 'User not authenticated.' };
  }

  const planConfig = getPlanConfig(user.subscriptionPlan);
  const isApprovedSub = user.isSubscribed && user.subscriptionApprovalStatus === 'approved';

  const limit = user.pdfsLimit ?? (isApprovedSub ? planConfig.catalogLimit : 3);
  const uploaded = user.pdfsUploaded ?? (user.catalogues?.length || 0);
  const remaining = Math.max(0, limit - uploaded);

  if (uploaded >= limit) {
    return {
      allowed: false,
      limit,
      uploaded,
      remaining: 0,
      error: `Aapke ${planConfig.name} plan ki PDF catalogue upload limit (${limit}) poori ho chuki hai.`,
    };
  }

  return { allowed: true, limit, uploaded, remaining };
}

/**
 * Firestore synchronization service layer for user plan and quota limits
 */
export async function syncPlanLimitsToFirestore(
  userId: string,
  planId: SubscriptionPlanId,
  isSubscribed: boolean,
  approvalStatus: 'none' | 'pending' | 'approved' | 'rejected'
): Promise<{ success: boolean; error?: string }> {
  try {
    const planConfig = getPlanConfig(planId);
    const userRef = doc(db, 'users', userId);
    
    const updateData = {
      subscriptionPlan: planId,
      isSubscribed: isSubscribed && approvalStatus === 'approved',
      subscriptionApprovalStatus: approvalStatus,
      freePreviewsLimit: planConfig.previewLimit,
      pdfsLimit: planConfig.catalogLimit,
      updatedAt: Date.now(),
    };

    await updateDoc(userRef, updateData).catch(async () => {
      // If doc doesn't exist yet, set it
      await setDoc(userRef, { uid: userId, ...updateData }, { merge: true });
    });

    console.log(`[PlanLimitService] Successfully synchronized plan ${planId} for user ${userId} in Firestore.`);
    return { success: true };
  } catch (err: any) {
    console.error('[PlanLimitService] Error syncing plan limits to Firestore:', err);
    return { success: false, error: err.message || 'Failed to sync plan limits.' };
  }
}
