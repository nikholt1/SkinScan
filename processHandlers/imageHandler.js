import { Alert } from 'react-native';
import * as Location from 'expo-location';
import { auth, db, storage } from '../firebase.js';

import {
    collection,
    onSnapshot,
    addDoc,
    serverTimestamp
} from 'firebase/firestore';

import {
    ref,
    getDownloadURL
} from 'firebase/storage';

import { File } from 'expo-file-system';

export async function uploadImage(uri, verdict, name, journal, timestamp) {
    try {
        const user = auth.currentUser;

        if (!user) {
            throw new Error('No authenticated user');
        }

        const permission = await Location.requestForegroundPermissionsAsync();

        if (permission.status !== 'granted') {
            throw new Error('Location permission denied');
        }

        const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced
        });

        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        const docRef = await addDoc(collection(db, 'moles'), {
            Date: timestamp,
            ImageURL: 'placeholder.jpg',
            journal: journal,
            latitude: String(latitude),
            longitude: String(longitude),
            name: name,
            reportedBy: user.displayName || user.email || user.uid,
            verdict: Number(verdict),
            userId: user.uid,
            createdAt: serverTimestamp()
        });

        Alert.alert('Success', 'Scan uploaded successfully');

        return docRef.id;

    } catch (error) {
        console.error('Upload failed:', error);
        Alert.alert('Upload failed', error.message);
        throw error;
    }
}



export function getImages(setImages) {
    const imageCollection = collection(db, "moles");

    const unsubscribe = onSnapshot(
        imageCollection,
        async (snapshot) => {
            console.log("Documents found:", snapshot.size);

            const loadedImages = await Promise.all(
                snapshot.docs.map(async (document) => {
                    const data = document.data();

                    let imageURL = null;

                    try {
                        const imageRef = ref(
                            storage,
                            `moles/${document.id}.jpg`
                        );

                        imageURL = await getDownloadURL(imageRef);
                    } catch (error) {
                        console.error(
                            `Failed to load image for ${document.id}:`,
                            error
                        );
                    }

                    return {
                        id: document.id,
                        timeStamp: data.Date || '',
                        imageURL: data.ImageURL || null,
                        name: data.name || 'Unknown patient',
                        journal: data.journal || '',
                        verdict: Number(data.verdict),
                        reportedBy: data.reportedBy || 'Unknown'
                    };
                })
            );

            console.log("Loaded images:", loadedImages);
            setImages(loadedImages);
        },
        (error) => {
            console.error("Error in Firestore:", error);
        }
    );

    return unsubscribe;
}





const API_URL = 'http://172.0.10.2:5000/cnn/return';

export async function scanImage(uri) {
    if (!uri) {
        throw new Error('No image URI provided');
    }

    // Create a File from the local image URI
    const file = new File(uri);

    console.log('Image size:', file.size);
    console.log('Image type:', file.type);

    // Send the actual file as the HTTP request body
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'image/jpeg',
        },
        body: file,
    });

    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    const verdict = await response.json();

    if (typeof verdict !== 'number') {
        throw new Error('Expected a number from server');
    }

    return verdict;
}



// Delete image from Firebase Storage / Firestore
export async function deleteImage(imageId) {

}

