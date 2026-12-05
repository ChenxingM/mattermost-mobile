// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {PortalHost} from '@gorhom/portal';
import {Redirect, router} from 'expo-router';
import {NativeTabs} from 'expo-router/unstable-native-tabs';
import {useEffect, useId, useMemo, useState} from 'react';
import {DeviceEventEmitter, View} from 'react-native';

import GlobalClassificationBannerContainer, {GLOBAL_BANNER_PORTAL_HOST} from '@components/global_classification_banner';
import {Events, Navigation as NavigationConstants, Screens} from '@constants';
import {useTheme} from '@context/theme';
import {withServerDatabase} from '@database/components';
import {useHasCredentials} from '@hooks/use_has_credentials';
import {TabBarRailContext, useTabBarRail} from '@screens/home/tab_bar/rail';
import {getExpoRouterPath} from '@screens/navigation';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    container: {
        flex: 1,
        backgroundColor: theme.sidebarBg,
    },
    card: {
        backgroundColor: theme.centerChannelBg,
    },
}));

const tabPressListeners = {
    tabPress: () => DeviceEventEmitter.emit(NavigationConstants.TAB_PRESSED),
};

// The events the rest of the app uses to drive the tabs
const useTabEvents = () => {
    const [isHidden, setIsHidden] = useState(false);

    useEffect(() => {
        const visible = DeviceEventEmitter.addListener(Events.TAB_BAR_VISIBLE, (show: boolean) => {
            setIsHidden(!show);
        });
        const home = DeviceEventEmitter.addListener(NavigationConstants.NAVIGATION_HOME, () => {
            router.navigate(getExpoRouterPath(Screens.CHANNEL_LIST)!);
        });
        const tab = DeviceEventEmitter.addListener(NavigationConstants.NAVIGATE_TO_TAB, ({screen, params = {}}: {screen: string; params?: Record<string, string>}) => {
            const pathname = getExpoRouterPath(screen as Parameters<typeof getExpoRouterPath>[0]);
            if (pathname) {
                router.navigate({pathname, params});
            }
        });

        return () => {
            visible.remove();
            home.remove();
            tab.remove();
        };
    }, []);

    return isHidden;
};

function AuthenticatedLayout() {
    const hasCredentials = useHasCredentials();
    const isRail = useTabBarRail();
    const isTabBarHidden = useTabEvents();
    const theme = useTheme();
    const styles = getStyleSheet(theme);

    // Two authenticated layouts can be mounted at once during a route transition, and
    // unmounting a PortalHost drops every portal registered under its name. Scoping the
    // name to this instance keeps the outgoing layout from clearing the incoming banner.
    const bannerHostName = `${GLOBAL_BANNER_PORTAL_HOST}-${useId()}`;

    const contentStyle = useMemo(() => ({backgroundColor: theme.centerChannelBg}), [theme.centerChannelBg]);

    // Both colors are needed for the asset catalog icons to be drawn as templates
    const iconColor = useMemo(() => ({
        default: changeOpacity(theme.centerChannelColor, 0.72),
        selected: theme.buttonBg,
    }), [theme.centerChannelColor, theme.buttonBg]);

    if (hasCredentials === null) {
        return null; // Loading
    }

    // Redirect to unauthenticated if no credentials
    if (!hasCredentials) {
        return <Redirect href='/(unauthenticated)'/>;
    }

    // The tab bar controller is the outermost container of the authenticated
    // screens, with a stack inside the home tab. This is the structure UIKit
    // needs to move the tab bar and the navigation bar items into the vertical
    // bar of an iPhone Duo.
    return (
        <TabBarRailContext.Provider value={isRail}>
            <View style={styles.container}>
                <GlobalClassificationBannerContainer hostName={bannerHostName}>
                    <NativeTabs
                        backBehavior='none'
                        hidden={isTabBarHidden}
                        screenListeners={tabPressListeners}
                        iconColor={iconColor}
                        tintColor={theme.buttonBg}
                    >
                        <NativeTabs.Trigger
                            name='(home)'
                            contentStyle={contentStyle}
                            unstable_nativeProps={{tabBarItemTestID: 'tab_bar.home.tab'}}
                        >
                            <NativeTabs.Trigger.Icon xcasset={{default: 'TabHome', selected: 'TabHomeSelected'}}/>
                            <NativeTabs.Trigger.Label>{'Home'}</NativeTabs.Trigger.Label>
                        </NativeTabs.Trigger>
                        <NativeTabs.Trigger
                            name={Screens.SEARCH}
                            contentStyle={contentStyle}
                            unstable_nativeProps={{tabBarItemTestID: 'tab_bar.search.tab'}}
                        >
                            <NativeTabs.Trigger.Icon xcasset={{default: 'TabSearch', selected: 'TabSearchSelected'}}/>
                            <NativeTabs.Trigger.Label>{'Search'}</NativeTabs.Trigger.Label>
                        </NativeTabs.Trigger>
                        <NativeTabs.Trigger
                            name={Screens.MENTIONS}
                            contentStyle={contentStyle}
                            unstable_nativeProps={{tabBarItemTestID: 'tab_bar.mentions.tab'}}
                        >
                            <NativeTabs.Trigger.Icon xcasset={{default: 'TabMentions', selected: 'TabMentionsSelected'}}/>
                            <NativeTabs.Trigger.Label>{'Mentions'}</NativeTabs.Trigger.Label>
                        </NativeTabs.Trigger>
                        <NativeTabs.Trigger
                            name={Screens.SAVED_MESSAGES}
                            contentStyle={contentStyle}
                            unstable_nativeProps={{tabBarItemTestID: 'tab_bar.saved_messages.tab'}}
                        >
                            <NativeTabs.Trigger.Icon xcasset={{default: 'TabSaved', selected: 'TabSavedSelected'}}/>
                            <NativeTabs.Trigger.Label>{'Saved'}</NativeTabs.Trigger.Label>
                        </NativeTabs.Trigger>
                        <NativeTabs.Trigger
                            name={Screens.ACCOUNT}
                            contentStyle={contentStyle}
                            unstable_nativeProps={{tabBarItemTestID: 'tab_bar.account.tab'}}
                        >
                            <NativeTabs.Trigger.Icon sf={{default: 'person.crop.circle', selected: 'person.crop.circle.fill'}}/>
                            <NativeTabs.Trigger.Label>{'Account'}</NativeTabs.Trigger.Label>
                        </NativeTabs.Trigger>
                    </NativeTabs>
                </GlobalClassificationBannerContainer>
                <PortalHost name={bannerHostName}/>
            </View>
        </TabBarRailContext.Provider>
    );
}

// Apply withServerDatabase HOC to entire layout
// This wraps the tabs with DatabaseProvider + ServerProvider + ThemeProvider
// When server switches, the entire layout remounts with new database
export default withServerDatabase(AuthenticatedLayout);
