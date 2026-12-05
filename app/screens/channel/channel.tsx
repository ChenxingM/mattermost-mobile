// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {DeviceEventEmitter, type LayoutChangeEvent, Platform, StyleSheet} from 'react-native';
import {type Edge, SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';

import {storeLastViewedChannelIdAndServer, removeLastViewedChannelIdAndServer} from '@actions/app/global';
import {fetchPostsForChannel} from '@actions/remote/post';
import FloatingCallContainer from '@calls/components/floating_call_container';
import {WithoutBottomInset} from '@components/horizontal_safe_area';
import {HeaderInsetContext, useIsNativeBar} from '@components/navigation_header/native_bar';
import {Events, Screens} from '@constants';
import {useServerUrl} from '@context/server';
import useAndroidHardwareBackHandler from '@hooks/android_back_handler';
import {useChannelSwitch} from '@hooks/channel_switch';
import {useIsTablet} from '@hooks/device';
import {useDefaultHeaderHeight} from '@hooks/header';
import {useTeamSwitch} from '@hooks/team_switch';
import {TabBarRailContext} from '@screens/home/tab_bar/rail';
import {navigateBack} from '@screens/navigation';
import EphemeralStore from '@store/ephemeral_store';
import {useCurrentScreen} from '@store/navigation_store';

import ChannelContent from './channel_content';
import ChannelHeader from './header';
import useGMasDMNotice from './use_gm_as_dm_notice';

import type PreferenceModel from '@typings/database/models/servers/preference';

type ChannelProps = {
    channelId: string;
    showJoinCallBanner: boolean;
    isInACall: boolean;
    isCallsEnabledInChannel: boolean;
    groupCallsAllowed: boolean;
    showIncomingCalls: boolean;
    isTabletView?: boolean;
    dismissedGMasDMNotice: PreferenceModel[];
    currentUserId: string;
    channelType: ChannelType;
    hasGMasDMFeature: boolean;
    includeBookmarkBar?: boolean;
    includeChannelBanner: boolean;
    scheduledPostCount: number;
};

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
});

const Channel = ({
    channelId,
    showJoinCallBanner,
    isInACall,
    isCallsEnabledInChannel,
    groupCallsAllowed,
    showIncomingCalls,
    isTabletView,
    dismissedGMasDMNotice,
    channelType,
    currentUserId,
    hasGMasDMFeature,
    includeBookmarkBar,
    includeChannelBanner,
    scheduledPostCount,
}: ChannelProps) => {
    useGMasDMNotice(currentUserId, channelType, dismissedGMasDMNotice, hasGMasDMFeature);
    const isTablet = useIsTablet();
    const insets = useSafeAreaInsets();
    const [shouldRenderPosts, setShouldRenderPosts] = useState(false);
    const switchingTeam = useTeamSwitch();
    const switchingChannels = useChannelSwitch();
    const defaultHeight = useDefaultHeaderHeight();
    const [containerHeight, setContainerHeight] = useState(0);
    const serverUrl = useServerUrl();
    const shouldRender = !switchingTeam && !switchingChannels && shouldRenderPosts && Boolean(channelId);
    const currentScreen = useCurrentScreen();
    const isVisible = useMemo(() => {
        if (isTablet) {
            return currentScreen === Screens.CHANNEL_LIST;
        }

        return currentScreen === Screens.CHANNEL;
    }, [currentScreen, isTablet]);

    // In the tablet layout the tab bar is below the channel, unless it is on the side
    const tabBarOnSide = useContext(TabBarRailContext);
    const isFloatingHeader = useIsNativeBar();
    const safeAreaViewEdges: Edge[] = useMemo(() => {
        // The posts go down to the edge of the screen, under the composer
        if ((isTablet && !tabBarOnSide) || isFloatingHeader) {
            return ['left', 'right'];
        }
        return ['left', 'right', 'bottom'];
    }, [isFloatingHeader, isTablet, tabBarOnSide]);

    useAndroidHardwareBackHandler(Screens.CHANNEL, navigateBack);

    // Unfolding a foldable iPhone switches to the tablet layout, where the channel
    // has its own pane next to the list, so a channel pushed while folded goes away
    const isPushedOnFoldable = Platform.OS === 'ios' && !Platform.isPad && !isTabletView;
    useEffect(() => {
        if (isPushedOnFoldable && isTablet && currentScreen === Screens.CHANNEL) {
            navigateBack();
        }
    }, [isPushedOnFoldable, isTablet, currentScreen]);

    useEffect(() => {
        const listener = DeviceEventEmitter.addListener(Events.POST_DELETED_FOR_CHANNEL, ({serverUrl: url, channelId: id}) => {
            if (serverUrl === url && channelId === id) {
                fetchPostsForChannel(serverUrl, channelId, false, true);
            }
        });
        return () => listener.remove();
    }, [serverUrl, channelId]);

    const headerSpace = defaultHeight + (isTablet ? 0 : -insets.top);

    // Without a bar under the header the posts scroll under the title
    const marginTop = isFloatingHeader ? 0 : headerSpace;
    useEffect(() => {
        // This is done so that the header renders
        // and the screen does not look totally blank
        const raf = requestAnimationFrame(() => {
            setShouldRenderPosts(Boolean(channelId));
        });

        // This is done to give time to the WS event
        const t = setTimeout(() => {
            EphemeralStore.removeSwitchingToChannel(channelId);
        }, 500);

        storeLastViewedChannelIdAndServer(channelId);

        return () => {
            cancelAnimationFrame(raf);
            clearTimeout(t);
            removeLastViewedChannelIdAndServer();
            EphemeralStore.removeSwitchingToChannel(channelId);
        };
    }, [channelId]);

    const onLayout = useCallback((e: LayoutChangeEvent) => {
        setContainerHeight(e.nativeEvent.layout.height);
    }, []);

    const showFloatingCallContainer = showJoinCallBanner || isInACall || showIncomingCalls;

    return (
        <SafeAreaView
            style={styles.flex}
            edges={safeAreaViewEdges}
            testID='channel.screen'
            onLayout={onLayout}
        >
            <ChannelHeader
                channelId={channelId}
                callsEnabledInChannel={isCallsEnabledInChannel}
                groupCallsAllowed={groupCallsAllowed}
                isTabletView={isTabletView}
                shouldRenderBookmarks={shouldRender}
                shouldRenderChannelBanner={includeChannelBanner}
            />
            {shouldRender && (
                <HeaderInsetContext.Provider value={isFloatingHeader ? headerSpace : 0}>
                    <WithoutBottomInset enabled={isFloatingHeader}>
                        <ChannelContent
                            channelId={channelId}
                            marginTop={marginTop}
                            scheduledPostCount={scheduledPostCount}
                            containerHeight={containerHeight}
                            enabled={isVisible}
                        />
                    </WithoutBottomInset>
                </HeaderInsetContext.Provider>
            )}
            {showFloatingCallContainer && shouldRender &&
            <FloatingCallContainer
                channelId={channelId}
                showJoinCallBanner={showJoinCallBanner}
                showIncomingCalls={showIncomingCalls}
                isInACall={isInACall}
                includeBookmarkBar={includeBookmarkBar}
                includeChannelBanner={includeChannelBanner}
            />
            }
        </SafeAreaView>
    );
};

export default Channel;
