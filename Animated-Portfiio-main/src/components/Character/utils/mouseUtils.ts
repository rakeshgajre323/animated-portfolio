import * as THREE from "three";

export const handleMouseMove = (
  event: MouseEvent,
  setMousePosition: (x: number, y: number) => void
) => {
  const mouseX = (event.clientX / window.innerWidth) * 2 - 1;
  const mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
  setMousePosition(mouseX, mouseY);
};

export const handleTouchMove = (
  event: TouchEvent,
  setMousePosition: (x: number, y: number) => void
) => {
  const mouseX = (event.touches[0].clientX / window.innerWidth) * 2 - 1;
  const mouseY = -(event.touches[0].clientY / window.innerHeight) * 2 + 1;
  setMousePosition(mouseX, mouseY);
};

export const handleTouchEnd = (
  setMousePosition: (
    x: number,
    y: number,
    interpolationX: number,
    interpolationY: number
  ) => void
) => {
  setTimeout(() => {
    setMousePosition(0, 0, 0.03, 0.03);
    setTimeout(() => {
      setMousePosition(0, 0, 0.1, 0.2);
    }, 1000);
  }, 2000);
};

export const handleHeadRotation = (
  headBone: THREE.Object3D,
  mouseX: number,
  mouseY: number,
  interpolationX: number,
  interpolationY: number,
  lerp: (x: number, y: number, t: number) => number
) => {
  if (!headBone) return;

  // Clamp mouse values to prevent extreme rotations and NaN issues
  const clampedMouseX = Math.max(-1, Math.min(1, mouseX || 0));
  const clampedMouseY = Math.max(-1, Math.min(1, mouseY || 0));

  // Validate interpolation values
  const safeInterpolationX = Math.max(0.01, Math.min(1, interpolationX || 0.1));
  const safeInterpolationY = Math.max(0.01, Math.min(1, interpolationY || 0.2));

  if (window.scrollY < 200) {
    const maxRotation = Math.PI / 6; // 30 degrees max
    const targetYRotation = clampedMouseX * maxRotation;
    const targetXRotation = -clampedMouseY * maxRotation * 0.5;

    // Smooth interpolation with bounds checking
    headBone.rotation.y = lerp(headBone.rotation.y, targetYRotation, safeInterpolationY);

    // Constrain X rotation to prevent unnatural head positions
    const constrainedXRotation = Math.max(-maxRotation * 0.8, Math.min(maxRotation * 0.6, targetXRotation));
    headBone.rotation.x = lerp(headBone.rotation.x, constrainedXRotation, safeInterpolationX);
  } else {
    if (window.innerWidth > 1024) {
      // Return to neutral position when scrolled
      headBone.rotation.x = lerp(headBone.rotation.x, -0.4, 0.03);
      headBone.rotation.y = lerp(headBone.rotation.y, -0.3, 0.03);
    }
  }
};
