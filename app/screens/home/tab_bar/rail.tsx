// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {GlassView, isLiquidGlassAvailable} from 'expo-glass-effect';
import {useSegments} from 'expo-router';
import React, {createContext, useCallback, useEffect, useRef, useState} from 'react';
import {DeviceEventEmitter, Platform, Pressable, View} from 'react-native';
import {useSafeAreaFrame, useSafeAreaInsets} from 'react-native-safe-area-context';

import {Navigation as NavigationConstants, Screens} from '@constants';
import {useTheme} from '@context/theme';
import {useIsTablet} from '@hooks/device';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';

import Account from './account';
import Home from './home';
import Mentions from './mentions';
import SavedMessages from './saved_messages';
import Search from './search';

// True while the tab bar is drawn as a rail next to the status items instead of
// as a bar at the bottom of the home screens
export const TabBarRailContext = createContext(false);

const RAIL_ITEM_SIZE = 52;
const RAIL_STATUS_ITEMS_HEIGHT = 150;
const RAIL_SETTLE_DELAY = 500;
const canUseGlass = isLiquidGlassAvailable();

const TABS = [
    {name: Screens.CHANNEL_LIST, testID: 'tab_bar.home.tab', Component: Home},
    {name: Screens.SEARCH, testID: 'tab_bar.search.tab', Component: Search},
    {name: Screens.MENTIONS, testID: 'tab_bar.mentions.tab', Component: Mentions},
    {name: Screens.SAVED_MESSAGES, testID: 'tab_bar.saved_messages.tab', Component: SavedMessages},
    {name: Screens.ACCOUNT, testID: 'tab_bar.account.tab', Component: Account},
];

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    rail: {
        alignItems: 'center',
        bottom: 0,
        justifyContent: 'center',
        paddingTop: RAIL_STATUS_ITEMS_HEIGHT,
        position: 'absolute',
        right: 0,
        top: 0,
    },
    hidden: {
        display: 'none',
    },
    items: {
        borderRadius: (RAIL_ITEM_SIZE + 8) / 2,
        overflow: 'hidden',
        padding: 4,
    },
    itemsFallback: {
        backgroundColor: changeOpacity(theme.centerChannelColor, 0.08),
    },
    glass: {
        bottom: 0,
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
    },
    item: {
        alignItems: 'center',
        borderRadius: RAIL_ITEM_SIZE / 2,
        height: RAIL_ITEM_SIZE,
        justifyContent: 'center',
        width: RAIL_ITEM_SIZE,
    },
    itemFocused: {
        backgroundColor: changeOpacity(theme.buttonBg, 0.16),
    },
    itemPressed: {
        opacity: 0.72,
    },
}));

// Some devices keep the status items in a strip on the right of the screen
// (the iPhone Duo, on both of its screens) and the system puts its own bars in
// that strip. A phone held in landscape also has a right inset, but its window
// is wider than tall and not regular in both size classes.
// Must be used above the provider that hides the horizontal insets.
export const useTabBarRail = () => {
    const insets = useSafeAreaInsets();
    const {width, height} = useSafeAreaFrame();
    const isTablet = useIsTablet();
    const current = Platform.OS === 'ios' && insets.right > 0 && (height > width || isTablet);
    const [isRail, setIsRail] = useState(current);

    // The insets change a few times while the device folds or unfolds, wait for
    // them to settle so the screens are not laid out again for every step
    useEffect(() => {
        if (current === isRail) {
            return undefined;
        }
        const timeout = setTimeout(() => setIsRail(current), RAIL_SETTLE_DELAY);
        return () => clearTimeout(timeout);
    }, [current, isRail]);

    return isRail;
};

type TabRailItemProps = {
    isFocused: boolean;
    name: string;
    testID: string;
    Component: React.ComponentType<{isFocused: boolean; theme: Theme}>;
}

const TabRailItem = ({isFocused, name, testID, Component}: TabRailItemProps) => {
    const theme = useTheme();
    const style = getStyleSheet(theme);

    const onPress = useCallback(() => {
        DeviceEventEmitter.emit(NavigationConstants.TAB_PRESSED);
        DeviceEventEmitter.emit(NavigationConstants.NAVIGATE_TO_TAB, {screen: name});
    }, [name]);

    return (
        <Pressable
            accessibilityRole='button'
            accessibilityState={isFocused ? {selected: true} : {}}
            onPress={onPress}
            style={({pressed}) => [style.item, isFocused && style.itemFocused, pressed && style.itemPressed]}
            testID={testID}
        >
            <Component
                isFocused={isFocused}
                theme={theme}
            />
        </Pressable>
    );
};

// The home tabs, laid out vertically over the strip that holds the status items
const TabRail = () => {
    const theme = useTheme();
    const style = getStyleSheet(theme);
    const insets = useSafeAreaInsets();
    const segments: string[] = useSegments();

    // Keep the last width, the inset is briefly reported as 0 while folding
    const width = useRef(insets.right);
    if (insets.right > 0) {
        width.current = insets.right;
    }

    // Modals and bottom sheets are other routes shown over the home screens,
    // only the authenticated routes say whether the home tabs are on screen
    const location = useRef({isHome: true, tab: Screens.CHANNEL_LIST as string});
    if (segments[0] === '(authenticated)') {
        location.current = {isHome: segments[1] === '(home)', tab: segments[2] ?? Screens.CHANNEL_LIST};
    }
    const {isHome, tab} = location.current;

    return (
        <View
            pointerEvents='box-none'
            style={[style.rail, {paddingBottom: insets.bottom, width: width.current}, !isHome && style.hidden]}
        >
            <View style={[style.items, !canUseGlass && style.itemsFallback]}>
                {canUseGlass &&
                    <GlassView
                        glassEffectStyle='regular'
                        style={style.glass}
                    />
                }
                {TABS.map(({name, testID, Component}) => (
                    <TabRailItem
                        key={name}
                        isFocused={tab === name}
                        name={name}
                        testID={testID}
                        Component={Component}
                    />
                ))}
            </View>
        </View>
    );
};

export default TabRail;
