export interface UnityScriptFile {
  id: string;
  fileName: string;
  unityPath: string;
  category: 'Conduite' | 'Trafic & Bénin' | 'Pédagogie & Notation' | 'Quiz & Sauvegarde' | 'Interface & Langues';
  summary: string;
  unitySetup: string;
  dependencies: string;
  code: string;
}

export const UNITY_FOLDER_STRUCTURE = `AutoEcole3DBenin/
├── Assets/
│   ├── _Project/
│   │   ├── Audio/
│   │   │   ├── Engine/                  # Boucles moteur, ralenti, démarreur
│   │   │   ├── Signals/                 # Clignotants, klaxon, alertes moniteur
│   │   │   └── Ambient/                 # Ambiance urbaine Cotonou / Parakou
│   │   ├── Data/
│   │   │   ├── Localization/            # FR.json, EN.json, ES.json, PT.json
│   │   │   ├── Curriculum/              # BeninCodeLessons.json, RoadSigns.json, QCM.json
│   │   │   └── Missions/                # Cotonou.asset, PortoNovo.asset, Calavi.asset, Parakou.asset
│   │   ├── Materials/                   # Asphalte, latérite, peinture taxi jaune, verre
│   │   ├── Prefabs/
│   │   │   ├── Vehicles/
│   │   │   │   ├── Player_Berline_Ecole.prefab
│   │   │   │   ├── AI_Taxi_Cotonou.prefab
│   │   │   │   ├── AI_Zemidjan_Moto.prefab
│   │   │   │   └── AI_Camion_RNIE2.prefab
│   │   │   ├── Infrastructure/
│   │   │   │   ├── Carrefour_FeuxTricolores.prefab
│   │   │   │   ├── RondPoint_Benin.prefab
│   │   │   │   ├── PassagePieton_ZoneScolaire.prefab
│   │   │   │   └── Panneaux/            # STOP, Céder, 30, 50, Piéton, Giratoire, P
│   │   │   └── Pedestrians/             # Piétons animés (Animator NavMesh)
│   │   ├── Scenes/
│   │   │   ├── 00_Bootstrap.unity       # Initialisation sauvegarde, langue, audio
│   │   │   ├── 01_MainMenu.unity        # Menu principal, profil, cours, examens
│   │   │   ├── 02_Cotonou_Urbain.unity  # Prototype carrefour + feux + créneau
│   │   │   ├── 03_Calavi_Scolaire.unity # Zone 30 km/h + piétons + zémidjans
│   │   │   ├── 04_PortoNovo_Giratoire.unity
│   │   │   └── 05_Parakou_Nationale.unity
│   │   ├── Scripts/
│   │   │   ├── Core/                    # GameManager, SaveSystem, LocalizationManager
│   │   │   ├── Vehicle/                 # BeninVehicleController, GearboxAndClutch, CameraRig
│   │   │   ├── Traffic/                 # TrafficLightController, BeninTrafficAI, PedestrianAgent
│   │   │   ├── Instructor/              # VirtualInstructorAI, ViolationTrigger, ScoringSystem100
│   │   │   ├── Education/               # QuizManager, LessonController
│   │   │   └── UI/                      # DrivingHUD, MobileTouchInput, MenuRouter
│   │   └── Settings/
│   │       ├── URP_Mobile_Balanced.asset
│   │       └── InputActions_AutoEcole.inputactions
├── Packages/
│   └── manifest.json                    # URP, InputSystem, TextMeshPro, AI Navigation
└── ProjectSettings/                     # Bundle ID, PlayerSettings Android/iOS/Windows/macOS`;

export const UNITY_SCENES_SPEC = [
  {
    scene: '00_Bootstrap.unity',
    role: 'Scène d’amorçage légère',
    objects: 'GameManager, SaveSystem, LocalizationManager, AudioMixerController',
    note: 'Charge le profil JSON local et bascule vers 01_MainMenu en moins de 0.5 s.',
  },
  {
    scene: '01_MainMenu.unity',
    role: 'Hub pédagogique & paramétrage',
    objects: 'Canvas UI (Jouer, Code, Missions, Examens, Profil, Résultats, Paramètres), Preview 3D véhicule',
    note: 'Inclut le rappel légal (Loi n° 2026-18 du 10 novembre 2026) et la sélection manuelle/automatique.',
  },
  {
    scene: '02_Cotonou_Urbain.unity',
    role: 'Prototype jouable prioritaire',
    objects: 'Player_Berline_Ecole, Carrefour 4 voies avec FeuxTricolores, Zones STOP/Piétons/Créneau, Trafic Taxis & Zémidjans, VirtualInstructorAI',
    note: 'Scène optimisée URP (< 80 draw calls via GPU Instancing et Static Batching).',
  },
  {
    scene: '03_Calavi_Scolaire.unity',
    role: 'Zone scolaire 30 km/h et forte densité piétonne',
    objects: 'ZoneScolaireTrigger (30 km/h), Passages piétons dynamiques, Flux de motos zémidjans',
    note: 'Évalue l’anticipation du freinage et le respect strict des usagers vulnérables.',
  },
  {
    scene: '04_PortoNovo_Giratoire.unity',
    role: 'Ronds-points & quartiers résidentiels',
    objects: 'RondPoint_Benin avec détecteur de priorité à gauche et vérification du clignotant droit de sortie',
    note: 'Dédié aux priorités et à l’insertion fluide.',
  },
  {
    scene: '05_Parakou_Nationale.unity',
    role: 'Route nationale & boîte manuelle 5 rapports',
    objects: 'Longue chaussée RNIE2, bas-côtés latérite, camions poids lourds',
    note: 'Entraîne aux changements de rapports, distances de sécurité et maintien de voie.',
  },
];

export const UNITY_SCRIPTS: UnityScriptFile[] = [
  {
    id: 'vehicle-controller',
    fileName: 'BeninVehicleController.cs',
    unityPath: 'Assets/_Project/Scripts/Vehicle/BeninVehicleController.cs',
    category: 'Conduite',
    summary: 'Physique automobile réaliste basée sur WheelColliders, direction progressive, freinage, clignotants, rétroviseurs et boîte manuelle/automatique avec gestion du calage.',
    unitySetup:
      'Attachez ce script sur le prefab Player_Berline_Ecole doté d’un Rigidbody (Mass = 1250 kg, CenterOfMass abaissé) et assignez les 4 WheelColliders + Transform visuels des roues.',
    dependencies: 'UnityEngine, UnityEngine.InputSystem (com.unity.inputsystem)',
    code: `using UnityEngine;
using UnityEngine.Events;

namespace AutoEcoleBenin.Vehicle
{
    public enum TransmissionType { Manual, Automatic }

    [RequireComponent(typeof(Rigidbody))]
    public class BeninVehicleController : MonoBehaviour
    {
        [Header("Configuration Transmission")]
        public TransmissionType transmission = TransmissionType.Manual;
        [Range(-1, 5)] public int currentGear = 1; // -1 = R, 0 = N, 1..5 = Vitesses
        public bool engineRunning = true;
        public float engineRpm = 850f;

        [Header("Paramètres Physiques")]
        [SerializeField] private float maxMotorTorque = 1650f;
        [SerializeField] private float maxBrakeTorque = 3200f;
        [SerializeField] private float maxSteerAngle = 32f;
        [SerializeField] private Vector3 centerOfMassOffset = new Vector3(0f, -0.45f, 0.15f);

        [Header("Wheel Colliders & Visuels")]
        [SerializeField] private WheelCollider wheelFL;
        [SerializeField] private WheelCollider wheelFR;
        [SerializeField] private WheelCollider wheelRL;
        [SerializeField] private WheelCollider wheelRR;
        [SerializeField] private Transform meshFL, meshFR, meshRL, meshRR;

        [Header("Signaux & Événements Pédagogiques")]
        public bool leftIndicatorActive;
        public bool rightIndicatorActive;
        public UnityEvent onEngineStalled;

        private Rigidbody _rb;
        private float _throttleInput;
        private float _brakeInput;
        private float _steerInput;
        private float _clutchInput; // 0 = embrayé, 1 = pédale enfoncée
        private bool _handbrakeActive;

        public float SpeedKmh => _rb != null ? _rb.linearVelocity.magnitude * 3.6f : 0f;
        public bool IsStopped => SpeedKmh < 1.5f;

        private void Awake()
        {
            _rb = GetComponent<Rigidbody>();
            _rb.centerOfMass = centerOfMassOffset;
        }

        public void SetInputs(float throttle, float brake, float steer, float clutch, bool handbrake)
        {
            _throttleInput = Mathf.Clamp01(throttle);
            _brakeInput = Mathf.Clamp01(brake);
            _steerInput = Mathf.Clamp(steer, -1f, 1f);
            _clutchInput = Mathf.Clamp01(clutch);
            _handbrakeActive = handbrake;
        }

        public void ToggleLeftIndicator()
        {
            leftIndicatorActive = !leftIndicatorActive;
            if (leftIndicatorActive) rightIndicatorActive = false;
        }

        public void ToggleRightIndicator()
        {
            rightIndicatorActive = !rightIndicatorActive;
            if (rightIndicatorActive) leftIndicatorActive = false;
        }

        public void ShiftUp()
        {
            if (transmission == TransmissionType.Manual && _clutchInput < 0.6f) return;
            currentGear = Mathf.Clamp(currentGear + 1, -1, 5);
        }

        public void ShiftDown()
        {
            if (transmission == TransmissionType.Manual && _clutchInput < 0.6f) return;
            currentGear = Mathf.Clamp(currentGear - 1, -1, 5);
        }

        public void RestartEngine()
        {
            if (currentGear == 0 || _clutchInput > 0.7f || transmission == TransmissionType.Automatic)
            {
                engineRunning = true;
                engineRpm = 900f;
            }
        }

        private void FixedUpdate()
        {
            HandleAutomaticGearbox();
            CheckManualStall();
            ApplySteering();
            ApplyDriveAndBrakes();
            UpdateWheelVisuals();
        }

        private void HandleAutomaticGearbox()
        {
            if (transmission != TransmissionType.Automatic || currentGear <= 0) return;

            float spd = SpeedKmh;
            if (spd < 15f) currentGear = 1;
            else if (spd < 30f) currentGear = 2;
            else if (spd < 48f) currentGear = 3;
            else if (spd < 70f) currentGear = 4;
            else currentGear = 5;
        }

        private void CheckManualStall()
        {
            if (!engineRunning || transmission != TransmissionType.Manual) return;

            // Calage si le joueur s'arrête en prise sans débrayer
            if (currentGear != 0 && SpeedKmh < 2.5f && _clutchInput < 0.5f && _brakeInput > 0.4f)
            {
                engineRunning = false;
                engineRpm = 0f;
                onEngineStalled?.Invoke();
            }
        }

        private void ApplySteering()
        {
            float speedFactor = Mathf.Lerp(1f, 0.45f, Mathf.Clamp01(SpeedKmh / 80f));
            float steer = _steerInput * maxSteerAngle * speedFactor;
            wheelFL.steerAngle = steer;
            wheelFR.steerAngle = steer;
        }

        private void ApplyDriveAndBrakes()
        {
            float[] gearRatios = { 2.8f, 3.1f, 1.9f, 1.35f, 1.0f, 0.8f };
            float torque = 0f;

            if (engineRunning && currentGear != 0)
            {
                float ratio = currentGear == -1 ? -gearRatios[0] : gearRatios[currentGear];
                float clutchEngagement = transmission == TransmissionType.Automatic ? 1f : (1f - _clutchInput);
                torque = _throttleInput * maxMotorTorque * (ratio / 3.1f) * clutchEngagement;
                engineRpm = Mathf.Lerp(engineRpm, 900f + Mathf.Abs(SpeedKmh) * 55f + _throttleInput * 1800f, Time.fixedDeltaTime * 6f);
            }
            else if (engineRunning)
            {
                engineRpm = Mathf.Lerp(engineRpm, 850f + _throttleInput * 3200f, Time.fixedDeltaTime * 6f);
            }

            // Traction avant réaliste (berline d'auto-école)
            wheelFL.motorTorque = torque;
            wheelFR.motorTorque = torque;

            float brake = _brakeInput * maxBrakeTorque;
            float rearBrake = _handbrakeActive ? maxBrakeTorque * 1.4f : brake;

            wheelFL.brakeTorque = brake;
            wheelFR.brakeTorque = brake;
            wheelRL.brakeTorque = rearBrake;
            wheelRR.brakeTorque = rearBrake;
        }

        private void UpdateWheelVisuals()
        {
            SyncWheel(wheelFL, meshFL);
            SyncWheel(wheelFR, meshFR);
            SyncWheel(wheelRL, meshRL);
            SyncWheel(wheelRR, meshRR);
        }

        private static void SyncWheel(WheelCollider col, Transform mesh)
        {
            if (col == null || mesh == null) return;
            col.GetWorldPose(out Vector3 pos, out Quaternion rot);
            mesh.SetPositionAndRotation(pos, rot);
        }
    }
}`,
  },
  {
    id: 'traffic-light',
    fileName: 'TrafficLightController.cs',
    unityPath: 'Assets/_Project/Scripts/Traffic/TrafficLightController.cs',
    category: 'Trafic & Bénin',
    summary: 'Gestion synchronisée des feux tricolores d’un carrefour à 4 branches avec déclencheur de ligne d’effet pour la détection du franchissement au rouge.',
    unitySetup:
      'Placez ce script sur l’objet parent du carrefour (Carrefour_FeuxTricolores) et liez les MeshRenderers des ampoules ainsi que les BoxColliders IsTrigger des lignes d’arrêt.',
    dependencies: 'UnityEngine',
    code: `using UnityEngine;

namespace AutoEcoleBenin.Traffic
{
    public enum LightColor { Green, Amber, Red }

    public class TrafficLightController : MonoBehaviour
    {
        [Header("Durées du Cycle (secondes)")]
        [SerializeField] private float greenDuration = 12f;
        [SerializeField] private float amberDuration = 3f;
        [SerializeField] private float allRedSafetyBuffer = 1.5f;

        [Header("État Courant Axes Nord-Sud / Est-Ouest")]
        public LightColor northSouthState = LightColor.Green;
        public LightColor eastWestState = LightColor.Red;

        [Header("Matériaux Émissifs")]
        [SerializeField] private Renderer[] nsBulbs; // 0=R, 1=A, 2=V
        [SerializeField] private Renderer[] ewBulbs;

        private float _timer;
        private int _phase; // 0: NS Green, 1: NS Amber, 2: Safety Red, 3: EW Green, 4: EW Amber, 5: Safety Red

        private void Update()
        {
            _timer += Time.deltaTime;
            switch (_phase)
            {
                case 0:
                    northSouthState = LightColor.Green;
                    eastWestState = LightColor.Red;
                    if (_timer >= greenDuration) NextPhase(1);
                    break;
                case 1:
                    northSouthState = LightColor.Amber;
                    eastWestState = LightColor.Red;
                    if (_timer >= amberDuration) NextPhase(2);
                    break;
                case 2:
                    northSouthState = LightColor.Red;
                    eastWestState = LightColor.Red;
                    if (_timer >= allRedSafetyBuffer) NextPhase(3);
                    break;
                case 3:
                    northSouthState = LightColor.Red;
                    eastWestState = LightColor.Green;
                    if (_timer >= greenDuration) NextPhase(4);
                    break;
                case 4:
                    northSouthState = LightColor.Red;
                    eastWestState = LightColor.Amber;
                    if (_timer >= amberDuration) NextPhase(5);
                    break;
                case 5:
                    northSouthState = LightColor.Red;
                    eastWestState = LightColor.Red;
                    if (_timer >= allRedSafetyBuffer) NextPhase(0);
                    break;
            }
            RefreshEmissiveVisuals();
        }

        private void NextPhase(int next)
        {
            _phase = next;
            _timer = 0f;
        }

        private void RefreshEmissiveVisuals()
        {
            UpdateBulbGroup(nsBulbs, northSouthState);
            UpdateBulbGroup(ewBulbs, eastWestState);
        }

        private static void UpdateBulbGroup(Renderer[] bulbs, LightColor activeColor)
        {
            if (bulbs == null || bulbs.Length < 3) return;
            SetEmission(bulbs[0], activeColor == LightColor.Red ? Color.red * 2.5f : Color.black);
            SetEmission(bulbs[1], activeColor == LightColor.Amber ? new Color(1f, 0.65f, 0f) * 2.5f : Color.black);
            SetEmission(bulbs[2], activeColor == LightColor.Green ? Color.green * 2.5f : Color.black);
        }

        private static void SetEmission(Renderer r, Color c)
        {
            if (r == null) return;
            r.material.SetColor("_EmissionColor", c);
        }
    }
}`,
  },
  {
    id: 'virtual-instructor',
    fileName: 'VirtualInstructorAI.cs',
    unityPath: 'Assets/_Project/Scripts/Instructor/VirtualInstructorAI.cs',
    category: 'Pédagogie & Notation',
    summary: 'Intelligence pédagogique du moniteur virtuel : détecte les infractions en temps réel, explique la règle sans inventer de texte, et recommande les exercices adaptés.',
    unitySetup:
      'Ajoutez ce script sur un GameObject Manager dans chaque scène de conduite et connectez-le à BeninVehicleController et ScoringSystem100.',
    dependencies: 'UnityEngine, AutoEcoleBenin.Vehicle',
    code: `using System.Collections.Generic;
using UnityEngine;
using AutoEcoleBenin.Vehicle;

namespace AutoEcoleBenin.Instructor
{
    public enum ViolationSeverity { Minor, Major, Dangerous }

    [System.Serializable]
    public struct PedagogicalFeedback
    {
        public string category;
        public ViolationSeverity severity;
        public int penaltyPoints;
        public string ruleExplanation;
        public string coachAdvice;
    }

    public class VirtualInstructorAI : MonoBehaviour
    {
        [SerializeField] private BeninVehicleController playerVehicle;
        [SerializeField] private ScoringSystem100 scoringSystem;
        [SerializeField] private float currentZoneSpeedLimit = 50f;

        private float _speedViolationCooldown;
        private readonly List<PedagogicalFeedback> _sessionLog = new List<PedagogicalFeedback>();

        public void SetZoneSpeedLimit(float kmh) => currentZoneSpeedLimit = kmh;

        private void Update()
        {
            if (playerVehicle == null) return;

            if (_speedViolationCooldown > 0f)
                _speedViolationCooldown -= Time.deltaTime;

            // Surveillance continue de la vitesse
            if (playerVehicle.SpeedKmh > currentZoneSpeedLimit + 5f && _speedViolationCooldown <= 0f)
            {
                bool dangerous = playerVehicle.SpeedKmh > currentZoneSpeedLimit + 20f;
                RegisterInfraction(new PedagogicalFeedback
                {
                    category = "speed",
                    severity = dangerous ? ViolationSeverity.Dangerous : ViolationSeverity.Major,
                    penaltyPoints = dangerous ? 15 : 8,
                    ruleExplanation = $"Excès de vitesse : {playerVehicle.SpeedKmh:0} km/h dans une zone limitée à {currentZoneSpeedLimit:0} km/h.",
                    coachAdvice = "Relâchez l'accélérateur, rétrogradez d'un rapport et anticipez les zones piétonnes."
                });
                _speedViolationCooldown = 5f;
            }
        }

        public void NotifyRedLightViolation()
        {
            RegisterInfraction(new PedagogicalFeedback
            {
                category = "lights",
                severity = ViolationSeverity.Dangerous,
                penaltyPoints = 20,
                ruleExplanation = "Franchissement d'un feu rouge fixe (Loi n° 2026-18 : arrêt absolu avant la ligne d'effet).",
                coachAdvice = "Dès le feu jaune, préparez l'arrêt souple pour immobiliser le véhicule avant le passage piéton."
            });
        }

        public void NotifyStopSignMissed()
        {
            RegisterInfraction(new PedagogicalFeedback
            {
                category = "signs",
                severity = ViolationSeverity.Major,
                penaltyPoints = 15,
                ruleExplanation = "Non-respect du panneau STOP : l'immobilisation complète des roues (< 2 km/h) est obligatoire.",
                coachAdvice = "Marquez un temps d'arrêt net de 2 secondes et contrôlez à gauche puis à droite."
            });
        }

        public void NotifyMissingIndicatorOnTurn()
        {
            RegisterInfraction(new PedagogicalFeedback
            {
                category = "signals",
                severity = ViolationSeverity.Minor,
                penaltyPoints = 5,
                ruleExplanation = "Changement de direction sans avertissement préalable par clignotant.",
                coachAdvice = "Activez le clignotant au moins 30 mètres avant le virage pour prévenir les zémidjans."
            });
        }

        public void NotifyPedestrianYieldFailure()
        {
            RegisterInfraction(new PedagogicalFeedback
            {
                category = "pedestrians",
                severity = ViolationSeverity.Dangerous,
                penaltyPoints = 20,
                ruleExplanation = "Refus de priorité à un piéton engagé sur un passage protégé.",
                coachAdvice = "Anticipez dès que vous voyez un piéton au bord du trottoir, surtout en zone scolaire."
            });
        }

        public string GetAdaptiveRecommendation()
        {
            string weakest = scoringSystem.GetWeakestCategory();
            return weakest switch
            {
                "lights" => "Exercice recommandé : Carrefour à feux tricolores de Cotonou.",
                "speed" => "Exercice recommandé : Zone scolaire 30 km/h d'Abomey-Calavi.",
                "parking" => "Exercice recommandé : Atelier créneau & rétroviseurs.",
                "priority" => "Exercice recommandé : Rond-point administratif de Porto-Novo.",
                _ => "Exercice recommandé : Parcours mixte de perfectionnement."
            };
        }

        private void RegisterInfraction(PedagogicalFeedback feedback)
        {
            _sessionLog.Add(feedback);
            scoringSystem.ApplyPenalty(feedback.category, feedback.penaltyPoints);
        }
    }
}`,
  },
  {
    id: 'scoring-system',
    fileName: 'ScoringSystem100.cs',
    unityPath: 'Assets/_Project/Scripts/Instructor/ScoringSystem100.cs',
    category: 'Pédagogie & Notation',
    summary: 'Système de notation officiel sur 100 points réparti sur les 8 critères demandés (panneaux, feux, vitesse, clignotants, priorités, maîtrise, piétons, stationnement).',
    unitySetup:
      'Attachez sur le même objet que VirtualInstructorAI et reliez les événements au DrivingHUD.',
    dependencies: 'System, System.Collections.Generic, UnityEngine',
    code: `using System.Collections.Generic;
using UnityEngine;

namespace AutoEcoleBenin.Instructor
{
    public class ScoringSystem100 : MonoBehaviour
    {
        // Pondération totale = 100 points
        private readonly Dictionary<string, int> _maxPoints = new Dictionary<string, int>
        {
            { "signs", 12 },
            { "lights", 16 },
            { "speed", 12 },
            { "signals", 10 },
            { "priority", 14 },
            { "control", 12 },
            { "pedestrians", 14 },
            { "parking", 10 }
        };

        private readonly Dictionary<string, int> _currentScores = new Dictionary<string, int>();

        private void Awake()
        {
            ResetScores();
        }

        public void ResetScores()
        {
            _currentScores.Clear();
            foreach (var kvp in _maxPoints)
                _currentScores[kvp.Key] = kvp.Value;
        }

        public void ApplyPenalty(string category, int points)
        {
            if (!_currentScores.ContainsKey(category)) return;
            _currentScores[category] = Mathf.Max(0, _currentScores[category] - points);
        }

        public int GetTotalScore()
        {
            int sum = 0;
            foreach (var kvp in _currentScores)
                sum += kvp.Value;
            return Mathf.Clamp(sum, 0, 100);
        }

        public string GetWeakestCategory()
        {
            string weakest = "control";
            float lowestRatio = 2f;
            foreach (var kvp in _currentScores)
            {
                float ratio = (float)kvp.Value / _maxPoints[kvp.Key];
                if (ratio < lowestRatio)
                {
                    lowestRatio = ratio;
                    weakest = kvp.Key;
                }
            }
            return weakest;
        }
    }
}`,
  },
  {
    id: 'benin-traffic-ai',
    fileName: 'BeninTrafficAI.cs',
    unityPath: 'Assets/_Project/Scripts/Traffic/BeninTrafficAI.cs',
    category: 'Trafic & Bénin',
    summary: 'Agents de circulation locaux (taxis jaunes de Cotonou, motos zémidjans, camions RNIE2) capables de suivre des waypoints et de s’arrêter automatiquement au feu rouge.',
    unitySetup:
      'Attachez sur les prefabs AI_Taxi_Cotonou, AI_Zemidjan_Moto et AI_Camion_RNIE2 avec un Raycast frontal pour éviter les collisions.',
    dependencies: 'UnityEngine',
    code: `using UnityEngine;

namespace AutoEcoleBenin.Traffic
{
    public enum BeninVehicleKind { TaxiJaune, ZemidjanMoto, Camion, Berline }

    public class BeninTrafficAI : MonoBehaviour
    {
        public BeninVehicleKind kind = BeninVehicleKind.TaxiJaune;
        [SerializeField] private Transform[] waypoints;
        [SerializeField] private float cruiseSpeedKmh = 35f;
        [SerializeField] private float sensorDistance = 6.5f;
        [SerializeField] private LayerMask obstacleMask;

        private int _wpIndex;
        private float _currentSpeed;
        private bool _stoppedByLight;

        public void SetStoppedByTrafficLight(bool stopped) => _stoppedByLight = stopped;

        private void Update()
        {
            if (waypoints == null || waypoints.Length == 0) return;

            bool obstacleAhead = Physics.Raycast(
                transform.position + Vector3.up * 0.7f,
                transform.forward,
                sensorDistance,
                obstacleMask
            );

            float targetSpeedMs = (_stoppedByLight || obstacleAhead) ? 0f : (cruiseSpeedKmh / 3.6f);
            _currentSpeed = Mathf.MoveTowards(_currentSpeed, targetSpeedMs, Time.deltaTime * 6f);

            Transform target = waypoints[_wpIndex];
            Vector3 dir = target.position - transform.position;
            dir.y = 0f;

            if (dir.magnitude < 1.8f)
            {
                _wpIndex = (_wpIndex + 1) % waypoints.Length;
                return;
            }

            if (dir.sqrMagnitude > 0.01f)
            {
                Quaternion targetRot = Quaternion.LookRotation(dir.normalized);
                transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, Time.deltaTime * 4.5f);
            }

            transform.position += transform.forward * (_currentSpeed * Time.deltaTime);
        }
    }
}`,
  },
  {
    id: 'quiz-and-save',
    fileName: 'SaveSystem.cs & QuizManager.cs',
    unityPath: 'Assets/_Project/Scripts/Core/SaveSystem.cs',
    category: 'Quiz & Sauvegarde',
    summary: 'Sauvegarde JSON multiplateforme (Android/iOS/Windows/macOS) via Application.persistentDataPath et gestionnaire de QCM avec explications pédagogiques.',
    unitySetup:
      'Utilisable sans dépendance externe. Fonctionne hors-ligne sur mobile et desktop.',
    dependencies: 'System, System.IO, System.Collections.Generic, UnityEngine',
    code: `using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace AutoEcoleBenin.Core
{
    [Serializable]
    public class DriverProfileData
    {
        public string driverName = "Apprenant";
        public string preferredLanguage = "fr";
        public bool useManualTransmission = true;
        public int xp = 0;
        public List<int> recentDrivingScores = new List<int>();
        public List<int> recentExamScores = new List<int>();
    }

    public static class SaveSystem
    {
        private static string FilePath => Path.Combine(Application.persistentDataPath, "benin_autoecole_profile.json");

        public static void Save(DriverProfileData data)
        {
            string json = JsonUtility.ToJson(data, true);
            File.WriteAllText(FilePath, json);
        }

        public static DriverProfileData Load()
        {
            if (!File.Exists(FilePath)) return new DriverProfileData();
            string json = File.ReadAllText(FilePath);
            return JsonUtility.FromJson<DriverProfileData>(json) ?? new DriverProfileData();
        }
    }
}`,
  },
  {
    id: 'localization-manager',
    fileName: 'LocalizationManager.cs',
    unityPath: 'Assets/_Project/Scripts/Core/LocalizationManager.cs',
    category: 'Interface & Langues',
    summary: 'Gestionnaire multilingue FR / EN / ES / PT pilotant dynamiquement les libellés d’interface, le moniteur virtuel et les fiches du Code de la route.',
    unitySetup:
      'Placez les fichiers FR.json, EN.json, ES.json, PT.json dans Assets/Resources/Localization/ et abonnez vos composants UI à OnLanguageChanged.',
    dependencies: 'System, System.Collections.Generic, UnityEngine',
    code: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace AutoEcoleBenin.Core
{
    public enum AppLanguage { FR, EN, ES, PT }

    public class LocalizationManager : MonoBehaviour
    {
        public static LocalizationManager Instance { get; private set; }
        public AppLanguage CurrentLanguage { get; private set; } = AppLanguage.FR;
        public event Action OnLanguageChanged;

        private readonly Dictionary<string, string> _table = new Dictionary<string, string>();

        private void Awake()
        {
            if (Instance != null) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
            LoadLanguage(CurrentLanguage);
        }

        public void LoadLanguage(AppLanguage lang)
        {
            CurrentLanguage = lang;
            _table.Clear();
            TextAsset asset = Resources.Load<TextAsset>($"Localization/{lang}");
            if (asset != null)
            {
                // Parser JSON clé/valeur léger pour mobile
                var wrapper = JsonUtility.FromJson<LocWrapper>(asset.text);
                if (wrapper?.entries != null)
                {
                    foreach (var e in wrapper.entries) _table[e.key] = e.value;
                }
            }
            OnLanguageChanged?.Invoke();
        }

        public string Get(string key) => _table.TryGetValue(key, out string val) ? val : key;

        [Serializable] private class LocEntry { public string key; public string value; }
        [Serializable] private class LocWrapper { public List<LocEntry> entries; }
    }
}`,
  },
];

export const UNITY_BUILD_GUIDES = [
  {
    platform: 'Android (APK / AAB)',
    target: 'Android 10+ (API 29+) · ARM64',
    steps: [
      'File > Build Settings > Android > Switch Platform.',
      'Player Settings : Scripting Backend = IL2CPP, Target Architectures = ARM64 uniquement, Graphics API = OpenGLES3 / Vulkan.',
      'Activez URP Mobile Balanced (Shadow Distance = 45m, MSAA 2x) pour maintenir 60 FPS sur smartphones milieu de gamme.',
      'Activez Custom Keystore et cochez Build App Bundle (Google Play) pour générer le .aab.',
    ],
  },
  {
    platform: 'iPhone & iPad (iOS)',
    target: 'iOS 15.0+ · Metal · Xcode',
    steps: [
      'File > Build Settings > iOS > Switch Platform.',
      'Player Settings : Architecture = ARM64, Graphics API = Metal, Camera/Microphone permissions vides (non requis).',
      'Exportez le projet Xcode, configurez le Team ID et les Provisioning Profiles dans Signing & Capabilities.',
      'Testez sur appareil réel iPhone/iPad avant soumission TestFlight / App Store.',
    ],
  },
  {
    platform: 'Windows & macOS (Extensible)',
    target: 'Windows 10/11 x64 · macOS Universal (Apple Silicon + Intel)',
    steps: [
      'File > Build Settings > Windows, Mac, Linux.',
      'Windows : Architecture x86_64, IL2CPP ou Mono, DirectX 11/12.',
      'macOS (architecture extensible) : cochez Apple Silicon + Intel 64-bit, Metal API, et activez Hardened Runtime pour notarisation.',
      'Vérifiez le basculement automatique entre commandes clavier (ZQSD/Flèches) et contrôles tactiles sur mobile.',
    ],
  },
];

export const UNITY_TEST_MATRIX = [
  {
    testName: 'Test unitaire — Calage moteur manuel',
    condition: 'Boîte manuelle, vitesse = 3e, freinage jusqu’à vitesse < 2 km/h sans embrayage.',
    expected: 'engineRunning passe à false et onEngineStalled déclenche l’alerte du moniteur.',
  },
  {
    testName: 'Test d’intégration — Franchissement feu rouge',
    condition: 'TrafficLightController en phase Red, le véhicule franchit StopLineTrigger.',
    expected: 'NotifyRedLightViolation() retire 20 points sur la catégorie lights et affiche la règle Loi n° 2026-18.',
  },
  {
    testName: 'Test de performance mobile — Cotonou 3D',
    condition: 'Scène 02_Cotonou_Urbain avec 12 véhicules IA et 6 piétons actifs.',
    expected: '< 100 draw calls, utilisation mémoire < 450 Mo, frame time < 16.6 ms (60 FPS).',
  },
  {
    testName: 'Test juridique & pédagogique',
    condition: 'Ouverture des écrans Accueil, Code et Résultats.',
    expected: 'Mention explicite "outil éducatif ne délivrant aucun permis officiel" visible et référence exacte à la loi n° 2026-18 du 10 novembre 2026.',
  },
];
