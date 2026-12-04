// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {NativeTabs} from 'expo-router/unstable-native-tabs';
import React, {useMemo} from 'react';

import {Screens} from '@constants';
import {useTheme} from '@context/theme';

export default function TabLayout() {
    const theme = useTheme();
    const contentStyle = useMemo(() => ({backgroundColor: theme.centerChannelBg}), [theme.centerChannelBg]);

    return (
        <NativeTabs
            backBehavior='none'
            tintColor={theme.buttonBg}
        >
            <NativeTabs.Trigger
                name='index'
                hidden={true}
            />
            <NativeTabs.Trigger
                name={Screens.CHANNEL_LIST}
                contentStyle={contentStyle}
                unstable_nativeProps={{tabBarItemTestID: 'tab_bar.home.tab'}}
            >
                <NativeTabs.Trigger.Icon sf={{default: 'house', selected: 'house.fill'}}/>
                <NativeTabs.Trigger.Label>{'Home'}</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger
                name={Screens.SEARCH}
                contentStyle={contentStyle}
                unstable_nativeProps={{tabBarItemTestID: 'tab_bar.search.tab'}}
            >
                <NativeTabs.Trigger.Icon sf='magnifyingglass'/>
                <NativeTabs.Trigger.Label>{'Search'}</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger
                name={Screens.MENTIONS}
                contentStyle={contentStyle}
                unstable_nativeProps={{tabBarItemTestID: 'tab_bar.mentions.tab'}}
            >
                <NativeTabs.Trigger.Icon sf='at'/>
                <NativeTabs.Trigger.Label>{'Mentions'}</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger
                name={Screens.SAVED_MESSAGES}
                contentStyle={contentStyle}
                unstable_nativeProps={{tabBarItemTestID: 'tab_bar.saved_messages.tab'}}
            >
                <NativeTabs.Trigger.Icon sf={{default: 'bookmark', selected: 'bookmark.fill'}}/>
                <NativeTabs.Trigger.Label>{'Saved'}</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger
                name={Screens.ACCOUNT}
                contentStyle={contentStyle}
                unstable_nativeProps={{tabBarItemTestID: 'tab_bar.account.tab'}}
            >
                <NativeTabs.Trigger.Icon sf={{default: 'person.crop.circle', selected: 'person.crop.circle.fill'}}/>
                <NativeTabs.Trigger.Label>{'Account'}</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
        </NativeTabs>
    );
}
