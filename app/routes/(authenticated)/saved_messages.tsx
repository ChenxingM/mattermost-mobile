// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import SavedMessages from '@screens/home/saved_messages';
import TabScene from '@screens/home/tab_bar/scene';

export default function SavedMessagesTab() {
    return (
        <TabScene>
            <SavedMessages/>
        </TabScene>
    );
}
