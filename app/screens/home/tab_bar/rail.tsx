// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {createContext, useContext, useEffect, useState} from 'react';
import {Platform} from 'react-native';
import {useSafeAreaFrame, useSafeAreaInsets} from 'react-native-safe-area-context';

import {useIsTablet} from '@hooks/device';

// True while the tab bar is drawn next to the status items instead of as a bar
// at the bottom of the home screens
export const TabBarRailContext = createContext(false);

const RAIL_SETTLE_DELAY = 500;
const MIN_TOP_INSET = 10;

// With the status items on the side there is no top safe area at all, the
// headers still keep some room from the edge of the screen
export const useMinTopInset = () => {
    const isRail = useContext(TabBarRailContext);
    const insets = useSafeAreaInsets();
    return isRail && insets.top === 0 ? MIN_TOP_INSET : 0;
};

// Some devices keep the status items in a strip on the right of the screen
// (the iPhone Duo, on both of its screens) and the system moves the tab bar and
// the navigation bar items into that strip. A phone held in landscape also has
// a right inset, but its window is wider than tall and not regular in both
// size classes.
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
