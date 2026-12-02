import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LIVERIES, SIMULATED_LOBBY_PLAYERS } from '../data/gameData';
import {
  AvatarConfig,
  CameraMode,
  EmoteId,
  GameSettings,
  PageId,
  ProjectedLobbyTag,
  RaceResult,
  RaceTelemetry,
} from '../types';
import { soundFX } from '../utils/sound';
import { RacingCarRig, createRacingCarRig } from './carModel';
import { HumanAvatarRig, createHumanAvatar3D } from './humanAvatar3D';
import { GARAGE_ORIGIN, LobbyGarageWorld, createLobbyGarageWorld } from './lobbyGarage';
import { TrackWorld, createTrackWorld } from './trackWorld';

interface RacerPhysics {
  id: string;
  isPlayer: boolean;
  rig: RacingCarRig;
  x: number;
  y: number;
  z: number;
  heading: number;
  slipAngle: number;
  drifting: boolean;
  speed: number;
  steerVisual: number;
  bodyRoll: number;
  boost: number;
  boosting: boolean;
  braking: boolean;
  trackIdx: number;
  lap: number;
  sectorMask: number;
  progressScore: number;
  finished: boolean;
  finishTimeMs: number | null;
  laneOffset: number;
  aiPace: number;
}

export interface EngineCallbacks {
  onReady: () => void;
  onTelemetry: (telemetry: RaceTelemetry) => void;
  onRaceFinish: (result: Omit<RaceResult, 'leveledUp'>) => void;
  onLobbyTags: (tags: ProjectedLobbyTag[]) => void;
  onLobbySelectSlot: (slotIndex: number) => void;
  onPauseChange: (paused: boolean) => void;
  onContextLost: (lost: boolean) => void;
}

const TOTAL_LAPS = 3;
const SKID_POOL_SIZE = 72;

// Pre-allocated scratch vectors (zero GC in render loop)
const _camDesired = new THREE.Vector3();
const _lookDesired = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _skidDummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class NeonRushEngine {
  private mountEl: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private track: TrackWorld;
  private garageWorld: LobbyGarageWorld;
  private playerCar: RacingCarRig;
  private aiCars: RacingCarRig[];
  private lobbyAvatars: HumanAvatarRig[];
  private raycaster = new THREE.Raycaster();

  // Drift Skid Mark Ring Buffer (InstancedMesh, zero allocations)
  private skidInst: THREE.InstancedMesh;
  private skidMat: THREE.MeshBasicMaterial;
  private skidHead = 0;
  private skidSpawnAccum = 0;

  private activePage: PageId = 'home';
  private settings: GameSettings;
  private cameraMode: CameraMode = 'chase';

  // Garage / Lobby Interactive Camera State
  private garageOrbitYaw = 0.35;
  private garageOrbitPitch = 0.14;
  private garageZoom = 1.0;
  private garageFocus: 'driver' | 'car' = 'driver';
  private garageWalkPreview = false;

  private lobbyOrbitYaw = 0.0;
  private lobbyOrbitPitch = 0.1;
  private lobbyZoom = 1.0;
  private lobbyFocusSlot: number | null = null;
  private lobbyReadyStates: boolean[] = [false, true, true, false, true];

  // Input state
  private keys: Record<string, boolean> = {};
  private touch = { left: false, right: false, gas: false, brake: false, boost: false };
  private uiModalOpen = false;

  // Race state
  private racers: RacerPhysics[] = [];
  private racePhase: 'idle' | 'countdown' | 'racing' | 'paused' | 'finished' = 'idle';
  private phaseBeforePause: 'countdown' | 'racing' = 'racing';
  private countdownElapsed = 0;
  private lastCountdownStep = -1;
  private raceElapsedMs = 0;
  private lapStartMs = 0;
  private playerBestLapMs: number | null = null;
  private lastHudPush = 0;
  private lastTagPush = 0;

  // Loop & lifecycle
  private clock = new THREE.Clock();
  private elapsedTotal = 0;
  private frameId = 0;
  private disposed = false;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private envRT: THREE.WebGLRenderTarget | null = null;

  constructor(
    mountEl: HTMLElement,
    initialAvatar: AvatarConfig,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.mountEl = mountEl;
    this.settings = initialSettings;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && initialSettings.graphicsMode === 'standard';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      mountEl.clientWidth || window.innerWidth,
      mountEl.clientHeight || window.innerHeight
    );
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    mountEl.appendChild(this.renderer.domElement);

    // Scene + Atmospheric Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070911');
    this.scene.fog = new THREE.FogExp2('#070911', 0.0022);

    // Studio IBL Reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Camera
    const aspect =
      (mountEl.clientWidth || window.innerWidth) /
      (mountEl.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.2, 900);

    // 3-Point Warm/Cool Lighting Rig
    const hemi = new THREE.HemisphereLight('#93c5fd', '#0f172a', 0.78);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight('#fff8ef', 1.9);
    this.keyLight.position.set(24, 38, 285);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 6;
    this.keyLight.shadow.camera.far = 240;
    const d = 46;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight('#8b5cf6', 1.0);
    rimLight.position.set(-70, 40, -65);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Track World & Dedicated 3D Racing Garage World
    this.track = createTrackWorld(maxAniso);
    this.scene.add(this.track.group);

    this.garageWorld = createLobbyGarageWorld(maxAniso);
    this.scene.add(this.garageWorld.group);

    // Pooled Drift Tire Skid Marks
    const skidGeo = new THREE.PlaneGeometry(0.38, 1.15);
    skidGeo.rotateX(-Math.PI / 2);
    this.skidMat = new THREE.MeshBasicMaterial({
      color: '#05070c',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.skidInst = new THREE.InstancedMesh(skidGeo, this.skidMat, SKID_POOL_SIZE);
    this.skidInst.frustumCulled = false;
    this.resetSkidMarks();
    this.scene.add(this.skidInst);

    // Player Car & 2 AI Opponent Cars
    const playerLivery =
      LIVERIES.find((l) => l.id === initialAvatar.liveryId) ?? LIVERIES[0];
    this.playerCar = createRacingCarRig(playerLivery);
    this.scene.add(this.playerCar.root);

    const aiLivery1 = LIVERIES.find((l) => l.id === 'titanium-stealth') ?? LIVERIES[0];
    const aiLivery2 = LIVERIES.find((l) => l.id === 'cyan-velocity') ?? LIVERIES[0];
    this.aiCars = [createRacingCarRig(aiLivery1), createRacingCarRig(aiLivery2)];
    for (const ai of this.aiCars) {
      this.scene.add(ai.root);
    }

    // 5 Anime-Styled 3D Characters (Slot 0 = Local Driver, Slots 1..4 = Simulated)
    this.lobbyAvatars = [
      createHumanAvatar3D(initialAvatar),
      ...SIMULATED_LOBBY_PLAYERS.map((p) => createHumanAvatar3D(p.avatar)),
    ];
    this.lobbyAvatars.forEach((av, idx) => {
      av.root.userData.slotIndex = idx;
      av.root.traverse((child) => {
        child.userData.slotIndex = idx;
      });
      this.scene.add(av.root);
    });

    this.positionGarageShowcase();
    _camLookCurrent.set(GARAGE_ORIGIN.x + 0.5, 1.05, GARAGE_ORIGIN.z - 2.6);
    this.camera.position.set(GARAGE_ORIGIN.x + 5.6, 2.25, GARAGE_ORIGIN.z + 5.8);
    this.camera.lookAt(_camLookCurrent);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.callbacks.onReady();
    this.startLoop();
  }

  private resetSkidMarks() {
    _skidDummy.position.set(0, -100, 0);
    _skidDummy.scale.set(0.001, 0.001, 0.001);
    _skidDummy.updateMatrix();
    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      this.skidInst.setMatrixAt(i, _skidDummy.matrix);
    }
    this.skidInst.instanceMatrix.needsUpdate = true;
    this.skidHead = 0;
  }

  private spawnSkidPair(car: RacerPhysics) {
    if (this.settings.graphicsMode === 'eco' || this.isSoftwareGl) return;
    const cosH = Math.cos(car.heading);
    const sinH = Math.sin(car.heading);
    // Rear wheel offsets in car space: (±0.98, 0.04, +1.44)
    for (const side of [-0.98, 0.98]) {
      const wx = car.x + side * cosH + 1.44 * sinH;
      const wz = car.z - side * sinH + 1.44 * cosH;
      _skidDummy.position.set(wx, car.y + 0.04, wz);
      _skidDummy.rotation.set(0, car.heading + car.slipAngle * 0.4, 0);
      _skidDummy.scale.set(1, 1, 1);
      _skidDummy.updateMatrix();
      this.skidInst.setMatrixAt(this.skidHead, _skidDummy.matrix);
      this.skidHead = (this.skidHead + 1) % SKID_POOL_SIZE;
    }
    this.skidInst.instanceMatrix.needsUpdate = true;
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.activePage !== 'race' || this.uiModalOpen) return;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    if (e.code === 'Escape' && !e.repeat) {
      this.togglePause();
      return;
    }
    if (this.racePhase === 'paused') return;

    if (e.code === 'KeyC' && !e.repeat) {
      this.cycleCameraMode();
      return;
    }
    if (e.code === 'KeyR' && !e.repeat) {
      this.restartRace();
      return;
    }
    this.keys[e.code] = true;
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.activePage === 'race') return;
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.activePage === 'lobby') {
      this.lobbyOrbitYaw = THREE.MathUtils.clamp(
        this.lobbyOrbitYaw - dx * 0.007,
        -0.95,
        0.95
      );
      this.lobbyOrbitPitch = THREE.MathUtils.clamp(
        this.lobbyOrbitPitch + dy * 0.004,
        -0.02,
        0.38
      );
    } else {
      this.garageOrbitYaw -= dx * 0.008;
      this.garageOrbitPitch = THREE.MathUtils.clamp(
        this.garageOrbitPitch + dy * 0.004,
        0.02,
        0.45
      );
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;

    // Detect clean click (not drag) in Lobby to select any of the 5 3D characters
    const moved = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
    if (moved < 6 && this.activePage === 'lobby') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(_ndc, this.camera);
      const hits = this.raycaster.intersectObjects(
        this.lobbyAvatars.map((a) => a.root),
        true
      );
      if (hits.length > 0) {
        const slotIdx = hits[0].object.userData.slotIndex;
        if (typeof slotIdx === 'number') {
          soundFX.playClick();
          this.setLobbyFocusSlot(slotIdx);
          this.callbacks.onLobbySelectSlot(slotIdx);
        }
      }
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.activePage === 'race') return;
    e.preventDefault();
    const delta = Math.sign(e.deltaY) * 0.09;
    if (this.activePage === 'lobby') {
      this.lobbyZoom = THREE.MathUtils.clamp(this.lobbyZoom + delta, 0.45, 1.55);
    } else {
      this.garageZoom = THREE.MathUtils.clamp(this.garageZoom + delta, 0.65, 1.5);
    }
  };

  public adjustLobbyZoom(delta: number) {
    this.lobbyZoom = THREE.MathUtils.clamp(this.lobbyZoom + delta, 0.45, 1.55);
  }

  public resetLobbyCamera() {
    this.lobbyFocusSlot = null;
    this.lobbyOrbitYaw = 0;
    this.lobbyOrbitPitch = 0.1;
    this.lobbyZoom = 1.0;
  }

  public setLobbyFocusSlot(slotIdx: number | null) {
    this.lobbyFocusSlot = slotIdx;
    if (slotIdx !== null) {
      this.lobbyOrbitYaw = 0;
      this.lobbyOrbitPitch = 0.08;
      this.lobbyZoom = 0.72;
    } else {
      this.lobbyZoom = 1.0;
    }
  }

  public triggerEmote(emote: EmoteId, slotIndex = 0) {
    this.lobbyAvatars[slotIndex]?.triggerEmote(emote);
  }

  public setUiModalOpen(open: boolean) {
    this.uiModalOpen = open;
  }

  public setTouchInput(
    key: 'left' | 'right' | 'gas' | 'brake' | 'boost',
    active: boolean
  ) {
    this.touch[key] = active;
  }

  public cycleCameraMode(): CameraMode {
    const order: CameraMode[] = ['chase', 'far', 'hood'];
    const idx = (order.indexOf(this.cameraMode) + 1) % order.length;
    this.cameraMode = order[idx];
    return this.cameraMode;
  }

  public setGarageFocus(focus: 'driver' | 'car') {
    this.garageFocus = focus;
  }

  public setGarageAngle(yaw: number) {
    this.garageOrbitYaw = yaw;
  }

  public adjustGarageZoom(delta: number) {
    this.garageZoom = THREE.MathUtils.clamp(this.garageZoom + delta, 0.65, 1.5);
  }

  public setGarageWalkPreview(active: boolean) {
    this.garageWalkPreview = active;
  }

  public updateAvatar(avatar: AvatarConfig) {
    this.lobbyAvatars[0]?.applyConfig(avatar);
    const livery = LIVERIES.find((l) => l.id === avatar.liveryId) ?? LIVERIES[0];
    this.playerCar.applyLivery(livery);
  }

  public updateSettings(settings: GameSettings) {
    this.settings = settings;
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && settings.graphicsMode === 'standard';
    if (settings.graphicsMode === 'eco') {
      this.resetSkidMarks();
    }
  }

  public setLobbyReadyStates(states: boolean[]) {
    this.lobbyReadyStates = states;
  }

  public togglePause(): boolean {
    if (this.activePage !== 'race') return false;
    if (this.racePhase === 'paused') {
      this.racePhase = this.phaseBeforePause;
      this.callbacks.onPauseChange(false);
      return false;
    }
    if (this.racePhase === 'countdown' || this.racePhase === 'racing') {
      this.phaseBeforePause = this.racePhase;
      this.racePhase = 'paused';
      this.keys = {};
      this.callbacks.onPauseChange(true);
      this.pushHudTelemetry('');
      return true;
    }
    return false;
  }

  public setPaused(paused: boolean) {
    if (this.activePage !== 'race') return;
    if (paused && (this.racePhase === 'countdown' || this.racePhase === 'racing')) {
      this.phaseBeforePause = this.racePhase;
      this.racePhase = 'paused';
      this.keys = {};
      this.callbacks.onPauseChange(true);
      this.pushHudTelemetry('');
    } else if (!paused && this.racePhase === 'paused') {
      this.racePhase = this.phaseBeforePause;
      this.callbacks.onPauseChange(false);
    }
  }

  public setPage(page: PageId) {
    const prev = this.activePage;
    this.activePage = page;
    this.keys = {};

    if (page === 'race' && prev !== 'race') {
      this.startRaceSession();
    } else if (page !== 'race') {
      this.racePhase = 'idle';
      this.callbacks.onPauseChange(false);
      if (page === 'lobby') {
        this.resetLobbyCamera();
      } else {
        this.garageWalkPreview = false;
      }
      this.positionGarageShowcase();
    }
  }

  private positionGarageShowcase() {
    const gx = GARAGE_ORIGIN.x;
    const gz = GARAGE_ORIGIN.z;

    this.garageWorld.group.visible = true;
    this.skidInst.visible = false;

    if (this.activePage === 'lobby') {
      // 3 Sleek Racing Cars Parked in Illuminated Garage Bays Behind the 5 Drivers
      this.playerCar.root.visible = true;
      this.playerCar.root.position.set(gx, 0, gz - 6.8);
      this.playerCar.root.rotation.set(0, -0.18, 0);
      this.playerCar.setBraking(false);
      this.playerCar.setBoosting(false, 0);
      this.playerCar.updateMotion(0, 0, 0);

      this.aiCars[0].root.visible = true;
      this.aiCars[0].root.position.set(gx - 7.4, 0, gz - 5.8);
      this.aiCars[0].root.rotation.set(0, 0.36, 0);

      this.aiCars[1].root.visible = true;
      this.aiCars[1].root.position.set(gx + 7.4, 0, gz - 5.8);
      this.aiCars[1].root.rotation.set(0, -0.36, 0);

      // All 5 Anime Characters Standing Together in V-Formation inside the Garage
      const formation = [
        { x: 0.0, z: 0.8, yaw: 0.0 },
        { x: -2.15, z: -0.45, yaw: 0.14 },
        { x: 2.15, z: -0.45, yaw: -0.14 },
        { x: -4.25, z: -1.65, yaw: 0.25 },
        { x: 4.25, z: -1.65, yaw: -0.25 },
      ];
      this.lobbyAvatars.forEach((av, idx) => {
        const f = formation[idx];
        av.root.visible = true;
        av.root.position.set(gx + f.x, 0, gz + f.z);
        av.root.rotation.set(0, f.yaw, 0);
      });
    } else {
      // Home / Garage / Shop / Profile Hero Turntable Stage
      this.playerCar.root.visible = true;
      this.playerCar.root.position.set(gx - 0.65, 0, gz - 3.5);
      this.playerCar.root.rotation.set(0, -0.48, 0);
      this.playerCar.setBraking(false);
      this.playerCar.setBoosting(false, 0);
      this.playerCar.updateMotion(0, 0, 0);

      // Park two rival cars cleanly in far flanking garage bays
      this.aiCars[0].root.visible = true;
      this.aiCars[0].root.position.set(gx - 8.2, 0, gz - 6.8);
      this.aiCars[0].root.rotation.set(0, 0.32, 0);

      this.aiCars[1].root.visible = true;
      this.aiCars[1].root.position.set(gx + 8.2, 0, gz - 6.8);
      this.aiCars[1].root.rotation.set(0, -0.32, 0);

      // Driver-01 stands heroically beside the player supercar
      this.lobbyAvatars[0].root.visible = true;
      this.lobbyAvatars[0].root.position.set(gx + 1.85, 0, gz - 1.5);
      this.lobbyAvatars[0].root.rotation.set(0, -0.22, 0);

      for (let i = 1; i < this.lobbyAvatars.length; i++) {
        this.lobbyAvatars[i].root.visible = false;
      }
    }
  }

  public restartRace() {
    if (this.activePage !== 'race') return;
    this.callbacks.onPauseChange(false);
    this.startRaceSession();
  }

  private startRaceSession() {
    this.garageWorld.group.visible = false;
    this.skidInst.visible = !this.isSoftwareGl && this.settings.graphicsMode === 'standard';
    this.resetSkidMarks();

    for (const av of this.lobbyAvatars) {
      av.root.visible = false;
    }

    const total = this.track.samples.length;
    const startIdx = (this.track.startIndex - 3 + total) % total;
    const spPlayer = this.track.samples[startIdx];
    const heading = Math.atan2(-spPlayer.tangent.x, -spPlayer.tangent.z);

    const playerPos = spPlayer.pos.clone().addScaledVector(spPlayer.right, -3.0);
    this.racers = [
      {
        id: 'player',
        isPlayer: true,
        rig: this.playerCar,
        x: playerPos.x,
        y: playerPos.y,
        z: playerPos.z,
        heading,
        slipAngle: 0,
        drifting: false,
        speed: 0,
        steerVisual: 0,
        bodyRoll: 0,
        boost: 100,
        boosting: false,
        braking: false,
        trackIdx: startIdx,
        lap: 1,
        sectorMask: 0,
        progressScore: 0,
        finished: false,
        finishTimeMs: null,
        laneOffset: -3.0,
        aiPace: 1,
      },
    ];

    if (this.settings.aiOpponentsEnabled) {
      const idx1 = (startIdx + 1) % total;
      const idx2 = (startIdx - 2 + total) % total;
      const s1 = this.track.samples[idx1];
      const s2 = this.track.samples[idx2];
      const p1 = s1.pos.clone().addScaledVector(s1.right, 3.2);
      const p2 = s2.pos.clone().addScaledVector(s2.right, -3.2);

      this.aiCars[0].root.visible = true;
      this.aiCars[1].root.visible = true;

      this.racers.push(
        {
          id: 'ai-1',
          isPlayer: false,
          rig: this.aiCars[0],
          x: p1.x,
          y: p1.y,
          z: p1.z,
          heading: Math.atan2(-s1.tangent.x, -s1.tangent.z),
          slipAngle: 0,
          drifting: false,
          speed: 0,
          steerVisual: 0,
          bodyRoll: 0,
          boost: 100,
          boosting: false,
          braking: false,
          trackIdx: idx1,
          lap: 1,
          sectorMask: 0,
          progressScore: 0,
          finished: false,
          finishTimeMs: null,
          laneOffset: 3.2,
          aiPace: 0.94,
        },
        {
          id: 'ai-2',
          isPlayer: false,
          rig: this.aiCars[1],
          x: p2.x,
          y: p2.y,
          z: p2.z,
          heading: Math.atan2(-s2.tangent.x, -s2.tangent.z),
          slipAngle: 0,
          drifting: false,
          speed: 0,
          steerVisual: 0,
          bodyRoll: 0,
          boost: 100,
          boosting: false,
          braking: false,
          trackIdx: idx2,
          lap: 1,
          sectorMask: 0,
          progressScore: 0,
          finished: false,
          finishTimeMs: null,
          laneOffset: -3.2,
          aiPace: 0.89,
        }
      );
    } else {
      this.aiCars[0].root.visible = false;
      this.aiCars[1].root.visible = false;
    }

    for (const r of this.racers) {
      r.rig.root.position.set(r.x, r.y, r.z);
      r.rig.root.rotation.set(0, r.heading, 0);
      r.rig.setBraking(false);
      r.rig.setBoosting(false, 0);
    }

    _forward.set(-Math.sin(heading), 0, -Math.cos(heading));
    this.camera.position
      .set(playerPos.x, playerPos.y + 3.1, playerPos.z)
      .addScaledVector(_forward, -8.2);
    _camLookCurrent
      .set(playerPos.x, playerPos.y + 1.2, playerPos.z)
      .addScaledVector(_forward, 6);
    this.camera.lookAt(_camLookCurrent);

    this.racePhase = 'countdown';
    this.phaseBeforePause = 'countdown';
    this.countdownElapsed = 0;
    this.lastCountdownStep = -1;
    this.raceElapsedMs = 0;
    this.lapStartMs = 0;
    this.playerBestLapMs = null;
    this.skidSpawnAccum = 0;
  }

  private startLoop() {
    this.clock.start();

    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsedTotal += dt;

      if (this.activePage === 'race') {
        this.stepRace(dt);
      } else {
        this.stepShowcase(dt);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepShowcase(dt: number) {
    const readyCount = this.lobbyReadyStates.filter(Boolean).length;
    this.garageWorld.update(
      this.elapsedTotal,
      readyCount,
      this.settings.graphicsMode === 'eco' || this.isSoftwareGl
    );

    // Animate visible anime characters
    this.lobbyAvatars.forEach((av, i) => {
      if (av.root.visible) {
        const walk = this.activePage === 'garage' && i === 0 && this.garageWalkPreview;
        av.updateIdle(this.elapsedTotal, i * 1.35, this.lobbyReadyStates[i] ?? false, walk);
      }
    });

    const carPos = this.playerCar.root.position;
    const driverPos = this.lobbyAvatars[0].root.position;
    const gx = GARAGE_ORIGIN.x;
    const gz = GARAGE_ORIGIN.z;

    if (this.activePage === 'home') {
      const orbitAngle = this.elapsedTotal * 0.14 + 0.48;
      const radius = 8.4;
      _camDesired.set(
        gx + Math.sin(orbitAngle) * radius,
        2.35 + Math.sin(this.elapsedTotal * 0.35) * 0.14,
        gz - 2.0 + Math.cos(orbitAngle) * radius
      );
      _lookDesired.set(gx + 0.35, 1.05, gz - 2.7);
    } else if (this.activePage === 'lobby') {
      if (this.lobbyFocusSlot !== null && this.lobbyAvatars[this.lobbyFocusSlot]) {
        const targetPos = this.lobbyAvatars[this.lobbyFocusSlot].root.position;
        const dist = 3.6 * this.lobbyZoom;
        const sinYaw = Math.sin(this.lobbyOrbitYaw);
        const cosYaw = Math.cos(this.lobbyOrbitYaw);
        _camDesired.set(
          targetPos.x + sinYaw * dist,
          1.42 + this.lobbyOrbitPitch * 2.2,
          targetPos.z + cosYaw * dist
        );
        _lookDesired.set(targetPos.x, 1.12, targetPos.z);
      } else {
        const dist = 10.6 * this.lobbyZoom;
        const sinYaw = Math.sin(this.lobbyOrbitYaw);
        const cosYaw = Math.cos(this.lobbyOrbitYaw);
        _camDesired.set(
          gx + sinYaw * dist,
          2.2 + this.lobbyOrbitPitch * 4.5,
          gz - 0.6 + cosYaw * dist
        );
        _lookDesired.set(gx, 1.38, gz - 2.2);
      }
    } else {
      const focusTarget = this.garageFocus === 'driver' ? driverPos : carPos;
      const baseDist = this.garageFocus === 'driver' ? 3.1 : 6.1;
      const dist = baseDist * this.garageZoom;
      const height = this.garageFocus === 'driver' ? 1.4 : 1.85;
      const targetY = this.garageFocus === 'driver' ? 1.12 : 0.85;

      const sinYaw = Math.sin(this.garageOrbitYaw);
      const cosYaw = Math.cos(this.garageOrbitYaw);

      _camDesired.set(
        focusTarget.x + sinYaw * dist,
        focusTarget.y + height + this.garageOrbitPitch * 2.4,
        focusTarget.z + cosYaw * dist
      );
      _lookDesired.set(focusTarget.x, focusTarget.y + targetY, focusTarget.z);

      if (this.activePage === 'shop' || this.activePage === 'profile') {
        const rightShift = this.garageFocus === 'driver' ? 0.95 : 1.75;
        _lookDesired.x += cosYaw * rightShift;
        _lookDesired.z -= sinYaw * rightShift;
      }
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 4.8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 4.8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 4.8, dt);

    _camLookCurrent.x = THREE.MathUtils.damp(_camLookCurrent.x, _lookDesired.x, 5.4, dt);
    _camLookCurrent.y = THREE.MathUtils.damp(_camLookCurrent.y, _lookDesired.y, 5.4, dt);
    _camLookCurrent.z = THREE.MathUtils.damp(_camLookCurrent.z, _lookDesired.z, 5.4, dt);

    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 50, 5, dt);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(_camLookCurrent);

    this.keyLight.position.set(gx + 16, 28, gz + 20);
    this.keyLight.target.position.set(gx, 0, gz - 2);
    this.keyLight.target.updateMatrixWorld();

    if (this.activePage === 'lobby' && this.elapsedTotal - this.lastTagPush > 0.033) {
      this.lastTagPush = this.elapsedTotal;
      const w = this.mountEl.clientWidth || window.innerWidth;
      const h = this.mountEl.clientHeight || window.innerHeight;
      const tags: ProjectedLobbyTag[] = this.lobbyAvatars.map((av, idx) => {
        _projVec.copy(av.root.position).add(new THREE.Vector3(0, 2.02, 0));
        _projVec.project(this.camera);
        const visible = _projVec.z < 1;
        return {
          slotIndex: idx + 1,
          x: (_projVec.x * 0.5 + 0.5) * w,
          y: (-_projVec.y * 0.5 + 0.5) * h,
          visible,
        };
      });
      this.callbacks.onLobbyTags(tags);
    }
  }

  private stepRace(dt: number) {
    const samples = this.track.samples;
    const totalSamples = samples.length;

    if (this.racePhase === 'paused') {
      // Freeze physics & timers cleanly when paused
      return;
    }

    let countdownText = '';
    if (this.racePhase === 'countdown') {
      this.countdownElapsed += dt;
      if (this.countdownElapsed < 0.8) {
        countdownText = '3';
        if (this.lastCountdownStep !== 3) {
          this.lastCountdownStep = 3;
          soundFX.playCountdown(false);
        }
      } else if (this.countdownElapsed < 1.6) {
        countdownText = '2';
        if (this.lastCountdownStep !== 2) {
          this.lastCountdownStep = 2;
          soundFX.playCountdown(false);
        }
      } else if (this.countdownElapsed < 2.4) {
        countdownText = '1';
        if (this.lastCountdownStep !== 1) {
          this.lastCountdownStep = 1;
          soundFX.playCountdown(false);
        }
      } else {
        countdownText = 'GO';
        this.racePhase = 'racing';
        soundFX.playCountdown(true);
      }
    } else if (this.racePhase === 'racing') {
      if (this.raceElapsedMs < 750) countdownText = 'GO';
      this.raceElapsedMs += dt * 1000;
    }

    if (this.racePhase === 'racing' || this.racePhase === 'finished') {
      for (const car of this.racers) {
        if (car.finished) {
          car.speed *= Math.pow(0.96, dt * 60);
          car.slipAngle = THREE.MathUtils.damp(car.slipAngle, 0, 8, dt);
          car.drifting = false;
          car.boosting = false;
          car.braking = false;
        } else if (car.isPlayer) {
          const gas =
            this.keys['KeyW'] || this.keys['ArrowUp'] || this.touch.gas ? 1 : 0;
          const brake =
            this.keys['KeyS'] || this.keys['ArrowDown'] || this.touch.brake ? 1 : 0;
          const left =
            this.keys['KeyA'] || this.keys['ArrowLeft'] || this.touch.left ? 1 : 0;
          const right =
            this.keys['KeyD'] || this.keys['ArrowRight'] || this.touch.right ? 1 : 0;
          const boostBtn =
            this.keys['ShiftLeft'] ||
            this.keys['ShiftRight'] ||
            this.keys['Space'] ||
            this.touch.boost;

          car.boosting = Boolean(boostBtn && car.boost > 5 && gas > 0);
          if (car.boosting) {
            car.boost = Math.max(0, car.boost - 32 * dt);
          } else {
            const driftBonus = car.drifting ? 9 : 0;
            car.boost = Math.min(100, car.boost + (14 + driftBonus) * dt);
          }

          const maxFwd = car.boosting ? 69 : 54;
          const accel = car.boosting ? 46 : 31;

          if (gas) {
            car.speed += accel * dt;
            car.braking = false;
          } else if (brake) {
            if (car.speed > 2) {
              car.speed -= 45 * dt;
              car.braking = true;
            } else {
              car.speed -= 20 * dt;
              car.braking = true;
            }
          } else {
            car.speed *= Math.pow(0.986, dt * 60);
            car.braking = false;
          }

          car.speed = THREE.MathUtils.clamp(car.speed, -16, maxFwd);

          const steerInput = left - right;
          car.steerVisual = THREE.MathUtils.damp(
            car.steerVisual,
            steerInput * 0.42,
            11,
            dt
          );
          const speedFactor = Math.min(1, Math.abs(car.speed) / 14);
          const turnSpeed =
            2.15 * this.settings.steeringSensitivity * (0.28 + 0.72 * speedFactor);
          const dirSign = car.speed >= -0.5 ? 1 : -1;
          car.heading += steerInput * turnSpeed * dirSign * dt;

          // Controlled Drift Slip Angle
          const isHighSpeedTurn = Math.abs(steerInput) > 0.1 && car.speed > 26;
          const targetSlip = isHighSpeedTurn
            ? steerInput * (brake ? 0.34 : 0.22) * Math.min(1, (car.speed - 20) / 30)
            : 0;
          car.slipAngle = THREE.MathUtils.damp(car.slipAngle, targetSlip, 6.5, dt);
          car.drifting = Math.abs(car.slipAngle) > 0.11 && car.speed > 24;

          if (car.drifting) {
            this.skidSpawnAccum += dt;
            if (this.skidSpawnAccum >= 0.045) {
              this.skidSpawnAccum = 0;
              this.spawnSkidPair(car);
            }
          }

          const targetRoll = -steerInput * speedFactor * (car.drifting ? 0.075 : 0.055);
          car.bodyRoll = THREE.MathUtils.damp(car.bodyRoll, targetRoll, 9, dt);
        } else {
          // Simulated AI racer steering cleanly along spline
          const lookIdx = (car.trackIdx + 8) % totalSamples;
          const targetSp = samples[lookIdx];
          const tx = targetSp.pos.x + targetSp.right.x * car.laneOffset;
          const tz = targetSp.pos.z + targetSp.right.z * car.laneOffset;

          const desiredHeading = Math.atan2(-(tx - car.x), -(tz - car.z));
          const diff = normalizeAngle(desiredHeading - car.heading);
          const steerAmt = THREE.MathUtils.clamp(diff * 2.2, -1, 1);
          car.steerVisual = THREE.MathUtils.damp(car.steerVisual, steerAmt * 0.38, 10, dt);
          car.heading += steerAmt * 2.35 * dt;

          const cornerSlow = Math.max(0.58, 1 - targetSp.curvature * 1.15);
          const targetSpeed = 51 * car.aiPace * cornerSlow;
          if (car.speed < targetSpeed) {
            car.speed += 25 * dt;
            car.braking = false;
          } else {
            car.speed -= 28 * dt;
            car.braking = true;
          }
          car.bodyRoll = THREE.MathUtils.damp(car.bodyRoll, -steerAmt * 0.04, 8, dt);
        }

        // Advance world position using heading minus slight drift slip vector
        const travelHeading = car.heading - car.slipAngle * 0.48;
        _forward.set(-Math.sin(travelHeading), 0, -Math.cos(travelHeading));
        car.x += _forward.x * car.speed * dt;
        car.z += _forward.z * car.speed * dt;

        // Track collision + ground elevation clamping
        const nearest = this.track.findNearestIndex(car.x, car.z, car.trackIdx);
        const prevIdx = car.trackIdx;
        car.trackIdx = nearest.idx;
        const sp = samples[nearest.idx];

        car.y = THREE.MathUtils.damp(car.y, sp.pos.y, 16, dt);

        // Smooth Guardrail Wall Sliding (gradual deflection instead of hard bounce)
        const maxOffset = this.track.halfWidth - 1.35;
        if (nearest.dist > maxOffset) {
          const dx = car.x - sp.pos.x;
          const dz = car.z - sp.pos.z;
          const scale = maxOffset / (nearest.dist || 1);
          car.x = sp.pos.x + dx * scale;
          car.z = sp.pos.z + dz * scale;
          car.speed *= 0.94;
          const roadHeading = Math.atan2(-sp.tangent.x, -sp.tangent.z);
          const hDiff = normalizeAngle(roadHeading - car.heading);
          car.heading += hDiff * Math.min(1, dt * 5.5);
        }

        // Sector & Lap progression
        const relNorm =
          ((car.trackIdx - this.track.startIndex + totalSamples) % totalSamples) /
          totalSamples;
        if (relNorm >= 0.2 && relNorm < 0.48) car.sectorMask |= 1;
        if (relNorm >= 0.48 && relNorm < 0.74 && (car.sectorMask & 1))
          car.sectorMask |= 2;
        if (relNorm >= 0.74 && relNorm < 0.96 && (car.sectorMask & 2))
          car.sectorMask |= 4;

        const prevRel =
          ((prevIdx - this.track.startIndex + totalSamples) % totalSamples) /
          totalSamples;
        const crossedStart = prevRel > 0.85 && relNorm < 0.15 && (car.sectorMask & 7) === 7;

        if (crossedStart) {
          car.sectorMask = 0;
          if (car.isPlayer) {
            const lapTime = this.raceElapsedMs - this.lapStartMs;
            this.lapStartMs = this.raceElapsedMs;
            if (this.playerBestLapMs === null || lapTime < this.playerBestLapMs) {
              this.playerBestLapMs = lapTime;
            }
          }

          if (car.lap >= TOTAL_LAPS) {
            car.finished = true;
            car.finishTimeMs = this.raceElapsedMs;

            if (car.isPlayer && this.racePhase !== 'finished') {
              this.racePhase = 'finished';
              const finishedAhead = this.racers.filter(
                (r) =>
                  !r.isPlayer &&
                  r.finished &&
                  (r.finishTimeMs ?? Infinity) <= (car.finishTimeMs ?? 0)
              ).length;
              const placement = finishedAhead + 1;
              const totalRacers = this.racers.length;
              const coinsEarned =
                totalRacers === 1 ? 90 : placement === 1 ? 150 : placement === 2 ? 100 : 75;
              const pointsEarned =
                totalRacers === 1 ? 80 : placement === 1 ? 140 : placement === 2 ? 95 : 60;
              const xpEarned =
                totalRacers === 1 ? 75 : placement === 1 ? 120 : placement === 2 ? 85 : 55;

              soundFX.playFinish(placement === 1);
              this.callbacks.onRaceFinish({
                placement,
                totalRacers,
                totalTimeMs: car.finishTimeMs ?? this.raceElapsedMs,
                bestLapMs: this.playerBestLapMs ?? car.finishTimeMs ?? this.raceElapsedMs,
                coinsEarned,
                pointsEarned,
                xpEarned,
              });
            }
          } else {
            car.lap += 1;
            if (car.isPlayer) soundFX.playLap();
          }
        }

        const lapFrac =
          ((car.trackIdx - this.track.startIndex + totalSamples) % totalSamples) /
          totalSamples;
        car.progressScore = car.lap + lapFrac;

        // Visual Transform (include visual yaw kick from drift slip)
        car.rig.root.position.set(car.x, car.y, car.z);
        car.rig.root.rotation.set(0, car.heading + car.slipAngle * 0.55, car.bodyRoll);
        car.rig.setBraking(car.braking);
        car.rig.setBoosting(car.boosting, this.elapsedTotal);
        car.rig.updateMotion(car.speed, car.steerVisual - car.slipAngle * 0.4, dt);
      }

      // Gentle car-to-car separation
      for (let i = 0; i < this.racers.length; i++) {
        for (let j = i + 1; j < this.racers.length; j++) {
          const a = this.racers[i];
          const b = this.racers[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.001 && dist < 2.8) {
            const push = (2.8 - dist) * 0.5;
            const nx = dx / dist;
            const nz = dz / dist;
            a.x -= nx * push;
            a.z -= nz * push;
            b.x += nx * push;
            b.z += nz * push;
          }
        }
      }
    }

    // Smooth Zero-Jitter Third-Person Chase / Far / Hood Camera
    const player = this.racers[0];
    if (player) {
      _forward.set(-Math.sin(player.heading), 0, -Math.cos(player.heading));
      const speedNorm = Math.min(1, Math.abs(player.speed) / 60);

      if (this.cameraMode === 'hood') {
        _camDesired
          .set(player.x, player.y + 1.45, player.z)
          .addScaledVector(_forward, 0.55);
        _lookDesired
          .set(player.x, player.y + 1.25, player.z)
          .addScaledVector(_forward, 22);
      } else {
        const backDist = this.cameraMode === 'far' ? 11.2 : 7.6 + speedNorm * 1.4;
        const height = this.cameraMode === 'far' ? 4.35 : 2.9 + speedNorm * 0.35;
        _camDesired
          .set(player.x, player.y + height, player.z)
          .addScaledVector(_forward, -backDist);
        _lookDesired
          .set(player.x, player.y + 1.15, player.z)
          .addScaledVector(_forward, 10);
      }

      const camStiff = this.cameraMode === 'hood' ? 28 : 8.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, camStiff, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, camStiff, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, camStiff, dt);

      _camLookCurrent.x = THREE.MathUtils.damp(_camLookCurrent.x, _lookDesired.x, 12, dt);
      _camLookCurrent.y = THREE.MathUtils.damp(_camLookCurrent.y, _lookDesired.y, 12, dt);
      _camLookCurrent.z = THREE.MathUtils.damp(_camLookCurrent.z, _lookDesired.z, 12, dt);

      const targetFov = player.boosting ? 74 : 58 + speedNorm * 11;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(_camLookCurrent);

      this.keyLight.position.set(player.x + 35, player.y + 55, player.z + 35);
      this.keyLight.target.position.set(player.x, player.y, player.z);
      this.keyLight.target.updateMatrixWorld();

      if (this.elapsedTotal - this.lastHudPush > 0.05) {
        this.lastHudPush = this.elapsedTotal;
        this.pushHudTelemetry(countdownText);
      }
    }
  }

  private pushHudTelemetry(countdownText: string) {
    const player = this.racers[0];
    if (!player) return;
    const totalSamples = this.track.samples.length;
    const sorted = [...this.racers].sort((a, b) => b.progressScore - a.progressScore);
    const position = sorted.findIndex((r) => r.isPlayer) + 1;
    const speedKmh = Math.round(Math.abs(player.speed) * 4.2);
    const gear = Math.min(6, Math.max(1, Math.ceil((speedKmh + 1) / 42)));
    const rpmPct = Math.min(100, Math.round(((speedKmh % 42) / 42) * 75 + 22));
    const relNorm =
      ((player.trackIdx - this.track.startIndex + totalSamples) % totalSamples) /
      totalSamples;

    this.callbacks.onTelemetry({
      countdownText,
      raceStarted: this.racePhase === 'racing' || this.racePhase === 'finished',
      paused: this.racePhase === 'paused',
      drifting: player.drifting,
      lap: player.lap,
      totalLaps: TOTAL_LAPS,
      position,
      totalRacers: this.racers.length,
      speedKmh,
      gear,
      rpmPct,
      boost: Math.round(player.boost),
      elapsedMs: this.raceElapsedMs,
      currentLapMs: this.raceElapsedMs - this.lapStartMs,
      bestLapMs: this.playerBestLapMs,
      sectorPct: Math.round(relNorm * 100),
      minimapCars: this.racers.map((r) => ({
        id: r.id,
        x: r.x,
        z: r.z,
        angle: r.heading,
        isPlayer: r.isPlayer,
      })),
    });
  }

  public getMinimapPoints() {
    return this.track.minimapPoints;
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.track.dispose();
    this.garageWorld.dispose();
    this.playerCar.dispose();
    for (const ai of this.aiCars) ai.dispose();
    for (const av of this.lobbyAvatars) av.dispose();
    this.skidInst.geometry.dispose();
    this.skidMat.dispose();
    if (this.envRT) this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }
}
