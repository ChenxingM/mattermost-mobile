// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useNavigation} from 'expo-router';
import {useCallback, useEffect} from 'react';
import {defineMessages, useIntl} from 'react-intl';
import {DeviceEventEmitter, Platform} from 'react-native';

import Header from '@components/navigation_header/header';
import {useNativeAppHeader} from '@components/navigation_header/native_bar';
import {Navigation, Screens} from '@constants';
import {useServerUrl} from '@context/server';
import {useTheme} from '@context/theme';
import {useIsTablet} from '@hooks/device';
import {useDefaultHeaderHeight} from '@hooks/header';
import {usePropsFromParams} from '@hooks/props_from_params';
import ThreadScreen from '@screens/thread';

import type {NativeStackHeaderProps} from '@react-navigation/native-stack';

// The pane is there once the screens pushed over the channel list are gone
const PANE_DELAY = 500;

const threadMessages = defineMessages({
    thread: {
        id: 'thread.header.thread',
        defaultMessage: 'Thread',
    },
    threadIn: {
        id: 'thread.header.thread_in',
        defaultMessage: 'in {channelName}',
    },
});

export default function ThreadRoute() {
    const navigation = useNavigation();
    const theme = useTheme();
    const intl = useIntl();
    const serverUrl = useServerUrl();
    const defaultHeight = useDefaultHeaderHeight();
    const {channelName, rootId, title: routeTitle} = usePropsFromParams<{channelName: string; rootId: string; title?: string}>();

    const title = routeTitle || intl.formatMessage(threadMessages.thread);
    const subtitle = channelName ? intl.formatMessage(threadMessages.threadIn, {channelName}) : undefined;

    const handleBack = useCallback(() => {
        navigation.goBack();
    }, [navigation]);

    // Unfolding a foldable iPhone switches to the layout with the channel list
    // in view, where the thread takes the pane of the channel
    const isTablet = useIsTablet();
    useEffect(() => {
        if (Platform.OS !== 'ios' || Platform.isPad || !isTablet) {
            return undefined;
        }

        // Not cancelled when this screen goes away, that is what it waits for
        navigation.goBack();
        setTimeout(() => {
            DeviceEventEmitter.emit(Navigation.NAVIGATION_HOME, Screens.THREAD, {rootId, channelName});
        }, PANE_DELAY);
        return undefined;
    }, [channelName, isTablet, navigation, rootId]);

    const isNativeBar = useNativeAppHeader({floating: true, title, subtitle});

    useEffect(() => {
        if (isNativeBar) {
            navigation.setOptions({presentation: 'card'});
            return;
        }

        navigation.setOptions({
            headerShown: true,
            presentation: 'card',
            header: ({options}: NativeStackHeaderProps) => (
                <Header
                    defaultHeight={defaultHeight}
                    hasSearch={false}
                    isLargeTitle={false}
                    heightOffset={0}
                    onBackPress={handleBack}
                    rightComponent={options.headerRight?.({canGoBack: true})}
                    subtitle={subtitle}
                    theme={theme}
                    title={title}
                />
            ),
        });
    }, [navigation, defaultHeight, handleBack, isNativeBar, subtitle, theme, title]);

    return (
        <ThreadScreen
            rootId={rootId}
            serverUrl={serverUrl}
        />
    );
}
