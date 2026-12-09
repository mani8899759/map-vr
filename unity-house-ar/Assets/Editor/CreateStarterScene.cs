#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEditor.Build;
using UnityEditor.Android;
using UnityEditor.XR.ARSubsystems;
using UnityEngine.XR.ARSubsystems;

[InitializeOnLoad]
static class CreateStarterScene
{
    const string ScenePath = "Assets/Scenes/HouseAR.unity";
    static CreateStarterScene()
    {
        EditorApplication.delayCall += EnsureScene;
    }
    public static void CreateNow()
    {
        EnsureScene();
    }
    static void EnsureScene()
    {
        if (EditorApplication.isCompiling)
        {
            EditorApplication.delayCall += EnsureScene;
            return;
        }
        if (EditorApplication.isPlaying) return;
        ConfigurePlayerSettings();
        EnsureRuntimeMaterial();
        EnsureEntranceImageLibrary();
        if (AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath) != null) return;
        System.IO.Directory.CreateDirectory("Assets/Scenes");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var bootstrap = new GameObject("House AR App");
        bootstrap.AddComponent<HouseARBootstrap>();
        EditorSceneManager.SaveScene(scene, ScenePath);
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
        AssetDatabase.Refresh();
    }

    static void ConfigurePlayerSettings()
    {
        PlayerSettings.companyName = "MAPAR";
        PlayerSettings.productName = "MAPAR House Walkthrough";
        PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Android, "com.mapar.housear");
        PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.iOS, "com.mapar.housear");
        PlayerSettings.iOS.cameraUsageDescription = "Camera access scans the ground and places the planned home in augmented reality.";
        // The current Vulkan graphics API requires API 29 in ARCore's build validation.
        PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel29;
    }

    static void EnsureRuntimeMaterial()
    {
        const string folder = "Assets/Resources";
        const string path = folder + "/HouseStandard.mat";
        System.IO.Directory.CreateDirectory(folder);
        if (AssetDatabase.LoadAssetAtPath<Material>(path) != null) return;
        var shader = Shader.Find("Standard");
        if (shader == null)
        {
            Debug.LogError("Unity's Standard shader is missing; runtime house materials cannot be created.");
            return;
        }
        AssetDatabase.CreateAsset(new Material(shader), path);
        AssetDatabase.SaveAssets();
    }

    static void EnsureEntranceImageLibrary()
    {
        const string imagePath = "Assets/Art/MAPAR-Entrance-Marker.png";
        const string libraryPath = "Assets/Resources/HouseEntranceImageLibrary.asset";
        var texture = AssetDatabase.LoadAssetAtPath<Texture2D>(imagePath);
        if (texture == null)
        {
            Debug.LogWarning($"Entrance marker image not found at {imagePath}; QR alignment will be unavailable until the marker is imported.");
            return;
        }

        var importer = AssetImporter.GetAtPath(imagePath) as TextureImporter;
        if (importer != null && (!importer.isReadable || importer.textureCompression != TextureImporterCompression.Uncompressed || importer.maxTextureSize < 1024))
        {
            importer.isReadable = true;
            importer.textureCompression = TextureImporterCompression.Uncompressed;
            importer.maxTextureSize = 1024;
            importer.SaveAndReimport();
            texture = AssetDatabase.LoadAssetAtPath<Texture2D>(imagePath);
        }

        var library = AssetDatabase.LoadAssetAtPath<XRReferenceImageLibrary>(libraryPath);
        if (library == null)
        {
            System.IO.Directory.CreateDirectory("Assets/Resources");
            library = ScriptableObject.CreateInstance<XRReferenceImageLibrary>();
            AssetDatabase.CreateAsset(library, libraryPath);
            library.Add();
            library.SetName(0, "MAPAR Entrance Marker");
            library.SetTexture(0, texture, true);
            library.SetSpecifySize(0, true);
            library.SetSize(0, new Vector2(0.25f, 0.30f));
            EditorUtility.SetDirty(library);
            AssetDatabase.SaveAssets();
        }
    }
}
#endif
