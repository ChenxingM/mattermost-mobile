// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useEffect, useState} from 'react';
import {DeviceEventEmitter, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useIsNativeBar} from '@components/navigation_header/native_bar';
import {Navigation, Screens} from '@constants';
import {useTheme} from '@context/theme';
import ParticipantPlaybooks from '@playbooks/screens/participant_playbooks';
import Channel from '@screens/channel';
import GlobalDraftsAndScheduledPosts from '@screens/global_drafts';
import GlobalThreads from '@screens/global_threads';
import {useMinTopInset} from '@screens/home/tab_bar/rail';
import ThreadPane from '@screens/thread/thread_pane';

import type {AvailableScreens} from '@typings/screens/navigation';

type SelectedView = {
    id: string;
    Component: any;
    params?: unknown;
}

type SelectedScreens = Extract<AvailableScreens, 'CHANNEL' | 'GLOBAL_DRAFTS' | 'GLOBAL_THREADS'>;

type Props = {
    onTeam: boolean;
    intialView: SelectedScreens;
}

const ComponentsList: Record<string, React.ComponentType<any>> = {
    [Screens.CHANNEL]: Channel,
    [Screens.GLOBAL_THREADS]: GlobalThreads,
    [Screens.GLOBAL_DRAFTS]: GlobalDraftsAndScheduledPosts,
    [Screens.PARTICIPANT_PLAYBOOKS]: ParticipantPlaybooks,
    [Screens.THREAD]: ThreadPane,
};

const channelScreen: SelectedView = {id: Screens.CHANNEL, Component: Channel};
const globalThreadsScreen: SelectedView = {id: Screens.GLOBAL_THREADS, Component: GlobalThreads};
const globalDraftsScreen: SelectedView = {id: Screens.GLOBAL_DRAFTS, Component: GlobalDraftsAndScheduledPosts};
const participantsPlaybooksScreen: SelectedView = {id: Screens.PARTICIPANT_PLAYBOOKS, Component: ParticipantPlaybooks};

const views = new Map([
    [Screens.CHANNEL, channelScreen],
    [Screens.GLOBAL_THREADS, globalThreadsScreen],
    [Screens.GLOBAL_DRAFTS, globalDraftsScreen],
    [Screens.PARTICIPANT_PLAYBOOKS, participantsPlaybooksScreen],
]);

// A thread goes back to the screen it was opened from
const nextView = (Component: React.ComponentType<any>, id: string, params?: unknown) => (previous: SelectedView): SelectedView => {
    if (id !== Screens.THREAD) {
        return {Component, id, params};
    }

    const previousScreen = previous.id === Screens.THREAD ? (previous.params as {previousScreen?: string}).previousScreen : previous.id;
    return {Component, id, params: {...(params as object), previousScreen}};
};

const styles = StyleSheet.create({
    cover: {
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
    },
    pane: {
        flex: 1,
    },
});

const AdditionalTabletView = ({onTeam, intialView}: Props) => {
    const [selected, setSelected] = useState<SelectedView>(views.get(intialView) || channelScreen);
    const [initiaLoad, setInitialLoad] = useState(true);
    const theme = useTheme();
    const isNativeBar = useIsNativeBar();
    const minTopInset = useMinTopInset();
    const insets = useSafeAreaInsets();

    useEffect(() => {
        const listener = DeviceEventEmitter.addListener(Navigation.NAVIGATION_HOME, (id: string, params?: unknown) => {
            const component = ComponentsList[id];
            if (component) {
                setSelected(nextView(component, id, params));
            }
        });

        return () => listener.remove();
    }, []);

    useEffect(() => {
        const t = setTimeout(() => {
            setInitialLoad(false);
        }, 0);

        return () => clearTimeout(t);
    }, []);

    if (!selected || !onTeam || initiaLoad) {
        return null;
    }

    const content = React.createElement(selected.Component, {isTabletView: true, ...(selected.params || {})});
    if (!isNativeBar) {
        return content;
    }

    // Without a header bar the pane covers the space the channel list keeps
    // above itself. The cover is not a background of the pane: the system
    // material is not drawn inside a view with one
    const topSpace = insets.top + minTopInset;
    return (
        <View style={[styles.pane, {marginTop: -topSpace}]}>
            <View style={[styles.cover, {height: topSpace, backgroundColor: theme.centerChannelBg}]}/>
            {content}
        </View>
    );
};

export default AdditionalTabletView;
