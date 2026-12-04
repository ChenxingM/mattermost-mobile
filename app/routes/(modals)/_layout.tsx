// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Stack} from 'expo-router';
import {useMemo} from 'react';
import {StyleSheet} from 'react-native';

import HorizontalSafeArea from '@components/horizontal_safe_area';
import {useTheme} from '@context/theme';
import {withServerDatabase} from '@database/components';

const styles = StyleSheet.create({
    flex: {flex: 1},
});

const screenOptions = {headerShown: true, headerBackButtonMenuEnabled: false};

function ModalsLayout() {
    const theme = useTheme();
    const style = useMemo(() => [styles.flex, {backgroundColor: theme.sidebarBg}], [theme.sidebarBg]);

    return (
        <HorizontalSafeArea
            local={true}
            style={style}
        >
            <Stack screenOptions={screenOptions}/>
        </HorizontalSafeArea>
    );
}

export default withServerDatabase(ModalsLayout);
