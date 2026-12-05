// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import HorizontalSafeArea from '@components/horizontal_safe_area';
import {useTheme} from '@context/theme';
import {makeStyleSheetFromTheme} from '@utils/theme';

// Breathing room for the headers on screens that have no top safe area (iPhone Duo)
const MIN_TOP_INSET = 10;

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
}

// Every screen of the authenticated tabs is inset from the strip that holds the
// status items and the system bars, and sees no horizontal safe area itself
const TabScene = ({children}: Props) => {
    const theme = useTheme();
    const styles = getStyleSheet(theme);

    return (
        <HorizontalSafeArea
            contentStyle={styles.content}
            minTopInset={MIN_TOP_INSET}
            style={styles.container}
        >
            {children}
        </HorizontalSafeArea>
    );
};

export default TabScene;
