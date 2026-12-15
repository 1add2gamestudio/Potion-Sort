#import <Foundation/Foundation.h>
#import <Capacitor/Capacitor.h>

NS_ASSUME_NONNULL_BEGIN

/// Capacitor plugin "Ads": the bridge between the web game code
/// (src/game/adsBridge.ts) and the NbSDK (ExAdsFramework) Objective-C API.
///
/// The game only ever calls the five methods declared in AdsPlugin.m via
/// CAP_PLUGIN_METHOD. Everything NbSDK-specific (callbacks, timeouts,
/// ad-free flag, IAP) stays on this native side.
@interface AdsPlugin : CAPPlugin
@end

NS_ASSUME_NONNULL_END
