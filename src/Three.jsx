import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass";

const ThreeLogo = ({ modelPath = "./react.glb", size = 1 }) => {
  const mountRef = useRef(null);
  const mouse = useRef(new THREE.Vector2(0, 0));

  useEffect(() => {
    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; 
    renderer.toneMappingExposure = 1.2; 
    container.appendChild(renderer.domElement);

    //Camera, Scene, Lights
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0, 30);
    const mouseLight = new THREE.PointLight(0xff007f, 70, 150, 1.0); 
    scene.add(mouseLight);
    scene.add(new THREE.AmbientLight(0xffffff, 0.2)); 
    scene.add(camera);

    // Bloom
    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height), 
      1.1,  // Intensity
      0.8, // Radius
      0.02  // Threshold
    );

    const composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    // Model Stuff
    let gltfmodel;
    const meshes = []; 
    const gltfLoader = new GLTFLoader();
    gltfLoader.load(modelPath, (gltf) => {
      gltfmodel = gltf.scene;
      gltfmodel.traverse((child) => {
        if (child.isMesh) {
          child.material.emissive = new THREE.Color(0x00ffff);
          child.material.emissiveIntensity = 0.5; 
          child.material.roughness = 0.3;
          child.material.metalness = 0.8;
          meshes.push(child);
        }
      });

      gltfmodel.scale.set(size, size, size);
      scene.add(gltfmodel);

      const box = new THREE.Box3().setFromObject(gltfmodel);
      const center = box.getCenter(new THREE.Vector3());
      gltfmodel.position.sub(center); 
    });

    // Mouse events
    const onMouseMove = (event) => {
      const rect = container.getBoundingClientRect();
      mouse.current.x = ((event.clientX - rect.left) / width) * 2 - 1;
      mouse.current.y = -((event.clientY - rect.top) / height) * 2 + 1;
    };
    container.addEventListener("mousemove", onMouseMove);


    let frameId;
    const clock = new THREE.Clock();
    const animate = () => {
      const elapsedTime = clock.getElapsedTime();
      const pulseIntensity = 0.3 + Math.sin(elapsedTime * 1.5) * 0.1;
      if (meshes.length > 0) {
        meshes.forEach(mesh => {
          mesh.material.emissiveIntensity = pulseIntensity;
        });
      }

      // Mouse tracking
      const vector = new THREE.Vector3(mouse.current.x, mouse.current.y, 0.5);
      vector.unproject(camera);
      const dir = vector.sub(camera.position).normalize();
      const distance = -camera.position.z / dir.z;
      const pos = camera.position.clone().add(dir.multiplyScalar(distance));
      mouseLight.position.set(pos.x, pos.y, 15);

      composer.render();
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      container.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(frameId);
      renderer.dispose();
      composer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelPath, size]);

  return (
    <div
      ref={mountRef}
      style={{ width: "1800px", height: "1200px", background: "transparent", margin: "auto" }}
    />
  );
};

export default ThreeLogo;