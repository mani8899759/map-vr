#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEditor.Build;
using UnityEditor.Android;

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
        if (EditorApplication.isCompiling || EditorApplication.isPlaying) return;
        ConfigurePlayerSettings();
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
}
#endif
