import React, { useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, Alert, TextInput, ScrollView } from 'react-native';import * as ImagePicker from 'expo-image-picker';
import { ChevronRight, History, HeartPulse } from 'lucide-react-native';
import { scanImage, uploadImage } from '../processHandlers/imageHandler.js';

export default function ScanScreen() {
    const [image, setImage] = useState(null);
    const [verdict, setVerdict] = useState('');
    const [scanSuccess, setScanSuccess] = useState(false);
    const [hasAttemptedScan, setHasAttemptedScan] = useState(false);
    const [patientName, setPatientName] = useState('');
    const [journal, setJournal] = useState('');
    const [gradcamImage, setGradcamImage] = useState(null);


    async function takePicture() {
        const permission = await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
            Alert.alert('Permission required', 'Camera permission is needed to take a picture.');
            return;
        }

        const res = await ImagePicker.launchCameraAsync();

        if (res.canceled) return;

        setImage(res.assets[0].uri);
        setVerdict('');
        setScanSuccess(false);
        setHasAttemptedScan(false);
    }

    async function chooseImage() {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: false,
                quality: 1,
                exif: false
            });

            if (!result.canceled) {
                const asset = result.assets[0];

                console.log('Selected image:', {
                    uri: asset.uri,
                });

                setImage(asset.uri);
                setVerdict('');
                setScanSuccess(false);
                setHasAttemptedScan(false);
            }
        } catch (error) {
            console.error('Image picker error:', error);
            Alert.alert('Error', error.message);
        }
    }

    async function sendImageToScan(uri) {
        if (!uri) {
            Alert.alert('Error', 'No image selected');
            return;
        }

        setScanSuccess(false);
        setVerdict('');
        setHasAttemptedScan(true);

        try {
            const res = await scanImage(uri);

            setVerdict(res.prediction);
            setGradcamImage(res.gradcam);

            setScanSuccess(true);
        } catch (error) {
            setScanSuccess(false);
            Alert.alert('Scan failed', error.message);
        }
    }

    async function saveScan() {
        try {
            await uploadImage(
                image,
                verdict,
                patientName,
                journal,
                new Date().toLocaleString()
            );

            Alert.alert('Success', 'Scan saved successfully');

        } catch (error) {
            console.error('Save scan error:', error);

            Alert.alert(
                'Upload failed',
                error.message || 'Could not save scan'
            );
        }
    }

    return (
        <View style={styles.screen}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={true}
            >
                {image && (
                    <Image
                        source={{ uri: image }}
                        style={styles.image}
                    />
                )}

                {gradcamImage && (
                    <Image
                        source={{
                            uri: `data:image/png;base64,${gradcamImage}`
                        }}
                        style={styles.image}
                    />
                )}

                <View style={styles.inputContainer}>
                    <View style={styles.imageChoisesContainer}>
                        <Pressable onPress={takePicture} style={styles.imageChoiseBtn}>
                            <Text style={styles.buttonText}>Take Picture</Text>
                        </Pressable>

                        <Pressable onPress={chooseImage} style={styles.imageChoiseBtn}>
                            <Text style={styles.buttonText}>Choose Image</Text>
                        </Pressable>
                    </View>

                    <TextInput
                        style={styles.inputPatient}
                        placeholder="Patient Name"
                        value={patientName}
                        onChangeText={setPatientName}
                    />

                    <View style={styles.timeContainer}>
                        <History size={24} color="#1769AA" />
                        <Text style={styles.inputJournal}>
                            {new Date().toLocaleString()}
                        </Text>
                    </View>

                    <TextInput
                        style={styles.inputJournal}
                        placeholder="Journal..."
                        value={journal}
                        onChangeText={setJournal}
                    />

                    <View style={styles.verdictContainer}>
                        <HeartPulse size={35} color="#dc4545" />

                        <Text>Scan result: {verdict}</Text>

                        <Text>
                            Percentage verdict:
                            <Text style={styles.percentageVerdict}>
                                {' '}{(Number(verdict) * 100).toFixed(0)}%
                            </Text>
                        </Text>
                    </View>
                </View>
            </ScrollView>

            <View style={styles.actionButtons}>
                {scanSuccess ? (
                    <>
                        <Pressable
                            style={styles.sendImage}
                            onPress={saveScan}
                        >
                            <Text style={styles.sendImageText}>Save</Text>
                        </Pressable>

                        <Pressable
                            style={[styles.sendImage, styles.resendButton]}
                            onPress={() => sendImageToScan(image)}
                        >
                            <Text style={styles.sendImageText}>Resend</Text>
                        </Pressable>
                    </>
                ) : (
                    <Pressable
                        style={styles.sendImage}
                        onPress={() => sendImageToScan(image)}
                    >
                        <ChevronRight size={24} color="#ffffff" />

                        <Text style={styles.sendImageText}>
                            {hasAttemptedScan ? 'Try again' : 'Send image to scan'}
                        </Text>
                    </Pressable>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    scrollView: {
        flex: 1,
    },

    scrollContent: {
        paddingBottom: 20,
    },

    image: {
        padding: 5,
        width: '100%',
        height: 300,
        borderRadius: 14,
    },
    imageChoisesContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 10,
        padding: 10,
    },

    imageChoiseBtn: {
        flex: 1,
        backgroundColor: '#1769AA',
        padding: 20,
        borderRadius: 12,
        alignItems: 'center',
    },

    buttonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },

    timeContainer: {
        paddingLeft: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1,
    },

    inputContainer: {
        padding: 10,
        gap: 10,
    },

    inputPatient: {
        padding: 10,
        width: '100%',
        fontSize: 30,
    },

    inputJournal: {
        padding: 10,
        width: '100%',
    },

    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,

        paddingHorizontal: 15,
        paddingTop: 12,
        paddingBottom: 20,

        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#E5E5E5',
    },

    sendImage: {
        backgroundColor: '#1769AA',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',

        padding: 20,
        borderRadius: 12,
        gap: 12,
    },

    resendButton: {
        backgroundColor: '#555555',
    },

    verdictContainer: {
        padding: 10,
        gap: 5,
    },

    percentageVerdict: {
        fontSize: 23,
        fontWeight: 'bold',
    },

    sendImageText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
});