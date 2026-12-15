#import "AdsBootstrap.h"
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
    // Triggers the App Tracking Transparency prompt through the SDK.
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
