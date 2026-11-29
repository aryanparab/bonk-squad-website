import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export default function PlayerScene({ robot, reducedMotion }) {
  const host = useRef(null),
    mode = useRef(robot);
  useEffect(() => {
    mode.current = robot;
  }, [robot]);
  useEffect(() => {
    const element = host.current;
    let renderer,
      frame,
      observer,
      disposed = false,
      visible = true;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      element.classList.add("fallback");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 1.2, 8.2);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.AmbientLight(0xb5c6ff, 2));
    [
      [0xeff4ff, 40, [-3, 4, 4]],
      [0x315fff, 65, [3, 2, -2]],
      [0xffffff, 12, [0, -3, 3]],
    ].forEach(([color, intensity, pos]) => {
      const light = new THREE.PointLight(color, intensity);
      light.position.set(...pos);
      scene.add(light);
    });
    const group = new THREE.Group();
    scene.add(group);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x1747f5,
      metalness: 0.58,
      roughness: 0.23,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    });
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 64, 40),
      material,
    );
    group.add(ball);
    const robotGroup = new THREE.Group();
    group.add(robotGroup);
    const capsule = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.63, 1.25, 16, 40),
      material,
    );
    robotGroup.add(capsule);
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.26, 1.38),
      material,
    );
    marker.position.set(0, 0.31, 1.06);
    robotGroup.add(marker);
    // Use the primitive shapes, proportions and material color from the Unity player prefab.
    fetch(`${import.meta.env.BASE_URL}assets/player.json`)
      .then((r) => r.json())
      .then((data) => {
        if (!disposed) material.color.setRGB(...data.Ball.color);
      })
      .catch(() => {});
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.012, 8, 128),
      new THREE.MeshBasicMaterial({
        color: 0x7394ff,
        transparent: true,
        opacity: 0.5,
      }),
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = -1.6;
    scene.add(ring);
    const pointer = { x: 0, y: 0 };
    const move = (e) => {
      const rect = element.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width - 0.5;
      pointer.y = (e.clientY - rect.top) / rect.height - 0.5;
    };
    element.addEventListener("pointermove", move);
    const resize = () => {
      const { width, height } = element.getBoundingClientRect();
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    resize();
    let transition = mode.current ? 1 : 0,
      last = 0;
    const animate = (time) => {
      frame = requestAnimationFrame(animate);
      if (!visible) return;
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      transition = THREE.MathUtils.damp(
        transition,
        mode.current ? 1 : 0,
        9,
        dt,
      );
      ball.scale.setScalar(Math.max(0.001, 1 - transition));
      robotGroup.scale.setScalar(Math.max(0.001, transition));
      ball.visible = transition < 0.999;
      robotGroup.visible = transition > 0.001;
      group.position.y = reducedMotion ? 0 : Math.sin(time * 0.0012) * 0.13;
      group.rotation.y = THREE.MathUtils.damp(
        group.rotation.y,
        -0.5 + pointer.x * 0.45,
        3,
        dt,
      );
      group.rotation.z = THREE.MathUtils.damp(
        group.rotation.z,
        -0.16 + pointer.y * 0.14,
        3,
        dt,
      );
      ball.rotation.z = reducedMotion ? 0 : time * 0.00015;
      renderer.render(scene, camera);
    };
    observer = new IntersectionObserver(
      ([entry]) => (visible = entry.isIntersecting),
    );
    observer.observe(element);
    frame = requestAnimationFrame(animate);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      element.removeEventListener("pointermove", move);
      scene.traverse((obj) => {
        obj.geometry?.dispose();
      });
      material.dispose();
      ring.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reducedMotion]);
  return (
    <div
      ref={host}
      className="player-canvas"
      role="img"
      aria-label={
        robot ? "Bonk Squad blue robot form" : "Bonk Squad blue ball form"
      }
    />
  );
}
