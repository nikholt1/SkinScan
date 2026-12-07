import { Alert } from 'react-native';
import * as Location from 'expo-location';
import { auth, db, storage } from '../firebase.js';

import {
    collection,
    onSnapshot,
    addDoc,
    serverTimestamp,
    updateDoc
} from 'firebase/firestore';

import {
    ref,
    getDownloadURL,
    uploadBytes
} from 'firebase/storage';




export async function uploadImage(uri, verdict, name, journal, timestamp) {
    try {
        const user = auth.currentUser;

        if (!user) {
            throw new Error('No authenticated user');
        }

        console.log('Starting image upload...');

        // Get location
        const permission = await Location.requestForegroundPermissionsAsync();

        if (permission.status !== 'granted') {
            throw new Error('Location permission denied');
        }

        const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced
        });

        // Create Firestore document
        const docRef = await addDoc(collection(db, 'moles'), {
            Date: timestamp,
            ImageURL: null,
            journal,
            latitude: String(position.coords.latitude),
            longitude: String(position.coords.longitude),
            name,
            reportedBy: user.displayName || user.email || user.uid,
            verdict: Number(verdict),
            userId: user.uid,
            createdAt: serverTimestamp()
        });

        console.log('Firestore document created:', docRef.id);

        // Convert local image URI into Blob
        const response = await fetch(uri);
        const blob = await response.blob();

        console.log('Image converted to Blob:', blob.size);

        // Upload to Firebase Storage
        const imageRef = ref(storage, `moles/${docRef.id}.jpg`);

        await uploadBytes(imageRef, blob, {
            contentType: 'image/jpeg'
        });

        console.log('Image uploaded to Firebase Storage');

        // Get download URL
        const downloadURL = await getDownloadURL(imageRef);

        // Update Firestore document
        await updateDoc(docRef, {
            ImageURL: downloadURL
        });

        console.log('Firestore updated with image URL');

        return docRef.id;

    } catch (error) {
        console.error('Upload failed:', error);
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
                        imageURL: imageURL,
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



const API_URL = 'http://172.20.10.2:5000/cnn/return';

export async function scanImage(uri) {
    if (!uri) {
        throw new Error('No image URI provided');
    }

    // Read local image
    const imageResponse = await fetch(uri);

    if (!imageResponse.ok) {
        throw new Error('Could not read selected image');
    }

    const blob = await imageResponse.blob();

    // Send image to Flask
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'image/jpeg',
        },
        body: blob,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `HTTP error: ${response.status}`);
    }

    const result = await response.json();

    if (
        typeof result.prediction !== 'number' ||
        typeof result.gradcam !== 'string'
    ) {
        throw new Error('Unexpected response from server');
    }

    return result;
}


// Delete image from Firebase Storage / Firestore
export async function deleteImage(imageId) {

}

