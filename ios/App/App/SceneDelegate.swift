import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = MainViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        // ATT request must not rely solely on
        // UIApplicationDelegate.applicationDidBecomeActive: with the scene
        // lifecycle (and SDK delegate swizzling) that callback apparently
        // never fired on device. AdsBootstrap guards on ATT status and a
        // pending flag, so calling from both places cannot double-prompt.
        AdsBootstrap.handleDidBecomeActive()
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

/// Capacitor only auto-registers npm plugins. A local plugin written in
/// the App target (AdsPlugin) must be registered manually here, otherwise
/// JS calls to it fail with "plugin is not implemented on ios" and never
/// reach the ads SDK.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AdsPlugin())
    }
}
