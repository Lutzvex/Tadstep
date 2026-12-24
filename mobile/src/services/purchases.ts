import Constants from 'expo-constants';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';

export const PRO_ENTITLEMENT_ID = 'pro';

export const PRO_PAYWALL_UNAVAILABLE_MESSAGE =
  'Tadstep Pro plans are still being finalized on the store. Please check back shortly.';

export type PaywallOutcome =
  | 'purchased'
  | 'restored'
  | 'cancelled'
  | 'unavailable'
  | 'error';

export interface ProStatus {
  isPro: boolean;
  isLoading: boolean;
  isAvailable: boolean;
  refresh: () => Promise<void>;
}

export interface RestoreResult {
  restored: boolean;
  isPro: boolean;
  message: string;
}

let hasConfiguredPurchases = false;

export function isExpoGoEnvironment(): boolean {
  return (
    Constants.executionEnvironment === 'storeClient' ||
    Constants.appOwnership === 'expo'
  );
}

export function getRevenueCatApiKey(): string | null {
  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY?.trim() || null;
  }
  if (Platform.OS === 'android') {
    return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY?.trim() || null;
  }
  return null;
}

export function isPurchasesAvailable(): boolean {
  return Platform.OS !== 'web' && !isExpoGoEnvironment() && Boolean(getRevenueCatApiKey());
}

function hasProEntitlement(info: CustomerInfo | null | undefined): boolean {
  return Boolean(info?.entitlements.active[PRO_ENTITLEMENT_ID]);
}

// Guard native RevenueCat setup against Expo Go, web, and unset keys so non-dev builds never crash.
export async function ensurePurchasesConfigured(): Promise<boolean> {
  if (hasConfiguredPurchases) {
    return true;
  }

  if (Platform.OS === 'web' || isExpoGoEnvironment()) {
    return false;
  }

  const apiKey = getRevenueCatApiKey();
  if (!apiKey) {
    return false;
  }

  try {
    const alreadyConfigured = await Purchases.isConfigured();
    if (!alreadyConfigured) {
      Purchases.configure({ apiKey });
    }
    hasConfiguredPurchases = true;
    return true;
  } catch {
    return false;
  }
}

export async function getProEntitlementStatus(): Promise<boolean> {
  const ready = await ensurePurchasesConfigured();
  if (!ready) return false;

  try {
    const info = await Purchases.getCustomerInfo();
    return hasProEntitlement(info);
  } catch {
    return false;
  }
}

export async function presentProPaywall(): Promise<PaywallOutcome> {
  const ready = await ensurePurchasesConfigured();
  if (!ready) {
    return 'unavailable';
  }

  // Pre-check store offerings so RevenueCatUI never shows raw native configuration errors (e.g. Error 23).
  try {
    const offerings = await Purchases.getOfferings();
    const hasPackages = Boolean(
      offerings?.current && offerings.current.availablePackages.length > 0
    );
    if (!hasPackages) {
      return 'unavailable';
    }
  } catch {
    return 'unavailable';
  }

  try {
    const result = await RevenueCatUI.presentPaywall({ displayCloseButton: true });
    switch (result) {
      case PAYWALL_RESULT.PURCHASED:
        return 'purchased';
      case PAYWALL_RESULT.RESTORED:
        return 'restored';
      case PAYWALL_RESULT.CANCELLED:
        return 'cancelled';
      case PAYWALL_RESULT.NOT_PRESENTED:
        return 'unavailable';
      case PAYWALL_RESULT.ERROR:
      default:
        return 'error';
    }
  } catch {
    return 'error';
  }
}

export async function restoreProPurchases(): Promise<RestoreResult> {
  const ready = await ensurePurchasesConfigured();
  if (!ready) {
    return {
      restored: false,
      isPro: false,
      message: 'Store billing is unavailable right now. Please try again later.',
    };
  }

  try {
    const info = await Purchases.restorePurchases();
    const isPro = hasProEntitlement(info);
    return {
      restored: true,
      isPro,
      message: isPro
        ? 'Your Tadstep Pro access is restored.'
        : 'No active Tadstep Pro subscription was found for this account.',
    };
  } catch {
    return {
      restored: false,
      isPro: false,
      message: 'Unable to check previous purchases right now.',
    };
  }
}

export function useProStatus(): ProStatus {
  const [isPro, setIsPro] = useState(false);
  const [isLoading, setIsLoading] = useState(isPurchasesAvailable());
  const available = isPurchasesAvailable();

  const refresh = useCallback(async () => {
    if (!available) {
      setIsPro(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const active = await getProEntitlementStatus();
    setIsPro(active);
    setIsLoading(false);
  }, [available]);

  useEffect(() => {
    if (!available) {
      setIsPro(false);
      setIsLoading(false);
      return;
    }

    let mounted = true;
    let listenerAttached = false;

    const handleCustomerUpdate = (info: CustomerInfo) => {
      if (mounted) {
        setIsPro(hasProEntitlement(info));
      }
    };

    ensurePurchasesConfigured()
      .then(async (ready) => {
        if (!mounted || !ready) {
          if (mounted) setIsLoading(false);
          return;
        }

        try {
          Purchases.addCustomerInfoUpdateListener(handleCustomerUpdate);
          listenerAttached = true;
          const info = await Purchases.getCustomerInfo();
          if (mounted) {
            setIsPro(hasProEntitlement(info));
          }
        } catch {
          if (mounted) setIsPro(false);
        } finally {
          if (mounted) setIsLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
      if (listenerAttached) {
        try {
          Purchases.removeCustomerInfoUpdateListener(handleCustomerUpdate);
        } catch {
          // Ignore teardown errors outside native builds.
        }
      }
    };
  }, [available]);

  return {
    isPro,
    isLoading,
    isAvailable: available,
    refresh,
  };
}

export function useIsPro(): boolean {
  const { isPro } = useProStatus();
  return isPro;
}
