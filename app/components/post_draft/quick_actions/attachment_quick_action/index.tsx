// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {isLiquidGlassAvailable} from 'expo-glass-effect';
import React, {useCallback, useRef} from 'react';
import {useIntl} from 'react-intl';
import {ActionSheetIOS, findNodeHandle, View} from 'react-native';

import CompassIcon from '@components/compass_icon';
import TouchableWithFeedback from '@components/touchable_with_feedback';
import {ICON_SIZE} from '@constants/post_draft';
import {useKeyboardState} from '@context/keyboard_state';
import {useTheme} from '@context/theme';
import {useAttachmentActions} from '@screens/attachment_options/attachment_options';
import {openAttachmentOptions} from '@utils/navigation';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';

import type {QuickActionAttachmentProps} from '@typings/components/post_draft_quick_action';

// Where the composer is a sheet of glass the options are a menu of the system, next to the button
const usesNativeMenu = isLiquidGlassAvailable();

const getStyleSheet = makeStyleSheetFromTheme((theme) => {
    return {
        iconContainer: {
            display: 'flex',
            backgroundColor: changeOpacity(theme.centerChannelColor, 0.08),
            borderRadius: 20,
            alignItems: 'center',
            alignSelf: 'center',
            justifyContent: 'center',
            width: 40,
            height: 40,
            marginRight: 8,
        },
        icon: {
            alignSelf: 'center',
        },
        wrapper: {
            justifyContent: 'center',
        },
    };
});

export default function AttachmentQuickAction({
    disabled,
    fileCount = 0,
    onUploadFiles,
    maxFilesReached,
    maxFileCount,
    showAttachLogs,
    testID = '',
}: QuickActionAttachmentProps) {
    const theme = useTheme();
    const intl = useIntl();
    const buttonRef = useRef<View>(null);
    const actions = useAttachmentActions({
        onUploadFiles,
        maxFilesReached,
        canUploadFiles: !disabled,
        showAttachLogs,
        fileCount,
        maxFileCount,
    });
    const {blurAndDismissKeyboard} = useKeyboardState();
    const style = getStyleSheet(theme);
    const iconColor = disabled ? changeOpacity(theme.centerChannelColor, 0.16) : changeOpacity(theme.centerChannelColor, 0.64);

    const openFileAttachmentOptions = useCallback(async () => {
        if (usesNativeMenu) {
            const options = actions.map((action) => action.text);
            options.push(intl.formatMessage({id: 'mobile.post.cancel', defaultMessage: 'Cancel'}));
            ActionSheetIOS.showActionSheetWithOptions({
                anchor: findNodeHandle(buttonRef.current) ?? undefined,
                cancelButtonIndex: options.length - 1,
                options,
            }, (index) => {
                actions[index]?.onPress();
            });
            return;
        }

        await blurAndDismissKeyboard();

        openAttachmentOptions({
            onUploadFiles,
            maxFilesReached,
            canUploadFiles: !disabled,
            showAttachLogs,
            testID,
            fileCount,
            maxFileCount,
        });
    }, [actions, intl, blurAndDismissKeyboard, onUploadFiles, maxFilesReached, disabled, showAttachLogs, testID, fileCount, maxFileCount]);

    const actionTestID = disabled ? `${testID}.disabled` : testID;

    return (
        <View
            collapsable={false}
            ref={buttonRef}
            style={style.wrapper}
        >
            <TouchableWithFeedback
                testID={actionTestID}
                disabled={disabled}
                onPress={openFileAttachmentOptions}
                style={style.iconContainer}
                type={'opacity'}
            >
                <CompassIcon
                    name='plus'
                    size={ICON_SIZE}
                    color={iconColor}
                    style={style.icon}
                />
            </TouchableWithFeedback>
        </View>
    );
}

