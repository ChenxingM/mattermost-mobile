// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useMemo} from 'react';
import {Platform, StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaFrame, useSafeAreaInsets, type Metrics} from 'react-native-safe-area-context';

type Props = {
    children: React.ReactNode;

    // Style of the inset content, the style prop is the one of the padding around it
    contentStyle?: StyleProp<ViewStyle>;

    // Read the insets of the place this is mounted in (a native modal has its
    // own safe area) instead of the ones of the closest provider above
    local?: boolean;

    // Space to leave at the top when there is no top safe area at all
    minTopInset?: number;
    style?: StyleProp<ViewStyle>;
};

const styles = StyleSheet.create({

    // Content that hides itself above the screen must not show in the padding
    content: {
        flex: 1,
        overflow: 'hidden',
    },
});

const HorizontalInsets = ({children, contentStyle, minTopInset = 0, style}: Omit<Props, 'local'>) => {
    const insets = useSafeAreaInsets();
    const frame = useSafeAreaFrame();
    const top = insets.top === 0 ? minTopInset : 0;

    const containerStyle = useMemo(() => [
        style,
        {paddingLeft: insets.left, paddingRight: insets.right, paddingTop: top},
    ], [style, insets.left, insets.right, top]);

    // The nested provider measures itself as soon as it mounts, this only
    // avoids rendering an empty frame until it does
    const initialMetrics = useMemo<Metrics>(() => ({
        frame: {x: 0, y: 0, width: frame.width - insets.left - insets.right, height: frame.height - top},
        insets: {top: insets.top, bottom: insets.bottom, left: 0, right: 0},
    }), [frame.width, frame.height, insets, top]);

    return (
        <View style={containerStyle}>
            <SafeAreaProvider
                initialMetrics={initialMetrics}
                style={[styles.content, contentStyle]}
            >
                {children}
            </SafeAreaProvider>
        </View>
    );
};

// For content that is laid out down to the edge of the screen, with its own
// controls floating over it: everything below stops accounting for the bottom
// safe area
export const WithoutBottomInset = ({children, enabled}: {children: React.ReactNode; enabled: boolean}) => {
    const insets = useSafeAreaInsets();
    const value = useMemo(() => ({...insets, bottom: 0}), [insets]);
    if (!enabled) {
        return children;
    }

    return (
        <SafeAreaInsetsContext.Provider value={value}>
            {children}
        </SafeAreaInsetsContext.Provider>
    );
};

// Some devices keep a permanent safe area on one side (the iPhone Duo draws the
// status items in a strip on the right of both screens). Screens handle the
// left and right insets inconsistently, so apply them once here and give
// everything below a provider that no longer reports them.
const HorizontalSafeArea = ({children, contentStyle, local, minTopInset, style}: Props) => {
    if (Platform.OS !== 'ios') {
        return <View style={[style, contentStyle]}>{children}</View>;
    }

    const content = (
        <HorizontalInsets
            contentStyle={contentStyle}
            minTopInset={minTopInset}
            style={style}
        >
            {children}
        </HorizontalInsets>
    );

    if (local) {
        return <SafeAreaProvider>{content}</SafeAreaProvider>;
    }

    return content;
};

export default HorizontalSafeArea;
