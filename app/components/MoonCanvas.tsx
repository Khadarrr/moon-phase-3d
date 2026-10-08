
'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { moonVertexShader, moonFragmentShader } from '../shaders/moon.glsl';
import type { MoonInfo } from '../lib/astro';

type Props = {
  moonInfo: MoonInfo;
  autoRotate: boolean;
  onControlsReady?: (c: OrbitControls) => void;
};

export default function MoonCanvas({
  moonInfo,
  autoRotate,
  onControlsReady,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const moonRef = useRef<THREE.Mesh | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Init Three.js scene once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000006);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 3.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.6;
    controls.zoomSpeed = 0.8;
    controls.minDistance = 1.6;
    controls.maxDistance = 8;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = Math.PI - 0.15;
    controls.autoRotateSpeed = 0.4;
    controls.autoRotate = autoRotate;
    controlsRef.current = controls;
    onControlsReady?.(controls);

    // Starfield
    const starCount = 4000;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 40 + Math.random() * 40;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(starPositions, 3)
    );
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.08,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Moon
    const geometry = new THREE.SphereGeometry(1, 128, 128);

    const textureLoader = new THREE.TextureLoader();
    const moonTexture = textureLoader.load(
      'https://threejs.org/examples/textures/planets/moon_1024.jpg'
    );
    moonTexture.colorSpace = THREE.SRGBColorSpace;
    moonTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: moonTexture },
        uSunDirection: { value: new THREE.Vector3(0, 0, -1) },
        uAmbient: { value: 0.02 },
        uEarthshine: { value: 0.15 },
        uTerminator: { value: 0.03 },
      },
      vertexShader: moonVertexShader,
      fragmentShader: moonFragmentShader,
    });
    materialRef.current = material;

    const moon = new THREE.Mesh(geometry, material);
    moon.rotation.z = THREE.MathUtils.degToRad(6.68);
    moonRef.current = moon;
    scene.add(moon);

    let animationId: number;
    const clock = new THREE.Clock();
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      starMat.opacity = 0.75 + Math.sin(t * 0.8) * 0.08;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      moonTexture.dispose();
      starGeo.dispose();
      starMat.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update shader uniforms + libration when moon data changes
  useEffect(() => {
    const material = materialRef.current;
    const moon = moonRef.current;
    if (!material || !moon) return;

    const phaseRad = THREE.MathUtils.degToRad(moonInfo.phaseAngle);

    // Phase convention fix:
    //   phase 0°   (New Moon)  → sun behind the Moon from camera → dark face
    //   phase 180° (Full Moon) → sun in front of the Moon         → fully lit
    // The negative cos flips the previous (reversed) behavior.
    const sunDir = new THREE.Vector3(
      Math.sin(phaseRad),
      0,
      -Math.cos(phaseRad)
    ).normalize();

    material.uniforms.uSunDirection.value.copy(sunDir);

    // Libration
    moon.rotation.x = moonInfo.libration.lat;
    moon.rotation.y = moonInfo.libration.lon;
  }, [moonInfo]);

  // Auto-rotate toggle
  useEffect(() => {
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full"
      style={{ cursor: 'grab', touchAction: 'none' }}
    />
  );
}