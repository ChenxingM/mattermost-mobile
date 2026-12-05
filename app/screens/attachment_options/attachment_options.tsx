// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import TurboLogger from '@mattermost/react-native-turbo-log';
import RNUtils from '@mattermost/rnutils';
import {File} from 'expo-file-system';
import React, {useMemo, useRef} from 'react';
import {useIntl} from 'react-intl';
import {Alert, View} from 'react-native';
import {type CameraOptions} from 'react-native-image-picker';

import FormattedText from '@components/formatted_text';
import SlideUpPanelItem from '@components/slide_up_panel_item';
import {useTheme} from '@context/theme';
import {dismissBottomSheet} from '@screens/navigation';
import {fileMaxWarning, pathWithPrefix, uploadDisabledWarning} from '@utils/file';
import PickerUtil from '@utils/file/file_picker';
import {generateId} from '@utils/general';
import {logError} from '@utils/log';
import {makeStyleSheetFromTheme} from '@utils/theme';
import {typography} from '@utils/typography';

import type {CompassIconName} from '@components/compass_icon';

const getStyleSheet = makeStyleSheetFromTheme((theme: Theme) => ({
    title: {
        color: theme.centerChannelColor,
        ...typography('Heading', 600, 'SemiBold'),
        marginBottom: 8,
    },
}));

type AttachmentAction = {
    icon: CompassIconName;
    onPress: () => void;

    // The icon of the action in a menu of the system
    sfSymbol: string;
    testID: string;
    text: string;
};

type Props = {
    onUploadFiles: (files: ExtractedFileInfo[]) => void;
    maxFileCount?: number;
    fileCount?: number;
    maxFilesReached?: boolean;
    canUploadFiles?: boolean;
    showAttachLogs?: boolean;
    testID?: string;
}

// The ways to attach something to a post, for the panel below and for the
// places that offer them in a menu of the system
export const useAttachmentActions = ({
    onUploadFiles,
    maxFileCount,
    fileCount = 0,
    maxFilesReached = false,
    canUploadFiles = true,
    showAttachLogs = false,
}: Omit<Props, 'testID'>): AttachmentAction[] => {
    const intl = useIntl();
    const attachingLogsRef = useRef(false);

    const picker = useMemo(() => new PickerUtil(intl, onUploadFiles), [intl, onUploadFiles]);

    const checkCanUpload = () => {
        if (!canUploadFiles) {
            Alert.alert(
                intl.formatMessage({
                    id: 'mobile.link.error.title',
                    defaultMessage: 'Error',
                }),
                uploadDisabledWarning(intl),
            );
            return false;
        }
        return true;
    };

    const checkMaxFiles = () => {
        if (maxFilesReached && maxFileCount) {
            Alert.alert(
                intl.formatMessage({
                    id: 'mobile.link.error.title',
                    defaultMessage: 'Error',
                }),
                fileMaxWarning(intl, maxFileCount),
            );
            return true;
        }
        return false;
    };

    const onChooseFromPhotoLibrary = async () => {
        await dismissBottomSheet();
        if (!checkCanUpload() || checkMaxFiles()) {
            return;
        }
        const selectionLimit = maxFileCount ? maxFileCount - fileCount : undefined;
        picker.attachFileFromPhotoGallery(selectionLimit);
    };

    const onTakePhoto = async () => {
        await dismissBottomSheet();
        if (!checkCanUpload() || checkMaxFiles()) {
            return;
        }
        const options: CameraOptions = {
            quality: 0.8,
            mediaType: 'photo',
            saveToPhotos: true,
        };
        picker.attachFileFromCamera(options);
    };

    const onTakeVideo = async () => {
        await dismissBottomSheet();
        if (!checkCanUpload() || checkMaxFiles()) {
            return;
        }
        const options: CameraOptions = {
            quality: 0.8,
            videoQuality: 'high',
            mediaType: 'video',
            saveToPhotos: true,
        };
        picker.attachFileFromCamera(options);
    };

    const onAttachFile = async () => {
        await dismissBottomSheet();
        if (!checkCanUpload() || checkMaxFiles()) {
            return;
        }
        picker.attachFileFromFiles(undefined, true);
    };

    const onAttachLogs = async () => {
        if (attachingLogsRef.current) {
            return;
        }
        attachingLogsRef.current = true;
        try {
            await dismissBottomSheet();
            if (!checkCanUpload() || checkMaxFiles()) {
                return;
            }
            const logPaths = await TurboLogger.getLogPaths();
            if (!logPaths.length) {
                Alert.alert(
                    intl.formatMessage({id: 'mobile.link.error.title', defaultMessage: 'Error'}),
                    intl.formatMessage({id: 'screen.report_problem.logs.no_logs', defaultMessage: 'No log files available'}),
                );
                return;
            }

            const zipFilePath = await RNUtils.createZipFile(logPaths);
            if (!zipFilePath) {
                throw new Error('createZipFile returned empty path');
            }
            const zipUri = pathWithPrefix('file://', zipFilePath);
            const zipFile = new File(zipUri);
            if (!zipFile.exists) {
                throw new Error('Zip file does not exist after creation');
            }
            const fileInfo: ExtractedFileInfo = {
                clientId: generateId(),
                name: `app-logs-${Date.now()}.zip`,
                mime_type: 'application/zip',
                extension: 'zip',
                size: zipFile.size,
                localPath: zipUri,
            };
            onUploadFiles([fileInfo]);
        } catch (error) {
            logError('[AttachmentOptions.onAttachLogs]', error);
            Alert.alert(
                intl.formatMessage({id: 'mobile.link.error.title', defaultMessage: 'Error'}),
                intl.formatMessage({id: 'mobile.file_upload.attach_logs_failed', defaultMessage: 'Failed to attach app logs'}),
            );
        } finally {
            attachingLogsRef.current = false;
        }
    };

    const actions: AttachmentAction[] = [
        {
            icon: 'image-outline',
            onPress: onChooseFromPhotoLibrary,
            sfSymbol: 'photo.on.rectangle',
            testID: 'file_attachment.photo_library',
            text: intl.formatMessage({id: 'mobile.file_upload.library', defaultMessage: 'Choose from photo library'}),
        },
        {
            icon: 'camera-outline',
            onPress: onTakePhoto,
            sfSymbol: 'camera',
            testID: 'file_attachment.take_photo',
            text: intl.formatMessage({id: 'mobile.file_upload.camera_photo', defaultMessage: 'Take a photo'}),
        },
        {
            icon: 'video-outline',
            onPress: onTakeVideo,
            sfSymbol: 'video',
            testID: 'file_attachment.take_video',
            text: intl.formatMessage({id: 'mobile.file_upload.camera_video', defaultMessage: 'Take a video'}),
        },
        {
            icon: 'paperclip',
            onPress: onAttachFile,
            sfSymbol: 'paperclip',
            testID: 'file_attachment.attach_file',
            text: intl.formatMessage({id: 'mobile.file_upload.browse', defaultMessage: 'Attach a file'}),
        },
    ];
    if (showAttachLogs) {
        actions.push({
            icon: 'file-text-outline',
            onPress: onAttachLogs,
            sfSymbol: 'doc.text',
            testID: 'file_attachment.attach_logs',
            text: intl.formatMessage({id: 'mobile.file_upload.attach_logs', defaultMessage: 'Attach app logs'}),
        });
    }

    return actions;
};

const AttachmentOptions: React.FC<Props> = ({testID, ...props}) => {
    const theme = useTheme();
    const styles = getStyleSheet(theme);
    const actions = useAttachmentActions(props);

    return (
        <View testID={testID}>
            <FormattedText
                id='mobile.file_attachment.title'
                defaultMessage='Files and media'
                style={styles.title}
            />
            {actions.map((action) => (
                <SlideUpPanelItem
                    key={action.testID}
                    leftIcon={action.icon}
                    onPress={action.onPress}
                    testID={action.testID}
                    text={action.text}
                />
            ))}
        </View>
    );
};

export default AttachmentOptions;
