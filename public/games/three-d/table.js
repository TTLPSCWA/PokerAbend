const directory = '/assets/3d/generated/';
const localAsset = /^\/(?:assets\/3d\/|games\/poker\/art\/)(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|png)$/;

const profiles = {
  high: {name:'high',pixelRatio:1.5,shadows:1024,environment:true,detail:true},
  medium: {name:'medium',pixelRatio:1.2,shadows:512,environment:false,detail:true},
  low: {name:'low',pixelRatio:1,shadows:256,environment:false,detail:false},
};
const graphicsProfile = value => Object.hasOwn(profiles,value) ? profiles[value] :
  matchMedia('(pointer: coarse)').matches ? profiles.low : profiles.medium;

class SceneFailure extends Error {}

async function assets(game, signal) {
  const response = await fetch('/assets/3d/manifest.json', {signal});
  if (!response.ok) throw new Error('3D manifest unavailable');
  const manifest = await response.json();
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.assets)) throw new Error('3D manifest version');
  return new Map(manifest.assets.filter(asset => asset.licenseStatus === 'approved' && asset.gameScope.includes(game))
    .map(asset => [asset.id, asset]));
}

function createPhysics(signal, reportFailure) {
  let next = 0;
  let worker;
  const waiting = new Map();
  function close(reason) {
    if (reason && !signal.aborted) reportFailure(reason);
    worker?.terminate();
    worker = null;
    for (const request of waiting.values()) {
      clearTimeout(request.timer);
      request.resolve(reason ? { error: reason } : null);
    }
    waiting.clear();
  }
  signal.addEventListener('abort', () => close(), {once:true});
  return (mode, indices) => {
    if (signal.aborted) return Promise.resolve(null);
    try {
      if (!worker) {
        worker = new Worker(directory + 'physics-worker.js');
        worker.onerror = () => close('physics-worker-load');
        worker.onmessage = ({data}) => {
          const request = waiting.get(data.id);
          if (!request) return;
          waiting.delete(data.id);
          clearTimeout(request.timer);
          if (data.error) {
            const error = data.error === 'physics-wasm' ? 'physics-wasm' : 'physics-simulation';
            reportFailure(error);
            request.resolve({error});
          } else request.resolve(data);
        };
      }
      const id = ++next;
      return new Promise(resolve => {
        waiting.set(id,{resolve,timer:setTimeout(() => close('physics-timeout'),4500)});
        worker.postMessage({id,mode,indices});
      });
    } catch {
      const error = 'physics-worker-start';
      close(error);
      return Promise.resolve({error});
    }
  };
}

export function createTableView({ game, active, sceneFactory, onStatus, onPick, composite = false }) {
  let slot, model, canvas, gl, renderer, lifetime, observer, stopObservingSize, engine, instrumentation;
  let lowBudgetSince = 0;
  let pointer, surface, presentation, nativeContext;
  let state = 'idle';
  let failure;
  let profile;
  let containers = [];
  let frameStarted = 0;
  let stats = {};
  let dirty = true;
  let previousCamera;
  let sampleStart = 0;
  let sampleFrames = 0;
  function syncDiagnostic() {
    if (!slot) return;
    slot.dataset.sceneState = state;
    if (profile) slot.dataset.sceneQuality = profile.name;
    if (failure) slot.dataset.sceneFailure = failure;
    else delete slot.dataset.sceneFailure;
  }
  function reportFailure(reason) {
    if (failure === reason) return;
    failure = reason;
    syncDiagnostic();
    // Only fixed reason codes. Never log exception details, URLs, or player state.
    console.warn('[3D]', game, reason);
  }
  function unavailable(reason) {
    reportFailure(reason);
    dispose('unavailable');
  }
  function updateStatus(value) {
    state = value;
    syncDiagnostic();
    onStatus(value, slot);
  }
  function release(cleanup) {
    try { cleanup(); }
    catch { console.warn('[3D]', game, 'resource-dispose'); }
  }
  function dispose(value = 'idle') {
    if (!lifetime && state === value) return;
    if (value === 'idle') failure = undefined;
    lifetime?.abort();
    lifetime = null;
    lowBudgetSince = sampleStart = sampleFrames = 0;
    dirty = true;
    previousCamera = undefined;
    stats = {};
    release(() => engine?.stopRenderLoop());
    release(() => instrumentation?.dispose());
    release(() => observer?.disconnect());
    release(() => stopObservingSize?.());
    release(() => renderer?.dispose?.());
    for (const container of containers.splice(0)) release(() => container.dispose());
    release(() => gl?.dispose());
    release(() => engine?.dispose());
    // The active lifetime owns this context, even when the Engine constructor fails.
    // The abort above removes our loss listener before this deliberate loss.
    release(() => {
      if (nativeContext && !nativeContext.isContextLost()) nativeContext.getExtension('WEBGL_lose_context')?.loseContext();
    });
    release(() => { if (surface) surface.width = surface.height = 0; });
    release(() => { if (canvas && canvas !== surface) canvas.width = canvas.height = 0; });
    release(() => canvas?.remove());
    instrumentation = observer = stopObservingSize = undefined;
    renderer = gl = engine = canvas = surface = presentation = pointer = nativeContext = undefined;
    updateStatus(value);
  }
  function resizeSurface() {
    if (!canvas?.clientWidth || !canvas.clientHeight) return;
    dirty = true;
    if (!presentation) { engine.resize(); return; }
    const scale = engine.getHardwareScalingLevel();
    if (engine.setSize(canvas.clientWidth / scale, canvas.clientHeight / scale)) {
      canvas.width = surface.width;
      canvas.height = surface.height;
    }
  }
  function renderFrame() {
    dirty = false;
    gl.render();
    if (presentation) presentation.drawImage(surface, 0, 0);
  }
  function measureFrame(frameMs) {
    const meshes = gl.getActiveMeshes();
    const triangles = meshes.data.slice(0,meshes.length).reduce((sum,mesh) => sum + mesh.getTotalIndices()/3,0);
    Object.assign(stats,{sceneMeshes:String(meshes.length),sceneDraws:String(instrumentation.drawCallsCounter.current),
      sceneTriangles:String(triangles | 0),frameMs});
    Object.assign(slot.dataset,stats);
  }
  function setLoop() {
    if (!engine || !renderer) return;
    engine.stopRenderLoop();
    sampleStart = sampleFrames = lowBudgetSince = 0;
    if (!document.hidden) engine.runRenderLoop(() => {
      if (!active() || !slot?.isConnected) { dispose(); return; }
      try {
        const now = performance.now();
        const animated = renderer.frame?.(now);
        const {alpha,beta,radius,target,inertialAlphaOffset,inertialBetaOffset,inertialRadiusOffset,
          inertialPanningX,inertialPanningY} = gl.activeCamera;
        const camera = [alpha,beta,radius,target.x,target.y,target.z];
        const movingCamera = inertialAlphaOffset || inertialBetaOffset || inertialRadiusOffset || inertialPanningX || inertialPanningY;
        const changed = !previousCamera || camera.some((value,index) => value !== previousCamera[index]);
        if (!dirty && !animated && !movingCamera && !changed && gl.isReady()) {
          sampleStart = sampleFrames = lowBudgetSince = 0;
          return;
        }
        previousCamera = camera;
        renderFrame();
        if (!sampleStart) {
          sampleStart = now;
          measureFrame('');
        } else if (now - sampleStart >= 900) {
          const frameMs = (now - sampleStart) / ++sampleFrames;
          const fps = 1000 / frameMs;
          measureFrame(frameMs.toFixed(1));
          if (now - frameStarted > 5000 && fps < 10) {
            lowBudgetSince ||= now;
            if (engine.getHardwareScalingLevel() < 1.35) { engine.setHardwareScalingLevel(1.35); resizeSurface(); }
            if (now - lowBudgetSince > 6000 && fps < 7) {unavailable('frame-rate');return;}
          } else lowBudgetSince = 0;
          sampleFrames = 0;
          sampleStart = now;
        } else sampleFrames++;
      } catch { unavailable('render-frame'); }
    });
  }
  async function start() {
    const current = lifetime = new AbortController();
    const { signal } = current;
    const valid = () => !signal.aborted && active() && slot?.isConnected;
    frameStarted = performance.now();
    updateStatus('loading');
    const timer = setTimeout(() => { if (lifetime === current) unavailable('startup-timeout'); }, 9500);
    signal.addEventListener('abort', () => clearTimeout(timer), {once:true});
    let phase = 'engine-module';
    try {
      const catalogueRequest = assets(game, signal).catch(() => { throw new SceneFailure('asset-manifest'); });
      const [B, catalogue] = await Promise.all([import(directory + 'engine.mjs'), catalogueRequest]);
      if (!valid()) { if (!signal.aborted) dispose(); return; }
      canvas = document.createElement('canvas');
      canvas.className = 'td-canvas';
      canvas.setAttribute('aria-hidden','true');
      // The scrollable dice tray needs a presentation canvas on WebKit. The same
      // Babylon frame is copied directly, with no readback or separate 2D artwork.
      surface = composite ? document.createElement('canvas') : canvas;
      phase = 'presentation-context';
      presentation = composite ? canvas.getContext('2d', { alpha:false }) : null;
      if (composite && !presentation) throw new Error('Canvas presentation unavailable');
      phase = 'webgl2-creation';
      nativeContext = surface.getContext('webgl2', {antialias:true, alpha:false});
      if (!nativeContext) { unavailable('webgl2-unavailable'); return; }
      surface.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        if (lifetime === current) unavailable('context-lost');
      }, {signal});
      phase = 'engine-init';
      slot.replaceChildren(canvas);
      const registeredEngines = B.Engine.Instances.length;
      try {
        // Ohne die Angabe stellt Babylon die Fläche mit tabindex=1 vor alles andere. Mit der Tastatur bedient man die Knöpfe daneben.
        engine = new B.Engine(nativeContext,true,{doNotHandleContextLost:true,canvasTabIndex:-1});
      } catch (error) {
        // Babylon registers the instance before finishing synchronous construction.
        engine = B.Engine.Instances[registeredEngines];
        throw error;
      }
      if (presentation) engine.inputElement = canvas;
      B.enableLocalImageBitmaps(engine);
      engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio || 1, profile.pixelRatio));
      gl = new B.Scene(engine);
      instrumentation = new B.SceneInstrumentation(gl);
      const physics = createPhysics(signal, reportFailure);
      const image = async id => {
        const asset = catalogue.get(id);
        if (asset?.kind !== 'texture' || !localAsset.test(asset.uri)) throw new SceneFailure('texture-reference');
        const image = new Image();
        const cancel = () => image.removeAttribute('src');
        signal.addEventListener('abort',cancel,{once:true});
        try {
          image.src = asset.uri;
          await image.decode();
          return image;
        } catch {
          throw new SceneFailure('texture-load');
        } finally { signal.removeEventListener('abort',cancel); }
      };
      const asset = (id, kind) => {
        const entry = catalogue.get(id);
        if (entry?.kind !== kind) throw new SceneFailure('asset-reference');
        return entry;
      };
      const scene = gl;
      async function modelAsset(id) {
        const item = asset(id,'model');
        try {
          const container = await B.loadLocalGlb(item.uri,scene,{signal,maxBytes:item.bytes});
          if (!valid()) { container.dispose(); throw new SceneFailure('model-load'); }
          containers.push(container);
          return container;
        } catch { throw new SceneFailure('model-load'); }
      }
      function loadTexture(create, code) {
        return new Promise((resolve,reject) => {
          signal.throwIfAborted();
          let texture;
          let done = false;
          function finish(error) {
            if (done) return;
            done = true;
            signal.removeEventListener('abort',fail);
            if (!error) { resolve(texture); return; }
            release(() => texture?.dispose());
            reject(error);
          }
          const fail = () => finish(new SceneFailure(code));
          signal.addEventListener('abort',fail,{once:true});
          try { texture = create(() => queueMicrotask(() => finish()),() => queueMicrotask(fail)); }
          catch (error) { finish(error); }
        });
      }
      function thumbnail(id,{scale=1,gamma=true}={}) {
        const item = asset(id,'texture');
        return loadTexture((onLoad,onError) => {
          const texture = new B.Texture(item.uri,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,onLoad,onError);
          texture.gammaSpace = gamma;
          texture.uScale = texture.vScale = scale;
          return texture;
        },'texture-load');
      }
      function environment(id) {
        const item = asset(id,'environment');
        return loadTexture((onLoad,onError) => new B.CubeTexture(item.uri,scene,{
          prefiltered:true,forcedExtension:'.env',onLoad,onError,
        }),'environment-load');
      }
      phase = 'scene-init';
      const built = await sceneFactory({B,scene,canvas,physics,image,asset,modelAsset,thumbnail,environment,profile,
        fail:reason => { if (lifetime === current) unavailable(reason); },low:profile.name==='low'});
      if (!valid()) { built.dispose?.(); if (!signal.aborted) dispose(); return; }
      renderer = built;
      stopObservingSize = window.Responsive.observe(canvas, () => {
        if (slot?.isConnected && engine) resizeSurface();
      });
      observer = new MutationObserver(() => { if (!active()) dispose(); });
      observer.observe(document.querySelector('#game-root'),{attributes:true,attributeFilter:['hidden']});
      const opts = {signal};
      window.addEventListener('pagehide', () => dispose(), opts);
      document.addEventListener('visibilitychange', setLoop, opts);
      canvas.addEventListener('pointerdown', event => {
        if (!onPick || !event.isPrimary || event.button !== 0) return;
        const rect = canvas.getBoundingClientRect();
        const hit = gl.pick(event.clientX - rect.left,event.clientY - rect.top,mesh => !!mesh.metadata?.pick);
        pointer = {id:event.pointerId,x:event.clientX,y:event.clientY,pick:hit?.hit ? hit.pickedMesh.metadata.pick : null};
      }, {...opts,capture:true});
      for (const event of ['pointerdown','pointermove','wheel']) canvas.addEventListener(event,() => { dirty = true; },opts);
      canvas.addEventListener('pointercancel', () => { pointer = null; }, opts);
      canvas.addEventListener('pointerup', event => {
        if (pointer?.id !== event.pointerId) return;
        const {x,y,pick} = pointer;
        pointer = null;
        if (pick !== null && Math.hypot(event.clientX - x,event.clientY - y) < 7) onPick(pick);
      }, opts);
      phase = 'first-frame';
      renderer.update(model);
      resizeSurface();
      renderFrame();
      measureFrame('');
      stats.sceneReadyMs = (performance.now() - frameStarted).toFixed(1);
      Object.assign(slot.dataset,stats);
      updateStatus('ready');
      setLoop();
    } catch (error) {
      if (!signal.aborted) unavailable(error instanceof SceneFailure ? error.message : phase);
    }
    finally { clearTimeout(timer); }
  }
  return {
    sync(currentSlot, nextModel, graphics = 'auto') {
      if (!currentSlot || !active()) { dispose(); return; }
      const selected = graphicsProfile(graphics);
      if (profile !== selected) {
        dispose();
        profile = selected;
      }
      slot = currentSlot;
      model = nextModel;
      syncDiagnostic();
      Object.assign(slot.dataset,stats);
      if (canvas && canvas.parentElement !== slot) {
        slot.replaceChildren(canvas);
        if (engine) resizeSurface();
      }
      if (state === 'ready') {
        try { if (renderer.update(model) !== false) dirty = true; } catch { unavailable('scene-update'); }
      } else if (state === 'idle') {
        void start();
      }
    },
    action(name) { renderer?.action?.(name); },
    dispose,
    get state() { return state; },
  };
}

export function cameraRig(B, scene, canvas, defaults, bounds) {
  const { alpha, beta, radius, target } = defaults;
  const camera = new B.ArcRotateCamera('view',alpha,beta,radius,new B.Vector3(...target),scene);
  scene.activeCamera = camera;
  camera.minZ = .12;
  camera.lowerBetaLimit = .19;
  camera.upperBetaLimit = Math.PI / 2.07;
  camera.lowerRadiusLimit = bounds.min;
  camera.upperRadiusLimit = bounds.max;
  camera.wheelDeltaPercentage = .035;
  camera.pinchDeltaPercentage = .012;
  camera.panningSensibility = 160;
  camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
  camera.attachControl(canvas,true);
  let travel;
  return {
    camera,
    go(to = defaults) {
      travel = {start:performance.now(),from:[camera.alpha,camera.beta,camera.radius,camera.target.clone()],to};
    },
    tick(now) {
      const moving = Boolean(travel);
      if (travel) {
        const {start,from,to} = travel;
        const progress = Math.min(1,(now - start) / 360);
        const step = progress * progress * (3 - 2 * progress);
        const difference = Math.atan2(Math.sin(to.alpha - from[0]),Math.cos(to.alpha - from[0]));
        // Setting the target rebuilds the orbit, so apply the interpolated angles and radius after it.
        camera.target = B.Vector3.Lerp(from[3],new B.Vector3(...to.target),step);
        camera.alpha = from[0] + difference * step;
        camera.beta = from[1] + (to.beta - from[1]) * step;
        camera.radius = from[2] + (to.radius - from[2]) * step;
        if (progress === 1) travel = null;
      }
      camera.target.x = Math.max(-bounds.x,Math.min(bounds.x,camera.target.x));
      camera.target.z = Math.max(-bounds.z,Math.min(bounds.z,camera.target.z));
      camera.target.y = Math.max(0,Math.min(1,camera.target.y));
      return moving;
    },
  };
}
