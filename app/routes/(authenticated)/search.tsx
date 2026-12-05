// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import Search from '@screens/home/search';
import TabScene from '@screens/home/tab_bar/scene';

export default function SearchTab() {
    return (
        <TabScene>
            <Search/>
        </TabScene>
    );
}
