# MAPAR · Unity house walkthrough

This is the native Unity prototype for the revised ground-floor plan. It lives beside the existing web app in the `map-vr` repository. Unity 6.3 LTS (6000.3.30f1) is the project Editor version.

## Open it

1. Let Unity Hub and Visual Studio finish installing.
2. In Unity Hub choose **Projects → Add → Add project from disk** and select this `unity-house-ar` folder.
3. Open the project and allow Unity Package Manager to download the AR Foundation, ARCore and ARKit packages. The first import may take a few minutes.
4. Open **Edit → Project Settings → XR Plug-in Management**. Install XR Plug-in Management if Unity offers it. Under **Android**, enable **ARCore**; under **iOS**, enable **ARKit**. The project has both platform packages, but each provider must be enabled for its player target.
5. Open `Assets/Scenes/HouseAR.unity` after Unity finishes importing. The starter scene is generated automatically by the editor script if it is not present yet. Press **Play** to inspect the generated model flow; an AR camera and plane scan require a supported device and an enabled AR provider.

## Try it on an Android phone/tablet

Connect an ARCore-supported device with USB debugging enabled. In **File → Build Profiles**, select Android, switch to Android if prompted, set the package identifier under **Player Settings → Identification**, then build and install. Grant camera permission when the app asks. On site, scan the ground slowly and tap the main entrance spot, or use the marker below for automatic alignment.

## Automatic entrance alignment marker

Print `Assets/Art/MAPAR-Entrance-Marker.png` at **25 cm wide × 30 cm high** (100% / actual size). Place it flat on the ground at the planned main doorway with the arrow pointing into the house. Open the app and point the camera at the marker; ARCore or ARKit image tracking aligns the model to it. This is a project-specific image target: an unrelated QR code will not align the model. If the marker is unavailable, the app keeps the scan-and-tap placement method.

## Try it on iPhone/iPad

Select iOS in Build Profiles and build an Xcode project. Completing/signing the iOS app requires Xcode on macOS (a Mac or a compatible cloud build service); Windows can prepare the Unity project but cannot run Xcode or install an iOS build directly.

## Current prototype scope

- AR Foundation plane scanning and tap-to-place placement, plus optional tracked entrance-marker alignment.
- Procedural 3D shell, room partitions, cut-out courtyard, key furniture, stair, bathroom and utility elements from the revised plan.
- Room name changes as the user walks between mapped areas; the ceiling toggle provides a cutaway view.
- Plan source image is in `Assets/Art/revised-ground.jpg`.

This is an approximate visualization made from a 2D drawing. The visible room geometry and furniture are a starter model, not construction documentation or a survey-accurate BIM model. The plan's north/east marker indicates orientation; the first prototype aligns the user-facing direction at placement, and does not use geospatial coordinates. Verify dimensions and all architectural details with the designer before construction.
