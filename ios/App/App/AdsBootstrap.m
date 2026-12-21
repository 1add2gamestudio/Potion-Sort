#import "AdsBootstrap.h"
#import <AppTrackingTransparency/AppTrackingTransparency.h>
#import <ExAdsFramework/ExAdsHeader.h>
#import <ExAdsFramework/ExAdsCallBack.h>

@implementation AdsBootstrap

+ (void)startWithApplication:(UIApplication *)application
               launchOptions:(NSDictionary<UIApplicationLaunchOptionsKey, id> *)launchOptions {
    // Per 《iOS SDK接入文档》: enable logs during integration/testing.
    // TODO before App Store submission: set ExAdsNSLogEnable to NO.
    [[ExAdsHeader shareHeader] ExAdsNSLogEnable:YES];
    [[ExAdsHeader shareHeader] ExAdsApplication:application
                didFinishLaunchingWithOptions:launchOptions];
}

+ (void)handleDidBecomeActive {
    // The SDK's ExAdsATT never actually presented the system prompt on
    // device (Settings > Privacy > Tracking stayed empty, IDFA all zero),
    // so request ATT directly through the system framework. The SDK call
    // is kept after the system request resolves; once the status is
    // determined the system will not prompt again, so there is no double
    // prompt.
    if (@available(iOS 14, *)) {
        ATTrackingManagerAuthorizationStatus status =
            ATTrackingManager.trackingAuthorizationStatus;
        if (status == ATTrackingManagerAuthorizationStatusNotDetermined) {
            // Wait briefly so the UI is stable and the app is fully active;
            // requesting too early can silently drop the prompt.
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(1.0 * NSEC_PER_SEC)),
                           dispatch_get_main_queue(), ^{
                if ([UIApplication sharedApplication].applicationState != UIApplicationStateActive) {
                    return;
                }
                [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:
                    ^(ATTrackingManagerAuthorizationStatus newStatus) {
                        NSLog(@"[AdsBootstrap] ATT authorization status: %ld", (long)newStatus);
                        dispatch_async(dispatch_get_main_queue(), ^{
                            [[ExAdsHeader shareHeader] ExAdsATT];
                        });
                    }];
            });
            return;
        }
        NSLog(@"[AdsBootstrap] ATT already determined, status: %ld", (long)status);
    }
    [[ExAdsHeader shareHeader] ExAdsATT];
}

+ (BOOL)handleOpenURL:(NSURL *)url
              options:(NSDictionary<UIApplicationOpenURLOptionsKey, id> *)options {
    [[ExAdsHeader shareHeader] ExAdsApplication:[UIApplication sharedApplication]
                                        openURL:url
                                        options:options];
    return YES;
}

@end
