// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';

import {useTheme} from '@context/theme';
import {useDefaultHeaderHeight} from '@hooks/header';
import {TabBarRailContext} from '@screens/home/tab_bar/rail';

import Header from './header';

import type {CompassIconName} from '@components/compass_icon';
import type {NavigationButtonProps} from '@components/navigation_button';
import type {NativeStackHeaderItem, NativeStackNavigationOptions} from '@react-navigation/native-stack';

// The header the app draws for screens that do not render one themselves
export type AppHeaderProps = {

    // Draws the header over the screen instead of above it, for screens whose
    // content scrolls under it (see HeaderInsetContext)
    floating?: boolean;
    hasSearch?: boolean;
    heightOffset?: number;
    isLargeTitle?: boolean;
    subtitle?: string;
    title: string;
    titleTestID?: string;
};

type NativeBar = {
    setAppHeader: (props?: AppHeaderProps) => void;
    setItems: (id: string, items?: NativeStackHeaderItem[]) => void;
};

type ProviderProps = {
    children: React.ReactNode;
    navigation: {
        canGoBack: () => boolean;
        setOptions: (options: NativeStackNavigationOptions) => void;
    };
    options: NativeStackNavigationOptions;
};

const NativeBarContext = createContext<NativeBar | undefined>(undefined);

// The space a header that floats over the screen covers at the top of it
export const HeaderInsetContext = createContext(0);

const styles = StyleSheet.create({
    floating: {
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
        zIndex: 10,
    },
});

const SF_SYMBOLS: Partial<Record<CompassIconName, string>> = {
    'account-plus-outline': 'person.badge.plus',
    'clock-outline': 'clock',
    close: 'xmark',
    'dots-horizontal': 'ellipsis',
    'dots-vertical': 'ellipsis',
    'filter-variant': 'line.3.horizontal.decrease',
    magnify: 'magnifyingglass',
    'phone-in-talk': 'phone',
    'phone-outline': 'phone',
    plus: 'plus',
    'product-playbooks': 'checklist',
};
const DEFAULT_SF_SYMBOL = 'circle';

const RESET_OPTIONS: NativeStackNavigationOptions = {
    headerShown: false,
    headerTransparent: false,
    unstable_headerRightItems: undefined,
};

export const toNativeBarItems = (buttons: NavigationButtonProps[] = []): NativeStackHeaderItem[] => buttons.map((b) => ({
    type: 'button',
    accessibilityLabel: b.accessibilityLabel,
    badge: b.count === undefined ? undefined : {value: b.count},
    disabled: b.disabled || b.isLoading,
    icon: b.iconName ? {type: 'sfSymbol', name: SF_SYMBOLS[b.iconName] ?? DEFAULT_SF_SYMBOL} : undefined,
    identifier: b.id,
    label: b.text ?? b.accessibilityLabel ?? b.id ?? '',
    onPress: b.onPress,
} as NativeStackHeaderItem));

// Wraps a screen of a native stack. While the system keeps its bars next to the
// status items, the back button and the header buttons of the screen are given
// to the native navigation bar so the system places them there, and the app
// header only draws the title.
export const NativeBarProvider = ({children, navigation, options}: ProviderProps) => {
    const enabled = useContext(TabBarRailContext);
    const theme = useTheme();
    const defaultHeight = useDefaultHeaderHeight();
    const [appHeader, setAppHeader] = useState<AppHeaderProps>();
    const sources = useRef(new Map<string, NativeStackHeaderItem[]>());
    const used = useRef(false);

    const setItems = useCallback((id: string, items?: NativeStackHeaderItem[]) => {
        if (items) {
            sources.current.set(id, items);
        } else {
            sources.current.delete(id);
        }
        used.current = true;
        const merged = Array.from(sources.current.values()).flat();
        navigation.setOptions({
            header: undefined,
            headerShown: true,
            headerTransparent: true,
            title: '',
            unstable_headerRightItems: () => merged,
        });
    }, [navigation]);

    const value = useMemo(() => (enabled ? {setAppHeader, setItems} : undefined), [enabled, setItems]);

    useEffect(() => {
        if (enabled) {
            return undefined;
        }

        // The bars went back to their usual place, the screens set their own headers again
        if (used.current) {
            used.current = false;
            sources.current.clear();
            navigation.setOptions(RESET_OPTIONS);
        }
        setAppHeader(undefined);
        return undefined;
    }, [enabled, navigation]);

    const showAppHeader = enabled && Boolean(appHeader);
    const isFloating = showAppHeader && Boolean(appHeader?.floating);
    const header = showAppHeader && appHeader ? (
        <Header
            defaultHeight={defaultHeight}
            hasSearch={appHeader.hasSearch ?? false}
            heightOffset={appHeader.heightOffset ?? 0}
            isLargeTitle={appHeader.isLargeTitle ?? false}
            rightComponent={options.headerRight?.({canGoBack: navigation.canGoBack()})}
            subtitle={appHeader.subtitle}
            theme={theme}
            title={appHeader.title}
            titleTestID={appHeader.titleTestID}
        />
    ) : null;

    return (
        <NativeBarContext.Provider value={value}>
            <HeaderInsetContext.Provider value={isFloating ? defaultHeight : 0}>
                {!isFloating && header}
                {children}
                {isFloating &&
                <View
                    pointerEvents='box-none'
                    style={styles.floating}
                >
                    {header}
                </View>
                }
            </HeaderInsetContext.Provider>
        </NativeBarContext.Provider>
    );
};

export const useIsNativeBar = () => Boolean(useContext(NativeBarContext));

// True when the back button and the given items are drawn by the system
export const useNativeBarItems = (items?: NativeStackHeaderItem[]) => {
    const bar = useContext(NativeBarContext);
    const id = useId();
    const setItems = bar?.setItems;

    useEffect(() => {
        setItems?.(id, items ?? []);
    }, [items, id, setItems]);

    useEffect(() => () => setItems?.(id), [id, setItems]);

    return Boolean(bar);
};

// For screens that set the app header as the header of the navigator: true when
// it is drawn inside the screen instead, under the native navigation bar
export const useNativeAppHeader = ({floating, hasSearch, heightOffset, isLargeTitle, subtitle, title, titleTestID}: AppHeaderProps) => {
    const bar = useContext(NativeBarContext);
    const setAppHeader = bar?.setAppHeader;

    useEffect(() => {
        setAppHeader?.({floating, hasSearch, heightOffset, isLargeTitle, subtitle, title, titleTestID});
    }, [setAppHeader, floating, hasSearch, heightOffset, isLargeTitle, subtitle, title, titleTestID]);

    return Boolean(bar);
};
