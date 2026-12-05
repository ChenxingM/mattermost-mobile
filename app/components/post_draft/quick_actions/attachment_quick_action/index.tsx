// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MenuView, type NativeActionEvent} from '@react-native-menu/menu';
import {isLiquidGlassAvailable} from 'expo-glass-effect';
import React, {useCallback, useMemo} from 'react';
import {View} from 'react-native';

import CompassIcon from '@components/compass_icon';
import TouchableWithFeedback from '@components/touchable_with_feedback';
import {ICON_SIZE} from '@constants/post_draft';
import {useKeyboardState} from '@context/keyboard_state';
import {useTheme} from '@context/theme';
import {useAttachmentActions} from '@screens/attachment_options/attachment_options';
import {openAttachmentOptions} from '@utils/navigation';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';

import type {QuickActionAttachmentProps} from '@typings/components/post_draft_quick_action';

// Where the composer is a sheet of glass the options are a menu of the system, on the button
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
    }, [blurAndDismissKeyboard, onUploadFiles, maxFilesReached, disabled, showAttachLogs, testID, fileCount, maxFileCount]);

    const actionTestID = disabled ? `${testID}.disabled` : testID;

    const menuActions = useMemo(() => actions.map((action) => ({
        id: action.testID,
        image: action.sfSymbol,
        title: action.text,
    })), [actions]);

    const onMenuAction = useCallback(({nativeEvent}: NativeActionEvent) => {
        actions.find((action) => action.testID === nativeEvent.event)?.onPress();
    }, [actions]);

    if (usesNativeMenu && !disabled) {
        // The system opens the menu and gives the feedback of the press
        return (
            <MenuView
                actions={menuActions}
                onPressAction={onMenuAction}
                style={style.wrapper}
                testID={actionTestID}
            >
                <View style={style.iconContainer}>
                    <CompassIcon
                        name='plus'
                        size={ICON_SIZE}
                        color={iconColor}
                        style={style.icon}
                    />
                </View>
            </MenuView>
        );
    }

    return (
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
    );
}

