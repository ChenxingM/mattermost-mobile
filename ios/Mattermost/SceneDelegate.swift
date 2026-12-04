import React
import UIKit

// Apps built with the iOS 27 SDK must adopt the UIScene life cycle or UIKit
// terminates them at launch (TN3187). This delegate owns the window and
// forwards the scene callbacks to the AppDelegate methods that UIKit no longer
// calls once a scene manifest is present, so the rest of the app is unchanged.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    private var appDelegate: AppDelegate? {
        return UIApplication.shared.delegate as? AppDelegate
    }

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = scene as? UIWindowScene,
              let appDelegate = appDelegate,
              let factory = appDelegate.reactNativeFactory else { return }

        let window = UIWindow(windowScene: windowScene)
        self.window = window

        // Native modules still read UIApplication.shared.delegate.window
        appDelegate.window = window

        factory.startReactNative(
            withModuleName: "Mattermost",
            in: window,
            launchOptions: launchOptions(from: connectionOptions)
        )
    }

    // RCTLinkingManager reads the initial URL from the launch options, which
    // UIKit now delivers through the scene connection options instead.
    private func launchOptions(from connectionOptions: UIScene.ConnectionOptions) -> [UIApplication.LaunchOptionsKey: Any]? {
        var options: [UIApplication.LaunchOptionsKey: Any] = [:]
        if let url = connectionOptions.urlContexts.first?.url {
            options[.url] = url
        }
        if let userActivity = connectionOptions.userActivities.first {
            options[.userActivityDictionary] = [
                UIApplication.LaunchOptionsKey.userActivityType: userActivity.activityType,
                "UIApplicationLaunchOptionsUserActivityKey": userActivity,
            ] as [AnyHashable: Any]
        }
        return options.isEmpty ? nil : options
    }

    // MARK: - Life cycle

    func sceneDidBecomeActive(_ scene: UIScene) {
        appDelegate?.applicationDidBecomeActive(UIApplication.shared)
    }

    func sceneWillResignActive(_ scene: UIScene) {
        appDelegate?.applicationWillResignActive(UIApplication.shared)
    }

    func sceneDidEnterBackground(_ scene: UIScene) {
        appDelegate?.applicationDidEnterBackground(UIApplication.shared)
    }

    func sceneWillEnterForeground(_ scene: UIScene) {
        appDelegate?.applicationWillEnterForeground(UIApplication.shared)
    }

    // MARK: - Deep Linking

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        for context in URLContexts {
            var options: [UIApplication.OpenURLOptionsKey: Any] = [.openInPlace: context.options.openInPlace]
            if let sourceApplication = context.options.sourceApplication {
                options[.sourceApplication] = sourceApplication
            }
            _ = appDelegate?.application(UIApplication.shared, open: context.url, options: options)
        }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = appDelegate?.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }
}
