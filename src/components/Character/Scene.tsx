import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import setCharacter from "./utils/character";
import setLighting from "./utils/lighting";
import { useLoading } from "../../context/LoadingProvider";
import handleResize from "./utils/resizeUtils";
import {
  handleMouseMove,
  handleTouchEnd,
  handleHeadRotation,
  handleTouchMove,
} from "./utils/mouseUtils";
import setAnimations from "./utils/animationUtils";
import { setProgress } from "../Loading";
import { throttle } from "../utils/throttle";

const Scene = () => {
  const canvasDiv = useRef<HTMLDivElement | null>(null);
  const hoverDivRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(new THREE.Scene());
  const { setLoading } = useLoading();

  const [character, setChar] = useState<THREE.Object3D | null>(null);
  useEffect(() => {
    if (canvasDiv.current) {
      const rect = canvasDiv.current.getBoundingClientRect();
      const container = { width: rect.width, height: rect.height };
      const aspect = container.width / container.height;
      const scene = sceneRef.current;

      const dpr = Math.min(window.devicePixelRatio, 2);
      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: dpr <= 1,
        powerPreference: "high-performance",
        precision: "lowp", // Use lower precision for better performance
        stencil: false,    // Disable stencil buffer if not needed
        depth: true,       // Keep depth buffer for 3D rendering
      });
      renderer.setSize(container.width, container.height);
      renderer.setPixelRatio(dpr);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1;
      
      // Enable WebGL extensions for better performance
      if (renderer.extensions.has("WEBGL_compressed_texture_s3tc")) {
        renderer.extensions.get("WEBGL_compressed_texture_s3tc");
      }
      
      canvasDiv.current.appendChild(renderer.domElement);

      const camera = new THREE.PerspectiveCamera(14.5, aspect, 0.1, 1000);
      camera.position.z = 10;
      camera.position.set(0, 13.1, 24.7);
      camera.zoom = 1.1;
      camera.updateProjectionMatrix();

      let headBone: THREE.Object3D | null = null;
      let screenLight: THREE.Object3D | null = null;
      let mixer: THREE.AnimationMixer;

      const clock = new THREE.Clock();

      const light = setLighting(scene);
      const progress = setProgress((value) => setLoading(value));
      const { loadCharacter } = setCharacter(renderer, scene, camera);

      loadCharacter().then((gltf) => {
        try {
          if (gltf && gltf.scene) {
            const animations = setAnimations(gltf);
            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
            hoverDivRef.current && animations.hover(gltf, hoverDivRef.current);
            mixer = animations.mixer;
            const character = gltf.scene;
            setChar(character);
            scene.add(character);

            // Safely get bone references with fallbacks
            headBone = character.getObjectByName("spine006") || 
                      character.getObjectByName("Head") || 
                      character.getObjectByName("head") || null;

            screenLight = character.getObjectByName("screenlight") || 
                         character.getObjectByName("ScreenLight") || null;
            if (!headBone) {
              console.warn("Head bone (spine006/Head/head) not found in character model - rotation disabled");
            }
            if (!screenLight) {
              console.warn("Screen light not found in character model - lighting effects disabled");
            }

            progress.loaded().then(() => {
              setTimeout(() => {
                try {
                  light.turnOnLights();
                  animations.startIntro();
                } catch (animationError) {
                  console.error("Error starting animations:", animationError);
                }
              }, 2500);
            });

            // Set up resize handler with error handling
            const handleResizeEvent = () => {
              try {
                handleResize(renderer, camera, canvasDiv, character);
              } catch (resizeError) {
                console.error("Error during resize:", resizeError);
              }
            };
            window.addEventListener("resize", handleResizeEvent);
          } else {
            console.error("Failed to load character model - gltf.scene is null");
            progress.loaded(); // Still complete loading even if character fails
          }
        } catch (error) {
          console.error("Error initializing character:", error);
          progress.loaded(); // Complete loading on error
        }
      }).catch((error) => {
        console.error("Error loading character:", error);
        progress.loaded(); // Complete loading on error
      });

      let mouse = { x: 0, y: 0 },
        interpolation = { x: 0.1, y: 0.2 };

      const onMouseMove = (event: MouseEvent) => {
        handleMouseMove(event, (x, y) => (mouse = { x, y }));
      };
      
      // Throttle mousemove to 60ms (~16 updates/sec max) to reduce CPU load
      const throttledMouseMove = throttle(onMouseMove, 60);
      
      let debounce: number | undefined;
      const onTouchStart = (event: TouchEvent) => {
        const element = event.target as HTMLElement;
        debounce = setTimeout(() => {
          element?.addEventListener("touchmove", (e: TouchEvent) =>
            handleTouchMove(e, (x, y) => (mouse = { x, y }))
          );
        }, 200);
      };

      const onTouchEnd = () => {
        handleTouchEnd((x, y, interpolationX, interpolationY) => {
          mouse = { x, y };
          interpolation = { x: interpolationX, y: interpolationY };
        });
      };

      document.addEventListener("mousemove", throttledMouseMove);
      const landingDiv = document.getElementById("landingDiv");
      if (landingDiv) {
        landingDiv.addEventListener("touchstart", onTouchStart);
        landingDiv.addEventListener("touchend", onTouchEnd);
      }
      
      // Track last lighting update to avoid excessive GPU-CPU stalls
      let lastLightingUpdate = 0;
      let lastFrameTime = 0;
      const targetFPS = 60;
      const frameInterval = 1000 / targetFPS;

      const animate = (currentTime: number) => {
        requestAnimationFrame(animate);

        // Throttle to target FPS to prevent excessive rendering
        if (currentTime - lastFrameTime < frameInterval) {
          return;
        }
        lastFrameTime = currentTime;

        if (headBone) {
          handleHeadRotation(
            headBone,
            mouse.x,
            mouse.y,
            interpolation.x,
            interpolation.y,
            THREE.MathUtils.lerp
          );

          // Only update lighting if enough time has passed (~100ms = 10 updates/sec)
          const now = Date.now();
          if (now - lastLightingUpdate > 100) {
            // Skip lighting update if screenLight opacity is very low (< 0.1)
            if (screenLight && (screenLight as THREE.Mesh).material && ((screenLight as THREE.Mesh).material as THREE.Material).opacity > 0.1) {
              light.setPointLight(screenLight);
              lastLightingUpdate = now;
            }
          }
        }

        // Safely update mixer if it exists
        if (mixer) {
          const delta = clock.getDelta();
          // Clamp delta to prevent large jumps after tab switches
          const clampedDelta = Math.min(delta, 1/30); // Max 30fps equivalent
          mixer.update(clampedDelta);
        }

        renderer.render(scene, camera);
      };
      animate(0);
      return () => {
        clearTimeout(debounce);
        scene.clear();
        renderer.dispose();
        window.removeEventListener("resize", () =>
          handleResize(renderer, camera, canvasDiv, character!)
        );
        if (canvasDiv.current) {
          canvasDiv.current.removeChild(renderer.domElement);
        }
        if (landingDiv) {
          document.removeEventListener("mousemove", throttledMouseMove);
          landingDiv.removeEventListener("touchstart", onTouchStart);
          landingDiv.removeEventListener("touchend", onTouchEnd);
        }
      };
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="character-container">
        <div className="character-model" ref={canvasDiv}>
          <div className="character-rim"></div>
          <div className="character-hover" ref={hoverDivRef}></div>
        </div>
      </div>
    </>
  );
};

export default Scene;
