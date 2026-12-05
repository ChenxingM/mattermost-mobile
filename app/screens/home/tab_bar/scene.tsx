// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import HorizontalSafeArea from '@components/horizontal_safe_area';
import {useTheme} from '@context/theme';
import {makeStyleSheetFromTheme} from '@utils/theme';

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    container: {
        backgroundColor: theme.sidebarBg,
        flex: 1,
    },
    content: {
        backgroundColor: theme.centerChannelBg,
    },
}));

type Props = {
    children: React.ReactNode;

    // The strip next to the screen has the color of its header bar, or of its
    // content when it has no bar
    hasHeaderBar?: boolean;
}

// Every screen of the authenticated tabs is inset from the strip that holds the
// status items and the system bars, and sees no horizontal safe area itself
const TabScene = ({children, hasHeaderBar = true}: Props) => {
    const theme = useTheme();
    const styles = getStyleSheet(theme);

    return (
        <HorizontalSafeArea
            contentStyle={styles.content}
            style={[styles.container, !hasHeaderBar && styles.content]}
        >
            {children}
        </HorizontalSafeArea>
    );
};

export default TabScene;
