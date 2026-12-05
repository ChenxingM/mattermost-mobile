// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Stack} from 'expo-router';
import React, {type ComponentProps, useContext, useMemo} from 'react';

import {NativeBarProvider} from '@components/navigation_header/native_bar';
import {Screens} from '@constants';
import {useTheme} from '@context/theme';
import {useIsTablet} from '@hooks/device';
import {TabBarRailContext} from '@screens/home/tab_bar/rail';
import TabScene from '@screens/home/tab_bar/scene';
import {makeStyleSheetFromTheme} from '@utils/theme';
import {typography} from '@utils/typography';

import type {NativeStackNavigationOptions} from '@react-navigation/native-stack';

export const unstable_settings = {
    initialRouteName: Screens.CHANNEL_LIST,
};

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    card: {
        backgroundColor: theme.centerChannelBg,
    },
}));

const ScreenLayout: NonNullable<ComponentProps<typeof Stack>['screenLayout']> = ({children, navigation, options, route}) => {
    // With the bars next to the status items only the channel list has a header
    // of its own color, and in the tablet layout the channel is the one next to them
    const isRail = useContext(TabBarRailContext);
    const isTablet = useIsTablet();

    return (
        <TabScene hasHeaderBar={!isRail || (route.name === Screens.CHANNEL_LIST && !isTablet)}>
            <NativeBarProvider
                navigation={navigation}
                options={options}
            >
                {children}
            </NativeBarProvider>
        </TabScene>
    );
};

const screenLayout: ComponentProps<typeof Stack>['screenLayout'] = (props) => <ScreenLayout {...props}/>;

// The home tab: the channel list and every screen that is pushed over it
export default function HomeStackLayout() {
    const theme = useTheme();
    const styles = getStyleSheet(theme);

    const stackScreenOptions = useMemo<NativeStackNavigationOptions>(() => ({
        headerShown: false,
        animation: 'default',
        contentStyle: styles.card,
        headerBackButtonDisplayMode: 'minimal',
        headerBackButtonMenuEnabled: false,
        headerTitleStyle: {
            ...typography('Body', 300, 'SemiBold'),
        },
        headerTintColor: theme.sidebarHeaderTextColor,
    }), [styles, theme.sidebarHeaderTextColor]);

    return (
        <Stack
            screenLayout={screenLayout}
            screenOptions={stackScreenOptions}
        >
            <Stack.Screen
                name={Screens.CHANNEL_LIST}
                options={{animation: 'none'}}
            />
        </Stack>
    );
}
