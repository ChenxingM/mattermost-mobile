// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {PortalHost} from '@gorhom/portal';
import {Stack, Redirect} from 'expo-router';
import {useId, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import GlobalClassificationBannerContainer, {GLOBAL_BANNER_PORTAL_HOST} from '@components/global_classification_banner';
import HorizontalSafeArea from '@components/horizontal_safe_area';
import {useTheme} from '@context/theme';
import {withServerDatabase} from '@database/components';
import {useHasCredentials} from '@hooks/use_has_credentials';
import TabRail, {TabBarRailContext, useTabBarRail} from '@screens/home/tab_bar/rail';
import {makeStyleSheetFromTheme} from '@utils/theme';
import {typography} from '@utils/typography';

import type {NativeStackNavigationOptions} from '@react-navigation/native-stack';

// Breathing room for the headers on screens that have no top safe area (iPhone Duo)
const MIN_TOP_INSET = 10;

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    safeAreaView: {
        flex: 1,
        backgroundColor: theme.sidebarBg,
    },
    card: {
        backgroundColor: theme.centerChannelBg,
    },
}));

const layoutStyles = StyleSheet.create({
    flex: {flex: 1},
});

function AuthenticatedLayout() {
    const hasCredentials = useHasCredentials();
    const isRail = useTabBarRail();
    const theme = useTheme();
    const styles = getStyleSheet(theme);

    // Two authenticated layouts can be mounted at once during a route transition, and
    // unmounting a PortalHost drops every portal registered under its name. Scoping the
    // name to this instance keeps the outgoing layout from clearing the incoming banner.
    const bannerHostName = `${GLOBAL_BANNER_PORTAL_HOST}-${useId()}`;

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

    if (hasCredentials === null) {
        return null; // Loading
    }

    // Redirect to unauthenticated if no credentials
    if (!hasCredentials) {
        return <Redirect href='/(unauthenticated)'/>;
    }

    return (
        <TabBarRailContext.Provider value={isRail}>
            <View style={layoutStyles.flex}>
                <HorizontalSafeArea
                    minTopInset={MIN_TOP_INSET}
                    style={styles.safeAreaView}
                >
                    <GlobalClassificationBannerContainer hostName={bannerHostName}>
                        <Stack screenOptions={stackScreenOptions}>
                            <Stack.Screen name='(home)'/>
                        </Stack>
                    </GlobalClassificationBannerContainer>
                    <PortalHost name={bannerHostName}/>
                </HorizontalSafeArea>
                {isRail && <TabRail/>}
            </View>
        </TabBarRailContext.Provider>
    );
}

// Apply withServerDatabase HOC to entire layout
// This wraps the Stack with DatabaseProvider + ServerProvider + ThemeProvider
// When server switches, the entire layout remounts with new database
export default withServerDatabase(AuthenticatedLayout);
