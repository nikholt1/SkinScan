# SkinScan

SkinScan is a Skin melanoma detection program made with React Native for crossplatform usage for Android and iOS. The Application utilizes a backend python server running a CNN model trained on 10.000 images of benign and malignant fotos of melanoma moles in a Training and Test set. 

## Why?
The project was made during my exam period at Copenhagen Academy of Professional Higher Education in React Native and Machine Learning.

This Repository Covers only the React Native application part of the full project, while the Machine Learning part can be found at this link:
https://github.com/nikholt1/MelanomaDetector 

## Tech Stack
The SkinScan React native application uses:

- React Native
- JSON
- Firebase
- Git
- Expo Go (For development)

All versions can be found in the package.json

## Architecture

### App.js
The App.js is the first file that gets loaded. In here we define our navigation stack which uses react-navigation/native to define the screens. 

The Screen at the top is the first component that gets rendered which is the Home screen pointing to the imported `HomeScreen` function in `HomeScreen.js`

### HomeScreen.js
The homescreen is the first scren that gets rendered, meaning once the application opens on a fresh start, this is the first page we encounter. 

In the HomeScreen exported function we first set the user state, using useState we want to use the `setUser` once the user has logged in.
if nobody is logged in, the user is null, and we show the `login` pressable to allow the user to move to the login page.

We use the useEffect to monitor the aithentication change, useEffect runs when the component is mounted, meaning when it gets called from the App.js in the navigation stack definition.

inside the useEffect we define the `onAuthStateChanged` which lets firebase listen for changes to the authentication state. 

Next we have the logOut function, which allows us to use the firebase `signOut` function call, which changes the userstate to null. 

In the homescreen we likewise return a view, which holds a title and description of the application. 
next we have a inline render of a view with the pressable, which runs on whether the user is true. When we are not logged in, the view shows the login pressable, if the user is logged in, and if the user is not logged in, the view shows the users email, and a pressable for log out.

Next we have the "Scan" button which onPress uses the native navigation to show the `ScanScreen.js`.

Thereafter we have two other pressables for `HistoryScreen` and `MapScreen`

### LoginScreen.js
Login screen is the screen that the navigation renders once the user pressed the `login`button in the home screen if the user is not authenticated.

inside the login screen we have three useStates for the User, Email and the password.

here we likewise have a useEffect for when the authentication state changes for the user through firebase.

We have defined a logIn function, which when called uses the firebase function to sign in with email and password. 

The email and password are the values defined in the view TextInput component.

As seen in the logIn functin, once the `signInWithEmailAndPassword` has successfully run, the navigation method call returns us to the home screen.

### ScanScreen.js
The scan screen is the core functionality of the application, this is where the React Native application communicates with the neural network supporting backend server to produce a verdict of the inputted image.

in ScanScreen we have 7 useStates.
image, verdict, scanSuccess, hasAttemptedScan, patientName, journal and gradcamImage.

Systematically we have functions for takePicture, which uses permission from the ImagePicker to get access to the camera, once we have taken an image, we use the useState for image to setImage to the uri of the image we just obtained from the camera.
we then set the verdict to nothign, scan success to false and attempted scan to false, for a fresh start of a scan each time we produce a new image.

We likewise have the chooseImage function, which utilizes the ImagePicker permission to gain access to the phones image library. once we have obtained a picked image, we likewise set the image to the uri of the chosen image, and refresh the verdict. 

We have the sendImageToScan function which takes the image uri of the obtained image, refreshes the scan results and sends the image to the backend server by calling the "scanImage" function which is imported by the imageHandler.js
Thereafter the function sets the verdict to the resolved prediction, and the gradCam image to the resolved image return from the server.

Then we have the saveScan function which uses the uploadImage function imported by the ImageHandler.js. 

here it sends the image, verdic , patientName, journal and the current date. 

Then we have the view which uses a scrollview, in here we have conditional rendering of the image and the gradCamImage. Then we have the input for the Patient name and the journal. 

lastly we have a conditional rendering of the scanning results. 

We then have a seperate view which conditionally renders the save and resend buttons which call the `saveScan` and `sendImageToScan` functions again, if the scan failed, or we want to try again if there was an error with the server. 

if the scan success as by default is false, we render the standart `send image to scan` button which initially gets rendered.

### ImageHandler.js
As mentioned in the previous section the ImageHandler.js has the upload image and the scanImage functions. 

The upload image function takes input parameters of the uri of the image, the verdict, name, journal and a timestamp

it then uses location to, by permission, get the users current location. 

once it has obtained the users current position, it makes a new document, by calling firebase addDoc method, and creates the new document with the image uri. once it successfully has saved the document, it makes a new image blob, with the imageRef set to the docRef name. 
use the downloadURL to set the docRefs imageURL to the uploaded image.

ScanImage, takes only the image uri in the input parameters

Then it gets the imageResponse of the local image, creates a blob of the image and sends it to the server backend on the api url.

the server responds with a prediction and a gradcam image url, where we return the result.

For the history screen we likewise have the getImages function

getImages function takes setImages in the input parameter. then i gets the collection of from the firebase db on "moles". 

it uses onSnapshot which is a firebase real time listener, which listens for changes, here unsubscribe stores the function that stops the listener. 

hereafter we retrieve the images and the docs 

### HistoryScreen.js
The history screen uses images useState to store the images, in a useEffect it gets the images from the imageHandler.js.

thereafter wwe have a expanded journal which is firstly set to null in a useState. 

Since its a list of images and their correspinding data, we place it all in a scrollview. 

inline we map the images, for each item, we render the image, and its corresponding data.

for each item, the journal expanded useState is always false at first, so we can inline check for the journal expansion. if the journal is expanded it will show the current items journal, while we on a onPress pressable can set the journal expanded on the items id. 

this allows it in the map for each item to check if the journal id fits the useState expanded journal, to show the item.journal.

then we conditionally render a message depending on the versdict. 
and if the verdict is over 0.5 we render a button that takes us to the map, using the native navigation navigate function and methd.

### MapScreen.js
Lastly we have the mapScreen, this is where we can see all the scans per the location of the user when they made the scan.

Likewise we can make new areas for the scans on the map.

in the MapScreen function we have useStates for location, Tracking the user, moles, areas, showNewArea, newAreaCoordinates, newAreaName and newAreaRadius.

firstly in a useEffect we get the registered moles by using the firebase getDocs to retrieve them from the db. 
then we can update the moleList with a snapshot of the docs and map for each doc, set the data for each mole.

then we get the areas the same way from firebase

then we can obtain out location by requesting foreground permissions, and get the current position in asyncronous mode. we then take the location functions watchPosition to get the current possition in an 2000 milisecond interval and a distance of 0.1.

when we pan drag the map, we want to set the track user to false. if the trackUserRef is true, the watchPosition will update the map to the users position on each update interval.

we set the initial region to copenhagen, where we start in copenhagen and after the first update interval the track user is still true before the drag, which will take us to the users position after 2 miliseconds. 

for the area we filter the moles by geographical distance, here it iterates through the moles. For every mole, it gets the areas latitude and longitude, retrieves the moles latitude and longitude, calculates the distance between them using getDistance checks whether the distance is smaller than or equal to the areas radius.
and returns the average of the moles verdicts for the specific area.

Then we have the handle long press, which sets a new areacoordinates to the coordinate of the event press, and clean the inputs.

Then we have teh savenewArea, which takes the input number and times it by 1000 to retrieve km. sets the name and radius of the new area, and then creates a new document through firebases addDoc.

lastly we have the view, where we conditionally render "showNewArea" which takes the area name, and radius in KM, and gives a "save" or "cancel" button. 

thereafter we have the mapview, which through a map of the moles show a marker for each mole, and a mpa of the areas and show a circle for each area. and makes a marker with the areas average verdict.


