import { Capacitor, registerPlugin } from '@capacitor/core';

/**
 * Native ads bridge (NbSDK / ExAdsFramework on iOS).
 *
 * The game code only talks to this module. On a native platform it calls the
 * Ads Capacitor plugin (ios/App/App/AdsPlugin.m), which forwards to the
 * NbSDK Objective-C API and reports back through callbacks.
 * On web (dev / browser testing) `isNativeAdsAvailable()` is false and the
 * caller falls back to the built-in AD_SIMULATION modal.
 */

export interface AdsPlugin {
  /** Resolves when the interstitial closes or fails to show. Never rejects. */
  showInterstitial(): Promise<{ shown: boolean; error?: string }>;
  /** Resolves with rewarded=true only when the SDK reports the reward earned. */
  showRewarded(): Promise<{ rewarded: boolean; error?: string }>;
  /** Buy the remove-ads product. Resolves success=false with error on failure/cancel. */
  buyRemoveAds(options: { productId: string }): Promise<{ success: boolean; error?: string }>;
  /** Restore previous purchases. Resolves with restored product IDs. */
  restorePurchases(options: { productId: string }): Promise<{ success: boolean; productIds: string[]; error?: string }>;
  /** Tell the SDK the user is ad-free (after purchase / restore). */
  setAdFree(options: { adFree: boolean }): Promise<void>;
}

const Ads = registerPlugin<AdsPlugin>('Ads');

export const REMOVE_ADS_PRODUCT_ID = 'com.potionsort.puzzle.removeads';

export function isNativeAdsAvailable(): boolean {
  return Capacitor.isNativePlatform();
}

export async function showNativeInterstitial(): Promise<{ shown: boolean; error?: string }> {
  try {
    return await Ads.showInterstitial();
  } catch (e) {
    return { shown: false, error: String(e) };
  }
}

export async function showNativeRewarded(): Promise<{ rewarded: boolean; error?: string }> {
  try {
    return await Ads.showRewarded();
  } catch (e) {
    return { rewarded: false, error: String(e) };
  }
}

export async function buyRemoveAdsNative(): Promise<{ success: boolean; error?: string }> {
  try {
    return await Ads.buyRemoveAds({ productId: REMOVE_ADS_PRODUCT_ID });
  } catch (e) {
    return { success: false, error: String(e) };
  }
}

export async function restorePurchasesNative(): Promise<{
  success: boolean;
  productIds: string[];
  error?: string;
}> {
  try {
    return await Ads.restorePurchases({ productId: REMOVE_ADS_PRODUCT_ID });
  } catch (e) {
    return { success: false, productIds: [], error: String(e) };
  }
}

export async function setNativeAdFree(adFree: boolean): Promise<void> {
  try {
    await Ads.setAdFree({ adFree });
  } catch {
    // Non-fatal: game-side pacing already checks profile.adsRemoved.
  }
}
