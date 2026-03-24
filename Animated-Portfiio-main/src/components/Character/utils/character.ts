import * as THREE from "three";
import { DRACOLoader, GLTF, GLTFLoader } from "three-stdlib";
import { setCharTimeline, setAllTimeline } from "../../utils/GsapScroll";
import { decryptFile } from "./decrypt";

const setCharacter = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
) => {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("/draco/");
  loader.setDRACOLoader(dracoLoader);

  const loadCharacter = () => {
    return new Promise<GLTF | null>((resolve, reject) => {
      decryptFile("/models/character.enc?v=2", "MyCharacter12")
        .then((encryptedBlob) => {
          const blobUrl = URL.createObjectURL(new Blob([encryptedBlob]));

          loader.load(
            blobUrl,
            (gltf) => {
              const character = gltf.scene;
              renderer.compileAsync(character, camera, scene)
                .then(() => {
                  character.traverse((child: THREE.Object3D) => {
                    const mesh = child as THREE.Mesh;

                    // Debug: Log all KEYS meshes
                    if (mesh.name.startsWith("KEYS")) {
                      console.log("KEYS mesh:", mesh.name, "isMesh:", mesh.isMesh, "hasMaterial:", !!mesh.material);
                    }

                    // Change clothing colors and skin tone
                    if (mesh.isMesh && mesh.material) {
                      // Blue shirt - KEYS meshes are the torso/body
                      if (mesh.name.startsWith("KEYS")) {
                        console.log("Coloring KEYS mesh BLUE:", mesh.name);
                        const newMat = (mesh.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
                        newMat.color = new THREE.Color("#1E90FF"); // Dodger blue
                        mesh.material = newMat;
                      } 
                      // White Indian skin tone for face and head parts
                      else if (
                        mesh.name.toLowerCase().includes("face") || 
                        mesh.name.toLowerCase().includes("head") || 
                        mesh.name.toLowerCase().includes("skin") ||
                        mesh.name.includes("Ear") ||
                        mesh.name.includes("Eyebrow") ||
                        mesh.name.includes("eye") ||
                        mesh.name.includes("Eye") ||
                        mesh.name.includes("jaw") ||
                        mesh.name.includes("Jaw") ||
                        mesh.name.includes("Nose") ||
                        mesh.name.includes("Mouth")
                      ) {
                        console.log("Coloring skin tone:", mesh.name);
                        const newMat = (mesh.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
                        newMat.color = new THREE.Color("#E8C4A0"); // White Indian skin tone
                        mesh.material = newMat;
                      }
                      // Black pants - any remaining darker meshes
                      else if (mesh.name.includes("Pant") || mesh.name.includes("pant")) {
                        console.log("Coloring pants BLACK:", mesh.name);
                        const newMat = (mesh.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
                        newMat.color = new THREE.Color("#000000"); // Black
                        mesh.material = newMat;
                      }
                    }

                    child.castShadow = true;
                    child.receiveShadow = true;
                    if (mesh.isMesh) {
                      mesh.frustumCulled = true;
                    }
                  });

                  // Safely adjust foot positions
                  const footR = character.getObjectByName("footR");
                  const footL = character.getObjectByName("footL");
                  if (footR) footR.position.y = 3.36;
                  if (footL) footL.position.y = 3.36;

                  // Set up timelines after character is loaded
                  setCharTimeline(character, camera);
                  setAllTimeline();

                  // Clean up blob URL and Draco loader
                  URL.revokeObjectURL(blobUrl);
                  dracoLoader.dispose();

                  resolve(gltf);
                })
                .catch((compileError) => {
                  console.error("Error compiling character:", compileError);
                  reject(compileError);
                });
            },
            undefined,
            (error) => {
              console.error("Error loading GLTF model:", error);
              reject(error);
            }
          );
        })
        .catch((decryptError) => {
          console.error("Error decrypting character file:", decryptError);
          reject(decryptError);
        });
    });
  };

  return { loadCharacter };
};

export default setCharacter;
