// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import React, {useCallback, useMemo} from 'react';
import {defineMessages, useIntl} from 'react-intl';
import {DeviceEventEmitter, StyleSheet, View} from 'react-native';

import Header from '@components/navigation_header/header';
import {HeaderInsetContext, useNativeBarItems} from '@components/navigation_header/native_bar';
import {Navigation, Screens} from '@constants';
import {useServerUrl} from '@context/server';
import {useTheme} from '@context/theme';
import {useDefaultHeaderHeight} from '@hooks/header';
import {observeIsCRTEnabled} from '@queries/servers/thread';

import ThreadFollowButton from './thread_follow_button';

import ThreadScreen from './index';

import type {NativeStackHeaderItem} from '@react-navigation/native-stack';
import type {WithDatabaseArgs} from '@typings/database/database';

type Props = {
    channelName?: string;
    isCRTEnabled: boolean;

    // The screen of the pane the thread was opened from
    previousScreen?: string;
    rootId: string;
};

const messages = defineMessages({
    back: {id: 'mobile.thread_pane.back', defaultMessage: 'Back'},
    thread: {id: 'thread.header.thread', defaultMessage: 'Thread'},
    threadIn: {id: 'thread.header.thread_in', defaultMessage: 'in {channelName}'},
});

const styles = StyleSheet.create({
    header: {
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
        zIndex: 10,
    },
});

// A thread next to the channel list, for the layouts that have a pane for the
// channel. Its back button is one of the buttons the system draws.
const ThreadPane = ({channelName, isCRTEnabled, previousScreen = Screens.CHANNEL, rootId}: Props) => {
    const intl = useIntl();
    const theme = useTheme();
    const serverUrl = useServerUrl();
    const defaultHeight = useDefaultHeaderHeight();

    const onBack = useCallback(() => {
        DeviceEventEmitter.emit(Navigation.NAVIGATION_HOME, previousScreen);
    }, [previousScreen]);

    const backItem = useMemo<NativeStackHeaderItem[]>(() => [{
        type: 'button',
        icon: {type: 'sfSymbol', name: 'chevron.backward'},
        label: intl.formatMessage(messages.back),
        onPress: onBack,
    }], [intl, onBack]);
    useNativeBarItems(backItem);

    const subtitle = channelName ? intl.formatMessage(messages.threadIn, {channelName}) : undefined;

    return (
        <HeaderInsetContext.Provider value={defaultHeight}>
            <ThreadScreen
                rootId={rootId}
                serverUrl={serverUrl}
            />
            <View
                pointerEvents='box-none'
                style={styles.header}
            >
                <Header
                    defaultHeight={defaultHeight}
                    hasSearch={false}
                    heightOffset={0}
                    isLargeTitle={false}
                    rightComponent={isCRTEnabled ? <ThreadFollowButton threadId={rootId}/> : undefined}
                    showBackButton={false}
                    subtitle={subtitle}
                    theme={theme}
                    title={intl.formatMessage(messages.thread)}
                />
            </View>
        </HeaderInsetContext.Provider>
    );
};

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    isCRTEnabled: observeIsCRTEnabled(database),
}));

export default withDatabase(enhanced(ThreadPane));
