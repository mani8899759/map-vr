#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.Reflection;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

/// <summary>Builds an editable Scene view copy from the same geometry used by the AR app.</summary>
public static class HouseARPreviewBuilder
{
    const string PreviewPath = "Assets/Scenes/HouseModelPreview.unity";
    const string MaterialFolder = "Assets/Generated/Materials";

    [MenuItem("Tools/MAPAR/Regenerate Ground Floor Preview")]
    public static void Regenerate()
    {
        var originalScene = SceneManager.GetActiveScene();
        var previewScene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Additive);
        try
        {
            SceneManager.SetActiveScene(previewScene);
            var builder = new GameObject("Temporary MAPAR model builder");
            var component = builder.AddComponent<HouseARBootstrap>();
            typeof(HouseARBootstrap).GetMethod("BuildModel", BindingFlags.Instance | BindingFlags.NonPublic).Invoke(component, null);
            var root = (Transform)typeof(HouseARBootstrap).GetField("modelRoot", BindingFlags.Instance | BindingFlags.NonPublic).GetValue(component);
            root.name = "MAPAR · Revised Ground Floor · editable preview";
            root.gameObject.SetActive(true);
            UnityEngine.Object.DestroyImmediate(builder);

            if (!AssetDatabase.IsValidFolder("Assets/Generated")) AssetDatabase.CreateFolder("Assets", "Generated");
            if (!AssetDatabase.IsValidFolder(MaterialFolder)) AssetDatabase.CreateFolder("Assets/Generated", "Materials");
            AssignPersistentMaterials(root);
            var lightObject = new GameObject("Preview Directional Light");
            lightObject.transform.rotation = Quaternion.Euler(45f, -30f, 0f);
            var light = lightObject.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.1f;

            EditorSceneManager.MarkSceneDirty(previewScene);
            EditorSceneManager.SaveScene(previewScene, PreviewPath);
            AssetDatabase.SaveAssets();
            Debug.Log("MAPAR floor plan preview generated at " + PreviewPath);
        }
        finally
        {
            EditorSceneManager.CloseScene(previewScene, true);
            if (originalScene.IsValid() && originalScene.isLoaded) SceneManager.SetActiveScene(originalScene);
        }
    }

    static void AssignPersistentMaterials(Transform root)
    {
        var cache = new Dictionary<string, Material>();
        foreach (var renderer in root.GetComponentsInChildren<Renderer>(true))
        {
            var source = renderer.sharedMaterial;
            if (source == null) continue;
            string key = ColorUtility.ToHtmlStringRGBA(source.color);
            if (!cache.TryGetValue(key, out var asset))
            {
                string path = MaterialFolder + "/MAPAR_" + key + ".mat";
                asset = AssetDatabase.LoadAssetAtPath<Material>(path);
                if (asset == null)
                {
                    asset = new Material(source) { name = "MAPAR " + key };
                    AssetDatabase.CreateAsset(asset, path);
                }
                cache[key] = asset;
            }
            renderer.sharedMaterial = asset;
        }
    }
}
#endif
