import UIKit
import Capacitor
import AVFoundation

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // WKWebView 里用 Web Audio 播放/合成的游戏音效默认走 ambient 音频类别，
        // 会被 iPhone 侧面的静音拨片直接掐掉，表现为"游戏完全没声音"。
        // 显式设为 playback（游戏/音乐类 App 的标准做法），让声音不依赖静音拨片。
        configureAudioSession()
        // NbSDK 广告初始化（内部读 nobody_config.json / GoogleService-Info.plist）
        AdsBootstrap.start(with: application, launchOptions: launchOptions)
        return true
    }

    /// 音频会话：playback 类别 + 激活，保证 Web Audio 能真正出声。
    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playback, mode: .default, options: [])
            try session.setActive(true)
        } catch {
            print("[Audio] configureAudioSession failed: \(error)")
        }
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
        // 来电、切后台等中断后重新激活音频会话，否则回来后依旧静音。
        configureAudioSession()
        // 触发 ATT 跟踪许可弹窗（NbSDK 内部处理，只弹一次）
        AdsBootstrap.handleDidBecomeActive()
    }

    func application(_ app: UIApplication,
                     open url: URL,
                     options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // 转发给 NbSDK（Facebook 等广告源的回跳处理）
        return AdsBootstrap.handleOpenURL(url, options: options)
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}
