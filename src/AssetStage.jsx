import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  clockTime,
  ricochetAt,
  dizzinessFrame,
  dashFrame,
  healthFrame,
} from "./motionTimeline.js";
import { useReducedMotion } from "motion/react";

const modelRequests = new Map();
function loadModel(name) {
  if (!modelRequests.has(name)) {
    modelRequests.set(
      name,
      fetch(`${import.meta.env.BASE_URL}assets/models/${name}.json`)
        .then((response) => {
          if (!response.ok) throw new Error(`Unable to load ${name}`);
          return response.json();
        })
        .catch((error) => {
          modelRequests.delete(name);
          throw error;
        }),
    );
  }
  return modelRequests.get(name);
}

function createModel(data, height = 1.8, centered = false) {
  const root = new THREE.Group();
  for (const part of data.parts) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(part.vertices, 3),
    );
    geometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(part.normals, 3),
    );
    geometry.setIndex(part.indices);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(
        ...part.color.slice(0, 3),
        THREE.SRGBColorSpace,
      ),
      metalness: part.metallic,
      roughness: Math.max(0.22, 1 - part.smoothness),
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = part.name;
    root.add(mesh);
  }
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = height / Math.max(size.y, size.x * 0.65, 0.1);
  for (const mesh of root.children) {
    mesh.position.set(
      -center.x,
      centered ? -center.y : -bounds.min.y,
      -center.z,
    );
  }
  root.scale.setScalar(scale);
  return root;
}

function makeRing(color, radius = 0.6) {
  const geometry = new THREE.RingGeometry(radius * 0.93, radius, 64);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  return ring;
}

const mainModels = {
  ball: "Ball",
  robot: "Robot",
  dizziness: "Ball",
  dash: "Ball",
  health: "Ball",
};

export default function AssetStage({ scenario, clock, className = "", label }) {
  const host = useRef(null);
  const controls = useRef({ clock });
  const reducedMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    controls.current = { clock };
  }, [clock]);

  useEffect(() => {
    const element = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const laneScene = ["ball", "dizziness", "dash", "health"].includes(
      scenario,
    );
    const camera = laneScene
      ? new THREE.OrthographicCamera(-4, 4, 3, -3, 0.1, 50)
      : new THREE.PerspectiveCamera(39, 1, 0.1, 50);
    camera.position.set(5.5, 5, 8.5);
    if (["ball", "robot", "dizziness"].includes(scenario))
      camera.position.set(3.7, 4.1, 6.8);
    if (["dash", "health"].includes(scenario)) camera.position.set(0, 4.2, 8.6);
    if (laneScene) camera.position.set(0, 5.5, 8.5);
    camera.lookAt(0, laneScene ? 0.15 : 0.7, 0);
    scene.add(new THREE.HemisphereLight(0xe6eeff, 0x20222c, 3));
    const key = new THREE.DirectionalLight(0xffffff, 3.5);
    key.position.set(-3, 7, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7a9bff, 2);
    rim.position.set(3, 2, -4);
    scene.add(rim);
    const grid = new THREE.GridHelper(12, 18, 0x33416d, 0x1a2238);
    grid.material.transparent = true;
    grid.material.opacity = 0.32;
    scene.add(grid);
    const pulse = makeRing(0x7c96ff, 0.8);
    scene.add(pulse);

    let disposed = false;
    let visible = false;
    let frame;
    let elapsed = 0;
    let last = 0;
    let model, robotModel, projectile, target, cage, trail, pickup;
    const trailHistory = [];
    let previousPosition = null;
    let targetScale = 1;
    const stars = [];
    if (scenario === "dizziness") {
      for (let i = 0; i < 3; i++) {
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.12, 0),
          new THREE.MeshBasicMaterial({ color: 0xffd37b }),
        );
        star.visible = false;
        scene.add(star);
        stars.push(star);
      }
    }
    const extras = [];
    const rings = [];
    const burstGeometry = new THREE.BufferGeometry();
    const burstPositions = new Float32Array(26 * 3);
    burstGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(burstPositions, 3),
    );
    const burst = new THREE.Points(
      burstGeometry,
      new THREE.PointsMaterial({
        color: 0xff7041,
        size: 0.1,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(burst);
    if (["ball", "dizziness"].includes(scenario)) {
      const bounds = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(6.7, 0.25, 3.6)),
        new THREE.LineBasicMaterial({
          color: 0x536895,
          transparent: true,
          opacity: 0.65,
        }),
      );
      bounds.position.y = 0.1;
      scene.add(bounds);
    }
    const names = [
      mainModels[scenario] || scenario,
      ["dash", "health", "ball", "dizziness"].includes(scenario)
        ? "Minion"
        : "Ball",
    ];
    if (scenario === "dizziness") names.push("Robot");
    if (scenario === "Spawner") names.push("Minion");
    if (scenario === "MineLayer") names.push("Mine");
    if (scenario === "health") names.push("HealthPickup");

    Promise.all(names.map(loadModel))
      .then((data) => {
        if (disposed) return;
        model = createModel(
          data[0],
          ["ball", "dash", "dizziness", "health"].includes(scenario)
            ? 0.85
            : 2.1,
          ["ball", "dash", "dizziness", "health"].includes(scenario),
        );
        scene.add(model);
        model.rotation.y = -0.4;
        if (scenario === "dash") {
          const reticle = makeRing(0xff6555, 0.65);
          reticle.position.x = 2.4;
          scene.add(reticle);
          rings.push(reticle);
        }
        if (scenario === "dizziness") {
          robotModel = createModel(data[2], 1.8);
          robotModel.rotation.y = -0.4;
          scene.add(robotModel);
        }
        if (
          [
            "Mortar",
            "NetShooter",
            "dash",
            "ball",
            "dizziness",
            "health",
          ].includes(scenario)
        ) {
          target = createModel(data[1], 0.55);
          target.position.set(2.9, 0, -0.1);
          targetScale = target.scale.x;
          scene.add(target);
        }
        if (["ball", "dizziness"].includes(scenario)) {
          const position = ricochetAt(0.65);
          target.position.set(position.x, 0, position.z);
        }
        if (scenario === "health") {
          pickup = createModel(data[2], 0.65);
          pickup.position.set(1, 0.1, 0);
          scene.add(pickup);
          projectile = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 12, 8),
            new THREE.MeshBasicMaterial({ color: 0xff653f }),
          );
          scene.add(projectile);
        }
        if (scenario === "Mortar") {
          projectile = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 16, 12),
            new THREE.MeshStandardMaterial({
              color: 0xff6233,
              emissive: 0xff3211,
              emissiveIntensity: 1.6,
            }),
          );
          scene.add(projectile);
          const ring = makeRing(0xff6338, 1.1);
          ring.position.x = 2.9;
          scene.add(ring);
          rings.push(ring);
        }
        if (scenario === "NetShooter") {
          cage = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
            new THREE.LineBasicMaterial({ color: 0x77eeff }),
          );
          scene.add(cage);
        }
        if (scenario === "Spawner" || scenario === "MineLayer") {
          for (let index = 0; index < 3; index++) {
            const extra = createModel(
              data[2],
              scenario === "Spawner" ? 0.65 : 0.25,
            );
            scene.add(extra);
            extras.push(extra);
            const ring = makeRing(
              scenario === "Spawner" ? 0xe14a9a : 0xff5231,
              0.6,
            );
            scene.add(ring);
            rings.push(ring);
          }
        }
        // A tapered ribbon stays legible across browsers where GL lines are only one pixel wide.
        const geometry = new THREE.BufferGeometry();
        const trailPositions = new Float32Array(40 * 6);
        const trailColors = new Float32Array(40 * 6);
        const trailIndices = [];
        for (let i = 0; i < 40; i++) {
          const strength = 1 - i / 40;
          for (let side = 0; side < 2; side++) {
            const offset = i * 6 + side * 3;
            trailColors[offset] = strength;
            trailColors[offset + 1] = 0.12 * strength;
            trailColors[offset + 2] = 0.05 * strength;
          }
          if (i < 39)
            trailIndices.push(
              i * 2,
              i * 2 + 1,
              i * 2 + 2,
              i * 2 + 1,
              i * 2 + 3,
              i * 2 + 2,
            );
        }
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(trailPositions, 3),
        );
        geometry.setAttribute(
          "color",
          new THREE.BufferAttribute(trailColors, 3),
        );
        geometry.setIndex(trailIndices);
        trail = new THREE.Mesh(
          geometry,
          new THREE.MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        trail.frustumCulled = false;
        scene.add(trail);
        setFailed(false);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });

    function update(time) {
      frame = requestAnimationFrame(update);
      if (!visible || document.hidden) {
        last = time;
        return;
      }
      const delta = Math.min((time - last) / 1000, 0.05);
      last = time;
      if (!reducedMotion) elapsed += delta;
      if (!model) return;
      const storyTime = controls.current.clock
        ? clockTime(controls.current.clock, time)
        : elapsed;
      const cycle = elapsed % 5;
      pulse.scale.setScalar(1 + Math.sin(elapsed * 2) * 0.09);
      pulse.position.x = model.position.x;
      pulse.position.z = model.position.z;
      if (scenario === "ball") {
        const position = ricochetAt(storyTime);
        model.position.set(position.x, 0.465, position.z);
        const before = ricochetAt(Math.max(0, storyTime - delta));
        const roll = new THREE.Vector3(
          position.z - before.z,
          0,
          before.x - position.x,
        );
        const distance = roll.length();
        if (distance > 0.0001)
          model.rotateOnWorldAxis(roll.normalize(), distance / 0.425);
        const bonk = storyTime % 4;
        target.visible = bonk < 0.65 || bonk > 1.55;
        const targetPosition = ricochetAt(Math.floor(storyTime / 4) * 4 + 0.65);
        target.position.set(targetPosition.x, 0, targetPosition.z);
        pulse.scale.setScalar(1 + position.impact * 1.7);
        pulse.material.color.set(position.impact > 0.2 ? 0xff653c : 0x7591ff);
      } else if (scenario === "robot") {
        const phase = elapsed % 8;
        const speed = 1.2;
        let x = -1.2,
          z = -0.7,
          yaw = 0;
        if (phase < 2) {
          x += phase * speed;
          yaw = Math.PI / 2;
        } else if (phase < 4) {
          x = 1.2;
          z += (phase - 2) * 0.7;
        } else if (phase < 6) {
          x = 1.2 - (phase - 4) * speed;
          z = 0.7;
          yaw = -Math.PI / 2;
        } else {
          z = 0.7 - (phase - 6) * 0.7;
          yaw = Math.PI;
        }
        model.position.set(x, 0, z);
        model.rotation.y = yaw;
      } else if (scenario === "dizziness") {
        const state = dizzinessFrame(storyTime);
        const position = ricochetAt(state.motionTime);
        model.visible = !state.recovering;
        robotModel.visible = state.recovering;
        model.position.set(position.x, 0.465, position.z);
        model.rotation.z = -state.motionTime * 6;
        robotModel.position.set(position.x, 0, position.z);
        stars.forEach((star, index) => {
          const angle = elapsed * 4 + (index * Math.PI * 2) / 3;
          star.visible = state.stopped;
          star.position.set(
            position.x + Math.cos(angle) * 0.7,
            1.2,
            position.z + Math.sin(angle) * 0.4,
          );
          star.rotation.y = elapsed * 2;
        });
        const bonkTime = state.motionTime % 1.1;
        const nextBonk = Math.floor(state.motionTime / 1.1) * 1.1 + 0.65;
        const targetPosition = ricochetAt(nextBonk);
        target.position.set(targetPosition.x, 0, targetPosition.z);
        target.visible = !state.stopped && !state.recovering && bonkTime < 0.65;
        pulse.scale.setScalar(state.stopped ? 1.3 : 1 + position.impact);
        pulse.material.color.set(
          state.recovering ? 0x8af5aa : state.stopped ? 0xffbd66 : 0xff6338,
        );
      } else if (scenario === "dash") {
        const state = dashFrame(storyTime);
        model.position.set(state.x, 0.465, 0);
        model.rotation.z = -state.x / 0.425;
        model.visible = state.playerVisible;
        pulse.visible = state.playerVisible;
        const reticle = rings[0];
        reticle.visible = state.targetVisible;
        reticle.scale.setScalar(1 + Math.sin(storyTime * 5) * 0.08);
        target.position.x = 2.4;
        target.visible = state.targetVisible;
        target.scale.setScalar(targetScale);
        pulse.scale.setScalar(state.hit ? 1 + (state.phase - 1.1) * 3 : 1);
        pulse.material.color.set(state.hit ? 0xff7542 : 0x668aff);
      } else if (scenario === "health") {
        const state = healthFrame(storyTime);
        model.position.set(state.playerX, 0.465, 0);
        model.rotation.z = -state.playerX * 3;
        target.position.set(state.targetX, 0, 0);
        target.visible = state.targetVisible;
        pickup.position.x = state.pickupX;
        pickup.visible = state.phase >= 3.7 && state.phase < 5;
        pickup.rotation.y = storyTime * 2;
        const incoming = Math.max(0, Math.min(1, (state.phase - 2.4) / 0.6));
        projectile.visible = state.phase >= 2.4 && state.phase < 3.05;
        projectile.position.set(
          state.damageX,
          0.25 + (1 - incoming) * 0.7,
          -2.2 * (1 - incoming),
        );
        pulse.material.color.set(
          state.hit ? 0xff3e4f : state.healed ? 0x82ffad : 0x668aff,
        );
        pulse.scale.setScalar(
          state.hit || state.healed || state.bonked ? 1.8 : 1,
        );
      } else if (scenario === "Mortar") {
        const flight = Math.min(1, cycle / 2.2);
        projectile.visible = cycle < 2.2;
        projectile.position.set(
          -0.3 + 3.2 * flight,
          1.5 + Math.sin(flight * Math.PI) * 2.2 - flight * 1.3,
          0,
        );
        rings[0].scale.setScalar(
          cycle > 2.2 ? 1 + (cycle - 2.2) * 1.8 : 0.8 + flight * 0.2,
        );
        rings[0].material.opacity =
          cycle > 2.2 ? Math.max(0, 1 - (cycle - 2.2) * 1.4) : 0.65;
        model.rotation.z = cycle < 0.2 ? -0.09 : 0;
      } else if (scenario === "Spawner") {
        extras.forEach((extra, index) => {
          const growth = Math.max(
            0,
            Math.min(1, (cycle - index * 0.8 - 0.5) * 3),
          );
          const angle = index * 2.1 + 0.2;
          extra.visible = growth > 0;
          extra.position.set(
            Math.cos(angle) * (1.5 + growth * 0.8),
            0,
            Math.sin(angle) * (1.5 + growth * 0.8),
          );
          extra.scale.setScalar(0.38 * growth);
          rings[index].position.set(extra.position.x, 0.02, extra.position.z);
          rings[index].material.opacity = growth > 0 && growth < 1 ? 0.9 : 0.15;
        });
      } else if (scenario === "MineLayer") {
        model.position.x = Math.sin(elapsed * 0.8) * 1.5;
        model.rotation.y =
          Math.cos(elapsed * 0.8) > 0 ? Math.PI / 2 : -Math.PI / 2;
        extras.forEach((extra, index) => {
          const age = (elapsed + index * 1.5) % 5;
          extra.position.set(index * 1.6 - 1.6, 0, 0.8);
          extra.visible = age < 3.4;
          rings[index].position.set(extra.position.x, 0.03, 0.8);
          rings[index].scale.setScalar(age < 3.4 ? 1 : 1 + (age - 3.4) * 2);
          rings[index].material.opacity =
            age < 1.5
              ? 0.25
              : age < 3.4
                ? 0.8
                : Math.max(0, 1 - (age - 3.4) * 1.3);
        });
      } else if (scenario === "NetShooter") {
        const shot = Math.min(1, cycle / 1.6);
        cage.position.set(shot * 2.9, 0.55, 0);
        cage.scale.setScalar(shot === 1 ? 1.25 : 0.6);
        cage.visible = cycle < 3;
        cage.rotation.y = cycle * 0.4;
        target.position.x =
          cycle < 1.6 || cycle > 3 ? 2.9 + Math.sin(elapsed * 3) * 0.3 : 2.9;
      } else if (scenario === "Runner") {
        const phase = (elapsed % 7) / 7;
        const angle = elapsed * (1.6 + phase * 2.5);
        model.position.set(Math.sin(angle) * 2.2, 0, Math.cos(angle) * 0.95);
        model.rotation.y = -angle + Math.PI / 2;
      } else if (scenario === "Minion") {
        model.position.x = Math.sin(elapsed * 1.4) * 1.7;
        model.rotation.y =
          Math.cos(elapsed * 1.4) > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      if (scenario === "Mortar" || scenario === "MineLayer") {
        let burstAge = -1;
        let burstX = 2.9;
        let burstZ = 0;
        if (scenario === "Mortar" && cycle >= 2.2 && cycle < 3.2)
          burstAge = cycle - 2.2;
        if (scenario === "MineLayer") {
          for (let index = 0; index < 3; index++) {
            const age = (elapsed + index * 1.5) % 5;
            if (age >= 3.4 && age < 4.4) {
              burstAge = age - 3.4;
              burstX = index * 1.6 - 1.6;
              burstZ = 0.8;
            }
          }
        }
        burst.material.opacity = burstAge < 0 ? 0 : 1 - burstAge;
        if (burstAge >= 0) {
          for (let index = 0; index < 26; index++) {
            const angle = index * 2.399;
            const radius = burstAge * (1.5 + (index % 4) * 0.25);
            burstPositions[index * 3] = burstX + Math.cos(angle) * radius;
            burstPositions[index * 3 + 1] =
              0.15 + Math.sin(burstAge * Math.PI) * ((index % 3) + 0.5);
            burstPositions[index * 3 + 2] = burstZ + Math.sin(angle) * radius;
          }
          burst.geometry.attributes.position.needsUpdate = true;
        }
      }
      if (
        trail &&
        ["ball", "Runner", "dash", "dizziness", "health"].includes(scenario)
      ) {
        const position = new THREE.Vector3(
          model.position.x,
          0.22,
          model.position.z,
        );
        if (
          !model.visible ||
          (previousPosition && previousPosition.distanceTo(position) > 1.5)
        )
          trailHistory.length = 0;
        trail.visible = model.visible;
        trailHistory.unshift(position);
        if (trailHistory.length > 40) trailHistory.pop();
        previousPosition = position;
        const positions = trail.geometry.attributes.position.array;
        for (let i = 0; i < 40; i++) {
          const point = trailHistory[Math.min(i, trailHistory.length - 1)];
          const next = trailHistory[Math.min(i + 1, trailHistory.length - 1)];
          const dx = point.x - next.x;
          const dz = point.z - next.z;
          const length = Math.hypot(dx, dz) || 1;
          const width = 0.18 * (1 - i / 40);
          for (let side = 0; side < 2; side++) {
            const sign = side === 0 ? -1 : 1;
            const offset = i * 6 + side * 3;
            positions[offset] = point.x + (dz / length) * width * sign;
            positions[offset + 1] = point.y;
            positions[offset + 2] = point.z - (dx / length) * width * sign;
          }
        }
        trail.geometry.attributes.position.needsUpdate = true;
      }
      pulse.position.x = model.position.x;
      pulse.position.z = model.position.z;
      renderer.render(scene, camera);
    }
    const resizeObserver = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      if (laneScene) {
        const halfWidth = ["ball", "dizziness"].includes(scenario) ? 3.9 : 3.75;
        const halfHeight = Math.max(1.65, halfWidth / camera.aspect);
        camera.left = -halfHeight * camera.aspect;
        camera.right = halfHeight * camera.aspect;
        camera.top = halfHeight;
        camera.bottom = -halfHeight;
      }
      camera.updateProjectionMatrix();
      if (scenario === "dash") {
        camera.updateMatrixWorld();
        const anchor = new THREE.Vector3(2.4, 0.7, 0).project(camera);
        element.parentElement.style.setProperty(
          "--dash-hit-x",
          `${element.offsetLeft + ((anchor.x + 1) / 2) * width}px`,
        );
        element.parentElement.style.setProperty(
          "--dash-hit-y",
          `${element.offsetTop + ((1 - anchor.y) / 2) * height - 12}px`,
        );
      }
    });
    resizeObserver.observe(element);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(element);
    frame = requestAnimationFrame(update);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      const geometries = new Set(),
        materials = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [scenario, reducedMotion]);

  return (
    <div
      className={`asset-stage ${className}`}
      ref={host}
      role="img"
      aria-label={label}
    >
      {failed && (
        <span className="asset-error">
          Preview unavailable. Watch the gameplay above to see this in action.
        </span>
      )}
    </div>
  );
}
