// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {GlassView, isLiquidGlassAvailable} from 'expo-glass-effect';
import React, {useCallback, useMemo, useState} from 'react';
import {useIntl} from 'react-intl';
import {type LayoutChangeEvent, Platform, ScrollView, View} from 'react-native';
import Animated, {FadeIn, type LayoutAnimationFunction, useAnimatedReaction, useReducedMotion, withTiming} from 'react-native-reanimated';
import {type Edge, SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {scheduleOnRN} from 'react-native-worklets';

import RewritingIndicator from '@agents/components/rewriting_indicator';
import {Screens} from '@constants';
import {useKeyboardState} from '@context/keyboard_state';
import {useServerUrl} from '@context/server';
import {useTheme} from '@context/theme';
import {useIsTablet} from '@hooks/device';
import {usePersistentNotificationProps} from '@hooks/persistent_notification_props';
import {navigateToScreen} from '@screens/navigation';
import CallbackStore from '@store/callback_store';
import {useCurrentScreen} from '@store/navigation_store';
import {persistentNotificationsConfirmation} from '@utils/post';
import {changeOpacity, makeStyleSheetFromTheme} from '@utils/theme';

import PostInput from '../post_input';
import QuickActions from '../quick_actions';
import SendAction from '../send_button';
import Typing from '../typing';
import Uploads from '../uploads';

import Header from './header';

import type {AvailableScreens} from '@typings/screens/navigation';

export type Props = {
    testID?: string;
    channelId: string;
    channelType?: ChannelType;
    channelName?: string;
    rootId?: string;
    currentUserId: string;
    canShowPostPriority?: boolean;
    location?: AvailableScreens;

    // Post Props
    postPriority: PostPriority;
    postBoRConfig?: PostBoRConfig;
    updatePostPriority: (postPriority: PostPriority) => void;
    updatePostBoRStatus: (config: PostBoRConfig) => void;
    persistentNotificationInterval: number;
    persistentNotificationMaxRecipients: number;

    // Cursor Position Handler
    updateCursorPosition: React.Dispatch<React.SetStateAction<number>>;
    cursorPosition: number;

    // Send Handler
    sendMessage: (schedulingInfo?: SchedulingInfo) => Promise<void | {data?: boolean; error?: unknown}>;
    canSend: boolean;
    maxMessageLength: number;

    // Draft Handler
    files: FileInfo[];
    value: string;
    uploadFileError: React.ReactNode;
    updateValue: React.Dispatch<React.SetStateAction<string>>;
    addFiles: (files: FileInfo[]) => void;
    updatePostInputTop: (top: number) => void;
    setIsFocused: (isFocused: boolean) => void;
    scheduledPostsEnabled: boolean;
}

const SAFE_AREA_VIEW_EDGES: Edge[] = ['left', 'right'];
const canUseGlass = isLiquidGlassAvailable();
const GLASS_RADIUS = 26;
const GLASS_ANIMATION_MS = 250;
const AnimatedGlassView = Animated.createAnimatedComponent(GlassView);
const fadeIn = FadeIn.duration(GLASS_ANIMATION_MS);

// The composer is laid out from its top but sits at the bottom of the screen,
// in a container that takes its height: it grows and shrinks from its bottom
// edge, so it starts as far from its new place as its height changes
const glassTransition: LayoutAnimationFunction = (values) => {
    'worklet';
    const config = {duration: GLASS_ANIMATION_MS};
    return {
        initialValues: {
            originY: values.targetOriginY + (values.targetHeight - values.currentHeight),
            height: values.currentHeight,
        },
        animations: {
            originY: withTiming(values.targetOriginY, config),
            height: withTiming(values.targetHeight, config),
        },
    };
};

const getStyleSheet = makeStyleSheetFromTheme((theme) => {
    return {
        actionsContainer: {
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: Platform.select({
                ios: 1,
                android: 2,
            }),
        },
        inputContainer: {
            flex: 1,
            flexDirection: 'column',
        },
        inputContentContainer: {
            alignItems: 'stretch',
            paddingTop: Platform.select({
                ios: 7,
                android: 0,
            }),
        },
        inputWrapper: {
            alignItems: 'flex-end',
            flexDirection: 'row',
            justifyContent: 'center',
            paddingBottom: 2,
            backgroundColor: theme.centerChannelBg,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: changeOpacity(theme.centerChannelColor, 0.20),
            borderTopLeftRadius: 12,
            borderTopRightRadius: 12,
        },
        glassWrapper: {
            paddingBottom: 10,
            paddingHorizontal: 8,
        },
        glassActionsContainer: {
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
        },
        glassCard: {
            alignItems: 'flex-end',
            borderRadius: GLASS_RADIUS,
            flexDirection: 'row',
            justifyContent: 'center',
            overflow: 'hidden',
        },

        // The round buttons are 6 from every edge, concentric with the corners
        glassContentContainer: {
            alignItems: 'stretch',
            paddingBottom: 4,
            paddingHorizontal: 6,
            paddingTop: 6,
        },
        collapsedRow: {
            alignItems: 'center',
            flexDirection: 'row',
            paddingBottom: 2,
        },
        collapsedInput: {
            flex: 1,
        },
        postPriorityLabel: {
            marginLeft: 12,
            marginTop: Platform.select({
                ios: 3,
                android: 10,
            }),
        },
    };
});

function DraftInput({
    testID,
    channelId,
    channelType,
    channelName,
    currentUserId,
    canShowPostPriority,
    files,
    maxMessageLength,
    rootId = '',
    value,
    uploadFileError,
    sendMessage,
    canSend,
    updateValue,
    addFiles,
    updateCursorPosition,
    cursorPosition,
    updatePostInputTop,
    postPriority,
    updatePostPriority,
    updatePostBoRStatus,
    persistentNotificationInterval,
    persistentNotificationMaxRecipients,
    setIsFocused,
    scheduledPostsEnabled,
    postBoRConfig,
    location,
}: Props) {
    const intl = useIntl();
    const serverUrl = useServerUrl();
    const theme = useTheme();
    const isTablet = useIsTablet();
    const currentScreen = useCurrentScreen();
    const [layoutHeight, setLayoutHeight] = React.useState(0);
    const {bottom} = useSafeAreaInsets();
    const {inputRef, stateContext, blurAndDismissKeyboard, showInputAccessoryView} = useKeyboardState();

    // As a sheet of glass the composer is a single line until it is used
    const [hasFocus, setHasFocus] = useState(false);
    const handleFocusChange = useCallback((isFocused: boolean) => {
        setHasFocus(isFocused);
        setIsFocused(isFocused);
    }, [setIsFocused]);
    const reducedMotion = useReducedMotion();
    const isCollapsed = canUseGlass && !hasFocus && !showInputAccessoryView && value.length === 0 && files.length === 0;

    const focus = useCallback(() => {
        inputRef.current?.focus();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const edges = useMemo<Edge[]>(() => {
        if (isTablet && currentScreen === Screens.CHANNEL_LIST) {
            return ['left', 'right'];
        }

        return SAFE_AREA_VIEW_EDGES;
    }, [isTablet, currentScreen]);

    const handleLayout = useCallback((e: LayoutChangeEvent) => {
        const {height} = e.nativeEvent.layout;
        setLayoutHeight(height);

        // Android tracks the input top from the keyboard animation instead, see below.
        if (Platform.OS === 'ios') {
            updatePostInputTop(height + bottom);
        }
    }, [bottom, updatePostInputTop]);

    // Render
    const postInputTestID = `${testID}.post.input`;
    const quickActionsTestID = `${testID}.quick_actions`;
    const sendActionTestID = `${testID}.send_action`;
    const style = getStyleSheet(theme);

    const {persistentNotificationsEnabled, noMentionsError, mentionsList} = usePersistentNotificationProps({
        value,
        channelType,
        postPriority,
    });

    const handleSendMessage = useCallback(async (schedulingInfoParam?: SchedulingInfo) => {
        const schedulingInfo = (schedulingInfoParam && 'scheduled_at' in schedulingInfoParam) ? schedulingInfoParam : undefined;

        if (persistentNotificationsEnabled) {
            const sendMessageWithScheduledPost = () => sendMessage(schedulingInfo);
            await persistentNotificationsConfirmation(serverUrl, value, mentionsList, intl, sendMessageWithScheduledPost, persistentNotificationMaxRecipients, persistentNotificationInterval, currentUserId, channelName, channelType);
            return Promise.resolve();
        }
        return sendMessage(schedulingInfo);
    }, [persistentNotificationsEnabled, serverUrl, value, mentionsList, intl, sendMessage, persistentNotificationMaxRecipients, persistentNotificationInterval, currentUserId, channelName, channelType]);

    const handleShowScheduledPostOptions = useCallback(async () => {
        if (!scheduledPostsEnabled) {
            return;
        }

        await blurAndDismissKeyboard();
        CallbackStore.setCallback<((schedulingInfo: SchedulingInfo) => Promise<void | {data?: boolean; error?: unknown}>)>(handleSendMessage);
        navigateToScreen(Screens.SCHEDULED_POST_OPTIONS, {hasFiles: files.length > 0});
    }, [blurAndDismissKeyboard, files.length, handleSendMessage, scheduledPostsEnabled]);

    const sendActionDisabled = !canSend || noMentionsError;
    useAnimatedReaction(
        () => stateContext.postInputTranslateY.value,
        (translateY) => {
            if (Platform.OS === 'android') {
                scheduleOnRN(updatePostInputTop, layoutHeight + translateY + (2 * bottom));
            }
        },
        [layoutHeight, updatePostInputTop, bottom, stateContext.postInputTranslateY],
    );

    const input = (
        <ScrollView
            style={style.inputContainer}
            contentContainerStyle={canUseGlass ? style.glassContentContainer : style.inputContentContainer}
            keyboardShouldPersistTaps={'always'}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            pinchGestureEnabled={false}
            overScrollMode={'never'}
            disableScrollViewPanResponder={true}
        >
            <Header
                noMentionsError={noMentionsError}
                postPriority={postPriority}
                postBoRConfig={postBoRConfig}
            />
            <View style={isCollapsed && style.collapsedRow}>
                <View style={isCollapsed && style.collapsedInput}>
                    <PostInput
                        testID={postInputTestID}
                        channelId={channelId}
                        maxMessageLength={maxMessageLength}
                        rootId={rootId}
                        cursorPosition={cursorPosition}
                        updateCursorPosition={updateCursorPosition}
                        updateValue={updateValue}
                        value={value}
                        addFiles={addFiles}
                        sendMessage={handleSendMessage}
                        setIsFocused={handleFocusChange}
                    />
                </View>
                {isCollapsed &&
                    <SendAction
                        testID={sendActionTestID}
                        disabled={sendActionDisabled}
                        sendMessage={handleSendMessage}
                        showScheduledPostOptions={handleShowScheduledPostOptions}
                        scheduledPostEnabled={scheduledPostsEnabled}
                    />
                }
            </View>
            <Uploads
                currentUserId={currentUserId}
                files={files}
                uploadFileError={uploadFileError}
                channelId={channelId}
                rootId={rootId}
            />
            {!isCollapsed &&
                <Animated.View
                    entering={canUseGlass && !reducedMotion ? fadeIn : undefined}
                    style={canUseGlass ? style.glassActionsContainer : style.actionsContainer}
                >
                    <QuickActions
                        testID={quickActionsTestID}
                        channelId={channelId}
                        fileCount={files.length}
                        addFiles={addFiles}
                        updateValue={updateValue}
                        value={value}
                        postPriority={postPriority}
                        updatePostPriority={updatePostPriority}
                        canShowPostPriority={canShowPostPriority}
                        postBoRConfig={postBoRConfig}
                        updatePostBoRStatus={updatePostBoRStatus}
                        focus={focus}
                        location={location}
                    />
                    <SendAction
                        testID={sendActionTestID}
                        disabled={sendActionDisabled}
                        sendMessage={handleSendMessage}
                        showScheduledPostOptions={handleShowScheduledPostOptions}
                        scheduledPostEnabled={scheduledPostsEnabled}
                    />
                </Animated.View>
            }
        </ScrollView>
    );

    return (
        <>
            <RewritingIndicator/>
            <Typing
                channelId={channelId}
                rootId={rootId}
            />
            <SafeAreaView
                edges={edges}
                onLayout={handleLayout}
                style={canUseGlass ? style.glassWrapper : style.inputWrapper}
                testID={testID}
            >
                {canUseGlass ? (
                    <AnimatedGlassView
                        isInteractive={true}
                        layout={reducedMotion ? undefined : glassTransition}
                        style={style.glassCard}
                    >
                        {input}
                    </AnimatedGlassView>
                ) : input}
            </SafeAreaView>
        </>
    );
}

export default DraftInput;
