export const TOTAL_SEC = 4.0;

export function applyTimeline(t, world, camera, post) {
  post.dof.maxCoc = 0.0;
  camera.position.set(3.8, 3.0, 5.2);
  camera.lookAt(0, 1.25, 0);
  if (world.innerCore) {
    world.innerCore.position.x = 0.15 + 0.15 * Math.sin(t * 3.0);
  }
}
