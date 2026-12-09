using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;
using Unity.XR.CoreUtils;
using UnityEngine.InputSystem;

/// <summary>Creates the AR session and plan model at runtime so the starter scene stays easy to edit.</summary>
public sealed class HouseARBootstrap : MonoBehaviour
{
    ARRaycastManager raycasts;
    ARTrackedImageManager trackedImages;
    Camera arCamera;
    Transform modelRoot;
    bool placed;
    bool showRoof;
    bool hasAnchorTarget;
    Vector3 anchorTargetPosition;
    Quaternion anchorTargetRotation;
    string status = "Open the MAPAR QR with your phone camera. When the app opens, aim its AR camera at this same marker.";
    string room = "Ready to place the home";
    readonly List<ARRaycastHit> hits = new List<ARRaycastHit>();

    static readonly Color Wall = new Color(.88f, .85f, .80f);
    static readonly Color Walnut = new Color(.27f, .16f, .105f);
    static readonly Color Floor = new Color(.72f, .68f, .60f);
    static readonly Color Soft = new Color(.55f, .30f, .23f);
    static readonly Color Glass = new Color(.48f, .72f, .82f, .38f);
    static readonly Color Green = new Color(.22f, .42f, .24f);
    static readonly Dictionary<int, Material> materialCache = new Dictionary<int, Material>();
    const float S = .3048f; // plan feet to Unity metres
    // The floor-plan coordinate origin is not the entrance. Shift the model so
    // the middle of the doorway (x = 11.1 ft, z = 27 ft) lands on the AR anchor.
    const float EntranceToPlanOriginX = 2.75f * S;

    void Awake()
    {
        Application.deepLinkActivated += OnDeepLinkActivated;
        BuildARSession();
        BuildModel();
        if (!string.IsNullOrEmpty(Application.absoluteURL)) OnDeepLinkActivated(Application.absoluteURL);
    }

    void OnDestroy()
    {
        Application.deepLinkActivated -= OnDeepLinkActivated;
        if (trackedImages != null) trackedImages.trackablesChanged.RemoveListener(OnTrackedImagesChanged);
    }

    void OnDeepLinkActivated(string url)
    {
        if (url.StartsWith("mapar://open", System.StringComparison.OrdinalIgnoreCase))
            status = "MAPAR opened. Keep the entrance QR in view until the house appears, then walk around it.";
    }

    void BuildARSession()
    {
        var session = new GameObject("AR Session");
        session.AddComponent<ARSession>();
        var originObject = new GameObject("XR Origin");
        var origin = originObject.AddComponent<XROrigin>();
        raycasts = originObject.AddComponent<ARRaycastManager>();
        originObject.AddComponent<ARPlaneManager>();
        trackedImages = originObject.AddComponent<ARTrackedImageManager>();
        trackedImages.enabled = false;
        var markerLibrary = Resources.Load<XRReferenceImageLibrary>("HouseEntranceImageLibrary");
        if (markerLibrary != null)
        {
            trackedImages.referenceLibrary = markerLibrary;
            trackedImages.enabled = true;
            trackedImages.trackablesChanged.AddListener(OnTrackedImagesChanged);
        }
        var cameraObject = new GameObject("AR Camera");
        cameraObject.tag = "MainCamera";
        cameraObject.transform.SetParent(originObject.transform, false);
        arCamera = cameraObject.AddComponent<Camera>();
        arCamera.clearFlags = CameraClearFlags.SolidColor;
        arCamera.backgroundColor = Color.black;
        cameraObject.AddComponent<ARCameraManager>();
        cameraObject.AddComponent<ARCameraBackground>();
        origin.Camera = arCamera;
        origin.CameraFloorOffsetObject = cameraObject;
        origin.RequestedTrackingOriginMode = XROrigin.TrackingOriginMode.Floor;
    }

    void BuildModel()
    {
        modelRoot = new GameObject("Revised Ground Floor · 3D Preview").transform;
        // house plan in feet: west/north is the origin, east is +X, south is +Z.
        Box("Ground", 17, -.14f, 20.45f, 34, .12f, 40.9f, new Color(.33f,.39f,.31f), modelRoot);
        Box("Interior floor", 17.1f, .03f, 19.5f, 25.4f, .08f, 32.2f, Floor, modelRoot);
        Box("Utility floor", 31.9f, .04f, 10.5f, 4.2f, .08f, 10.8f, new Color(.60f,.62f,.62f), modelRoot);
        Box("Hall stone finish",11.2f,.10f,10.3f,13.9f,.035f,13.7f,new Color(.82f,.79f,.72f),modelRoot);
        Box("Bedroom timber finish",23.0f,.11f,30.4f,12.6f,.04f,9.8f,new Color(.48f,.34f,.23f),modelRoot);
        Box("Washroom tile finish",25.4f,.11f,22.8f,8.1f,.04f,4.3f,new Color(.69f,.73f,.72f),modelRoot);
        Box("Work space finish",23.6f,.10f,9.0f,11.7f,.035f,5.9f,new Color(.72f,.68f,.60f),modelRoot);
        // External shell. Openings are deliberately kept in the south entry, west hall, and bedroom side.
        WallRun("North outer left of French doors", 4.4f, 3.4f, 5.3f, 3.4f, .6f, 10f, Wall);
        WallRun("North outer between French doors and window", 15.4f, 3.4f, 16.9f, 3.4f, .6f, 10f, Wall);
        WallRun("North outer left of work window", 21.2f, 3.4f, 22f, 3.4f, .6f, 10f, Wall);
        WallRun("North outer right of work window", 27f, 3.4f, 30f, 3.4f, .6f, 10f, Wall);
        WallRun("West outer", 4.4f, 3.4f, 4.4f, 27f, .6f, 10f, Wall);
        WallRun("South entry left", 4.4f, 27f, 9.45f, 27f, .6f, 10f, Wall);
        WallRun("South entry right", 12.75f, 27f, 16f, 27f, .6f, 10f, Wall);
        WallRun("East outer upper", 29.8f, 3.4f, 29.8f, 11.5f, .6f, 10f, Wall);
        WallRun("East outer lower", 29.8f, 14.1f, 29.8f, 35.6f, .6f, 10f, Wall);
        WallRun("South bedroom left of window", 16f, 35.6f, 20.5f, 35.6f, .6f, 10f, Wall);
        WallRun("South bedroom right of window", 25.5f, 35.6f, 29.8f, 35.6f, .6f, 10f, Wall);
        // Internal partitions, with visible door gaps.
        WallRun("Bedroom west upper",16,20.4f,16,22.1f,.4f,10f,Wall);
        WallRun("Bedroom west lower",16,24.7f,16,35.6f,.4f,10f,Wall);
        WallRun("Bedroom door lintel",16,22.1f,21.1f,22.1f,.4f,3f,Wall);
        WallRun("Bedroom door right jamb",20.7f,22.1f,21.1f,22.1f,.4f,7f,Wall);
        WallRun("Washroom north",21.1f,20.4f,29.8f,20.4f,.4f,10f,Wall);
        WallRun("Washroom west",21.1f,20.4f,21.1f,25.3f,.4f,10f,Wall);
        WallRun("Washroom south left",21.1f,25.3f,25.8f,25.3f,.4f,10f,Wall);
        WallRun("Washroom south right",28.2f,25.3f,29.8f,25.3f,.4f,10f,Wall);
        WallRun("Work space divider",17.7f,3.4f,17.7f,6.7f,.4f,10f,Wall);
        WallRun("Work space divider lower",17.7f,12.8f,17.7f,13.5f,.4f,10f,Wall);
        WallRun("Stair boundary",17.7f,13.5f,29.8f,13.5f,.4f,10f,Wall);
        DoorFrame("Main entrance frame",9.45f,12.75f,27f,Wall);
        DoorFrame("Bedroom frame",16f,21.1f,22.1f,Wall);
        DoorFrame("Washroom frame",26f,28.2f,25.3f,Wall);
        WindowFrame("Hall garden window",6.0f,8.8f,3.4f,Wall,Glass);
        WindowFrame("Workspace window",22.0f,27.0f,3.4f,Wall,Glass);
        WindowFrame("Bedroom south window",20.5f,25.5f,35.6f,Wall,Glass);

        // French glass frontage and main threshold.
        Box("French door glass", 10.35f, 4.2f, 3.4f, 10.1f, 7f, .08f, Glass, modelRoot);
        // Keep the entrance open in this walkthrough prototype so the visitor can look inside.
        // Hall: TV wall, sofas, carpet, coffee table.
        Box("TV cabinet",5f,.8f,8.7f,.9f,1.6f,9f,Walnut,modelRoot);
        Box("TV display",4.8f,2.9f,8.7f,.12f,2.6f,4.8f,new Color(.08f,.10f,.12f),modelRoot);
        Box("Hall rug",12f,.08f,9.4f,5f,.03f,6f,new Color(.64f,.56f,.45f),modelRoot);
        Box("Sofa one",11.5f,.65f,5.5f,3.8f,1.3f,1.9f,Soft,modelRoot);
        Box("Sofa two",15f,.65f,9.5f,1.9f,1.3f,4.2f,Soft,modelRoot);
        Box("Sofa one back cushion",11.5f,1.42f,4.75f,3.45f,.52f,.42f,new Color(.68f,.48f,.38f),modelRoot);
        Box("Sofa two back cushion",14.15f,1.42f,9.5f,.42f,.52f,3.8f,new Color(.68f,.48f,.38f),modelRoot);
        Box("Coffee table",11.6f,.55f,10.2f,1.8f,1.05f,2.8f,new Color(.40f,.29f,.20f),modelRoot);
        // Courtyard remains roofless, as the plan specifies.
        Box("Courtyard planter",5.4f,.5f,22.3f,1.2f,1f,9f,new Color(.55f,.53f,.46f),modelRoot);
        Plant("Courtyard palm",7.1f,22.5f,modelRoot);
        // Workspace furniture.
        Box("Work desk",23.4f,.8f,4.6f,5f,1.5f,2f,Walnut,modelRoot);
        Box("Work desk top",23.4f,1.62f,4.6f,5.2f,.14f,2.2f,new Color(.55f,.39f,.28f),modelRoot);
        Box("Bookcase",28.0f,3.2f,8.5f,1.2f,6.4f,3.8f,Walnut,modelRoot);
        for(int shelf=0;shelf<4;shelf++) Box("Bookcase shelf",28.0f,1.2f+shelf*1.45f,6.55f,1.25f,.12f,.16f,Color.white,modelRoot);
        Box("Desk chair",23.4f,.5f,6.6f,1.6f,1f,1.6f,new Color(.18f,.20f,.21f),modelRoot);
        // Floating stair treads and handwash.
        for(int i=0;i<12;i++) Box("Floating stair tread",28.6f-i*.95f,.5f+i*.19f,15.3f,.95f,.18f,3.2f,Walnut,modelRoot);
        Box("Handwash vanity",23.8f,1.2f,17.9f,3.4f,2.7f,1.4f,new Color(.72f,.72f,.69f),modelRoot);
        // Bedroom: king bed, headboard and two side tables.
        Box("King bed frame",26.3f,.45f,30.6f,6.6f,1.2f,5.6f,Walnut,modelRoot);
        Box("King mattress",26.4f,1.15f,30.6f,6.2f,.28f,5.4f,new Color(.83f,.80f,.74f),modelRoot);
        Box("Bed cover",26.4f,1.34f,31.1f,6.05f,.15f,3.7f,new Color(.72f,.75f,.77f),modelRoot);
        Box("Bed runner",26.4f,1.45f,32.1f,6.08f,.12f,1.1f,new Color(.44f,.31f,.25f),modelRoot);
        Box("Bed pillow left",24.8f,1.48f,28.5f,2.3f,.32f,1.1f,Color.white,modelRoot);
        Box("Bed pillow right",28.0f,1.48f,28.5f,2.3f,.32f,1.1f,Color.white,modelRoot);
        Box("Bedroom headboard",29.45f,2.0f,30.6f,.35f,4.4f,6f,Walnut,modelRoot);
        Box("Wardrobe",17.2f,4f,31f,1.9f,8f,6f,new Color(.73f,.72f,.68f),modelRoot);
        Box("Wardrobe divider",18.18f,4f,31f,.08f,7.8f,6.05f,Walnut,modelRoot);
        Box("Bedside table left",22.0f,.8f,27.9f,1.2f,1.6f,1.4f,Walnut,modelRoot);
        Box("Bedside table right",29.9f,.8f,27.9f,1.2f,1.6f,1.4f,Walnut,modelRoot);
        // Bathroom fixtures and glass shower screen.
        Box("Shower glass",24.4f,3.6f,22.2f,.08f,6.5f,3.1f,Glass,modelRoot);
        Box("Basin vanity",26.2f,1.2f,20.9f,2f,2.9f,1.4f,new Color(.72f,.72f,.69f),modelRoot);
        Box("Toilet",28.9f,.65f,23.4f,1.5f,1.3f,1.4f,Color.white,modelRoot);
        Box("Shower tray",23.2f,.14f,22.4f,3.8f,.18f,3.7f,Color.white,modelRoot);
        // Outdoor steps / planting and utility fixtures.
        for(int i=0;i<3;i++) Box("Floating entrance step",13.4f,-.15f+i*.12f,28.5f+i*.8f,4.4f,.22f,.75f,Walnut,modelRoot);
        Box("Utility washer",31.1f,1.4f,6.9f,2.2f,2.8f,2.2f,new Color(.78f,.80f,.81f),modelRoot);
        Plant("Garden palm",10f,1.5f,modelRoot);
        Box("North garden bed",19f,.11f,1.7f,22f,.18f,2.2f,Green,modelRoot);
        Box("South green belt",22f,.11f,39.4f,18f,.18f,2.0f,Green,modelRoot);
        Box("Bike parking pad",5.2f,.10f,30.2f,3.0f,.08f,8.2f,new Color(.42f,.43f,.40f),modelRoot);
        AddWallCaps(modelRoot);
        // Light-weight ceiling panels can be toggled as a cutaway.
        Box("Hall ceiling",12.2f,10f,10.5f,15.6f,.12f,14.2f,new Color(.94f,.92f,.88f),modelRoot).SetActive(false);
        Box("Bedroom ceiling",22.9f,10f,28f,13.8f,.12f,15.2f,new Color(.94f,.92f,.88f),modelRoot).SetActive(false);
        modelRoot.gameObject.SetActive(false);
    }

    void Update()
    {
        // Keep the building steady when the image tracker reports small pose
        // changes, while leaving the AR camera itself fully responsive.
        if (placed && hasAnchorTarget && modelRoot != null)
        {
            float blend = 1f - Mathf.Exp(-14f * Time.unscaledDeltaTime);
            modelRoot.position = Vector3.Lerp(modelRoot.position, anchorTargetPosition, blend);
            modelRoot.rotation = Quaternion.Slerp(modelRoot.rotation, anchorTargetRotation, blend);
        }

        if (!placed && TryGetPointerDown(out var screenPosition)) TryPlace(screenPosition);
        if (placed) UpdateRoomHint();
    }

    void DoorFrame(string name,float x1,float x2,float z,Color color)
    {
        Box(name+" left jamb",x1,.95f,z,.14f,1.9f,.16f,color,modelRoot);
        Box(name+" right jamb",x2,.95f,z,.14f,1.9f,.16f,color,modelRoot);
        Box(name+" header",(x1+x2)*.5f,2.0f,z,x2-x1,.18f,.18f,color,modelRoot);
    }

    void WindowFrame(string name,float x1,float x2,float z,Color frame,Color glass)
    {
        float width=x2-x1, centerX=(x1+x2)*.5f;
        Box(name+" glass",centerX,5.1f,z,width,.95f,.07f,glass,modelRoot);
        Box(name+" lower sill",centerX,4.55f,z,width+.25f,.12f,.18f,frame,modelRoot);
        Box(name+" upper lintel",centerX,5.68f,z,width+.25f,.12f,.18f,frame,modelRoot);
        Box(name+" left jamb",x1,5.1f,z,.12f,1.05f,.18f,frame,modelRoot);
        Box(name+" right jamb",x2,5.1f,z,.12f,1.05f,.18f,frame,modelRoot);
    }

    void AddWallCaps(Transform root)
    {
        Box("North wall cap",17.1f,10.05f,3.4f,25.8f,.12f,.8f,new Color(.82f,.79f,.72f),root);
        Box("West wall cap",4.4f,10.05f,15.5f,.8f,.12f,24.4f,new Color(.82f,.79f,.72f),root);
        Box("East wall cap",29.8f,10.05f,20.0f,.8f,.12f,31.2f,new Color(.82f,.79f,.72f),root);
        Box("South wall cap",22.9f,10.05f,35.6f,13.8f,.12f,.8f,new Color(.82f,.79f,.72f),root);
        Box("Hall skirting west",4.72f,.18f,12.0f,.12f,.3f,16f,Walnut,root);
        Box("Bedroom skirting south",23f,.18f,35.25f,13f,.3f,.12f,Walnut,root);
    }

    void OnTrackedImagesChanged(ARTrackablesChangedEventArgs<ARTrackedImage> changes)
    {
        foreach (var image in changes.added) TryAlignToEntranceMarker(image);
        foreach (var image in changes.updated) TryAlignToEntranceMarker(image);
    }

    void TryAlignToEntranceMarker(ARTrackedImage image)
    {
        if (image.trackingState != TrackingState.Tracking || image.referenceImage.name != "MAPAR Entrance Marker") return;
        // The marker is placed flat at the main doorway. Its printed arrow points into the house.
        var forward = Vector3.ProjectOnPlane(image.transform.up, Vector3.up).normalized;
        if (forward.sqrMagnitude < .01f) return;
        bool firstPlacement = !placed;
        var rotation = Quaternion.LookRotation(forward, Vector3.up);
        anchorTargetPosition = OffsetFromEntrance(image.transform.position, rotation);
        anchorTargetRotation = rotation;
        hasAnchorTarget = true;
        if (firstPlacement) modelRoot.SetPositionAndRotation(anchorTargetPosition, anchorTargetRotation);
        modelRoot.gameObject.SetActive(true);
        if (firstPlacement)
        {
            showRoof = false;
            SetCeilings(false);
        }
        if (!placed) status = "Entrance marker found. The house is aligned; walk around to explore.";
        placed = true;
    }

    static bool TryGetPointerDown(out Vector2 position)
    {
#if ENABLE_INPUT_SYSTEM
        if (Touchscreen.current != null && Touchscreen.current.primaryTouch.press.wasPressedThisFrame)
        { position = Touchscreen.current.primaryTouch.position.ReadValue(); return true; }
        if (Mouse.current != null && Mouse.current.leftButton.wasPressedThisFrame)
        { position = Mouse.current.position.ReadValue(); return true; }
#else
        if (Input.touchCount > 0 && Input.GetTouch(0).phase == TouchPhase.Began)
        { position = Input.GetTouch(0).position; return true; }
        if (Input.GetMouseButtonDown(0))
        { position = Input.mousePosition; return true; }
#endif
        position = default;
        return false;
    }

    void TryPlace(Vector2 screen)
    {
        if (raycasts == null || !raycasts.Raycast(screen, hits, TrackableType.PlaneWithinPolygon))
        { status = "No floor found yet. Slowly move the camera over the ground, then tap again."; return; }
        var pose = hits[0].pose;
        var forward = Vector3.ProjectOnPlane(arCamera.transform.forward, Vector3.up).normalized;
        if (forward.sqrMagnitude < .01f) forward = Vector3.forward;
        // Origin is the main entrance; user faces into the home at placement time.
        var rotation = Quaternion.LookRotation(forward, Vector3.up);
        anchorTargetPosition = OffsetFromEntrance(pose.position, rotation);
        anchorTargetRotation = rotation;
        hasAnchorTarget = true;
        modelRoot.SetPositionAndRotation(anchorTargetPosition, anchorTargetRotation);
        showRoof = false;
        SetCeilings(false);
        modelRoot.gameObject.SetActive(true); placed = true;
        status = "Home placed at your entrance. Walk around it; use the buttons to explore rooms.";
    }

    static Vector3 OffsetFromEntrance(Vector3 entrancePosition, Quaternion rotation)
    {
        return entrancePosition + rotation * new Vector3(EntranceToPlanOriginX, 0f, 0f);
    }

    void UpdateRoomHint()
    {
        Vector3 p = Quaternion.Inverse(modelRoot.rotation) * (arCamera.transform.position - modelRoot.position);
        float x = p.x / S + 13.85f, z = 27f - p.z / S;
        if (x > 21.1f && x < 29.8f && z > 20.4f && z < 25.3f) room = "Washroom · shower, basin and WC";
        else if (x > 16f && x < 29.8f && z > 25.3f && z < 35.6f) room = "Bedroom · king bed and wardrobe";
        else if (x > 17.7f && x < 29.8f && z > 3.4f && z < 13.5f) room = "Work space · desk and bookshelf";
        else if (x > 4.4f && x < 17.7f && z > 3.4f && z < 17.7f) room = "Hall · TV wall and sofas";
        else if (x > 11.9f && x < 16f && z > 20.4f && z < 27f) room = "Foyer · courtyard is to your left";
        else room = "Outside · garden, entry and parking";
    }

    void OnGUI()
    {
        GUI.color = new Color(.04f,.07f,.09f,.86f);
        GUI.Box(new Rect(16,16,Screen.width-32,placed?142:112),GUIContent.none);
        GUI.color = Color.white;
        GUI.Label(new Rect(32,26,Screen.width-64,32),"MAPAR  ·  WALK THROUGH YOUR FUTURE HOME", HeaderStyle());
        GUI.Label(new Rect(32,60,Screen.width-64,44),placed?room:status,BodyStyle());
        if (!placed) GUI.Label(new Rect(32,88,Screen.width-64,44),"Scan the printed QR with your phone camera to open MAPAR. Then keep this same marker in the AR camera view; the house will align automatically.",BodyStyle());
        else {
            if (GUI.Button(new Rect(32,100,160,42),showRoof?"Hide ceiling":"Show ceiling")) { showRoof=!showRoof; SetCeilings(showRoof); }
            if (GUI.Button(new Rect(202,100,155,42),"Reposition model")) { placed=false; hasAnchorTarget=false; modelRoot.gameObject.SetActive(false); status="Scan the ground again, then tap the entrance location."; }
        }
    }
    GUIStyle HeaderStyle() { return new GUIStyle(GUI.skin.label){fontSize=Mathf.Clamp(Screen.width/48,15,26),fontStyle=FontStyle.Bold,normal={textColor=Color.white}}; }
    GUIStyle BodyStyle() { return new GUIStyle(GUI.skin.label){fontSize=Mathf.Clamp(Screen.width/70,13,21),wordWrap=true,normal={textColor=Color.white}}; }
    void SetCeilings(bool value) { foreach(Transform t in modelRoot) if(t.name.EndsWith("ceiling",System.StringComparison.OrdinalIgnoreCase)) t.gameObject.SetActive(value); }

    static void WallRun(string name,float x1,float z1,float x2,float z2,float thick,float height,Color color)
    {
        float dx=x2-x1,dz=z2-z1,len=Mathf.Sqrt(dx*dx+dz*dz);
        var go=GameObject.CreatePrimitive(PrimitiveType.Cube); go.name=name;
        go.transform.position=new Vector3(((x1+x2)*.5f-13.85f)*S,height*.5f*S,(27f-(z1+z2)*.5f)*S);
        go.transform.localScale=new Vector3((Mathf.Abs(dx)<.001f?thick:len)*S,height*S,(Mathf.Abs(dz)<.001f?thick:len)*S);
        go.GetComponent<Renderer>().material=Material(color);
        var root=GameObject.Find("Revised Ground Floor · 3D Preview");
        if(root) go.transform.SetParent(root.transform,true);
    }
    static GameObject Box(string name,float x,float y,float z,float w,float h,float d,Color color,Transform parent)
    {
        var go=GameObject.CreatePrimitive(PrimitiveType.Cube); go.name=name; go.transform.SetParent(parent,false);
        go.transform.localPosition=new Vector3((x-13.85f)*S,y*S,(27f-z)*S); go.transform.localScale=new Vector3(w*S,h*S,d*S);
        go.GetComponent<Renderer>().material=Material(color);
        return go;
    }
    static void Plant(string name,float x,float z,Transform parent)
    {
        Box(name+" trunk",x,.9f,z,.16f,1.8f,.16f,new Color(.38f,.26f,.15f),parent);
        for(int i=0;i<7;i++){float a=i*Mathf.PI*2/7; var leaf=GameObject.CreatePrimitive(PrimitiveType.Sphere); leaf.name=name+" leaf"; leaf.transform.SetParent(parent,false); leaf.transform.localPosition=new Vector3((x-13.85f+Mathf.Cos(a)*.65f)*S,2.1f*S,(27f-z-Mathf.Sin(a)*.65f)*S); leaf.transform.localScale=new Vector3(.3f*S,.08f*S,1.35f*S); leaf.transform.localRotation=Quaternion.Euler(0,-a*Mathf.Rad2Deg,Mathf.Sin(a)*30); leaf.GetComponent<Renderer>().material=Material(Green); }
    }
    static Material Material(Color color)
    {
        // The project uses Unity's built-in renderer. Load the included Standard material
        // so Android shader stripping cannot turn these runtime-created objects pink.
        int key = color.GetHashCode();
        if (materialCache.TryGetValue(key, out var cached)) return cached;
        var included = Resources.Load<Material>("HouseStandard");
        var shader = included != null ? included.shader : Shader.Find("Standard");
        var material = new Material(shader);
        material.color = color;
        if (color.a < .999f && material.HasProperty("_Mode"))
        {
            material.SetFloat("_Mode", 3f);
            material.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            material.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            material.SetInt("_ZWrite", 0);
            material.DisableKeyword("_ALPHATEST_ON");
            material.EnableKeyword("_ALPHABLEND_ON");
            material.DisableKeyword("_ALPHAPREMULTIPLY_ON");
            material.renderQueue = 3000;
        }
        materialCache[key] = material;
        return material;
    }
}
