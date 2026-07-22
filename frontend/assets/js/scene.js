/* ============================================================
   Campus Ledger — signature 3D scene: "the ledger ring"
   A slow-orbiting ring of low-poly forms (book / chip / note /
   mug) in brass wireframe, catching light against navy ink —
   a bulletin board rendered in three dimensions.
   ============================================================ */
(function(){
  function createLedgerScene(container, opts){
    opts = opts || {};
    const density = opts.density || 6;
    const interactive = opts.interactive !== false;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0e1a, 0.045);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0.6, 9);

    const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const brassMat = new THREE.MeshStandardMaterial({ color:0xc9a227, metalness:0.75, roughness:0.28, emissive:0x1a1404, wireframe:false });
    const wireMat = new THREE.MeshBasicMaterial({ color:0xe3c15a, wireframe:true, transparent:true, opacity:0.35 });
    const oxbloodMat = new THREE.MeshStandardMaterial({ color:0x8a2f3d, metalness:0.4, roughness:0.5, emissive:0x1c0609 });

    const geoms = [
      new THREE.BoxGeometry(1,1.3,0.15),          // book
      new THREE.OctahedronGeometry(0.7),           // electronics
      new THREE.TetrahedronGeometry(0.75),         // notes
      new THREE.TorusGeometry(0.55,0.2,10,24),     // mug/hostel
      new THREE.IcosahedronGeometry(0.65),
    ];

    const group = new THREE.Group();
    const items = [];
    const radius = 3.4;
    for(let i=0;i<density;i++){
      const geo = geoms[i % geoms.length];
      const mat = i % 3 === 0 ? oxbloodMat : (i % 2 === 0 ? brassMat : wireMat);
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / density) * Math.PI * 2;
      mesh.position.set(Math.cos(angle)*radius, Math.sin(angle*1.3)*0.9, Math.sin(angle)*radius);
      mesh.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, 0);
      mesh.userData.angle = angle;
      mesh.userData.speed = 0.15 + Math.random()*0.15;
      group.add(mesh);
      items.push(mesh);
    }
    scene.add(group);

    // subtle dust particles
    const dustGeo = new THREE.BufferGeometry();
    const dustCount = 120;
    const positions = new Float32Array(dustCount*3);
    for(let i=0;i<dustCount;i++){
      positions[i*3] = (Math.random()-0.5)*16;
      positions[i*3+1] = (Math.random()-0.5)*10;
      positions[i*3+2] = (Math.random()-0.5)*16;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions,3));
    const dustMat = new THREE.PointsMaterial({ color:0xe3c15a, size:0.02, transparent:true, opacity:0.5 });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    const key = new THREE.DirectionalLight(0xe3c15a, 1.1);
    key.position.set(4,5,6);
    scene.add(key);
    const fill = new THREE.PointLight(0x8a2f3d, 1.3, 20);
    fill.position.set(-5,-2,3);
    scene.add(fill);
    scene.add(new THREE.AmbientLight(0x223047, 0.9));

    let targetRotY = 0, targetRotX = 0;
    if(interactive){
      container.addEventListener('pointermove', (e)=>{
        const rect = container.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        targetRotY = nx * 0.6;
        targetRotX = ny * 0.3;
      });
    }

    function onResize(){
      const w = container.clientWidth, h = container.clientHeight;
      renderer.setSize(w,h);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', onResize);

    let raf;
    function animate(){
      raf = requestAnimationFrame(animate);
      group.rotation.y += 0.0022;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.02;
      camera.position.x += ((targetRotY*3) - camera.position.x) * 0.02;
      camera.lookAt(0,0,0);
      items.forEach(m=>{ m.rotation.x += 0.004; m.rotation.y += 0.006; });
      dust.rotation.y += 0.0006;
      renderer.render(scene, camera);
    }
    animate();

    return {
      destroy(){ cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); renderer.dispose(); if(renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); }
    };
  }
  window.createLedgerScene = createLedgerScene;
})();
