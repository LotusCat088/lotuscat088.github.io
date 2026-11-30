(() => {
  "use strict";

  const message = document.getElementById("message");
  if (!window.THREE) {
    message.textContent = "Three.js failed to load. Check your internet connection and reload.";
    throw new Error("Three.js did not load");
  }

  const scene = new THREE.Scene();
  const daySky = new THREE.Color(0x87ceeb);
  const nightSky = new THREE.Color(0x10172b);
  scene.background = daySky.clone();
  scene.fog = new THREE.Fog(0x87ceeb, 35, 100);

  const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 180);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  document.body.appendChild(renderer.domElement);

  const player = new THREE.Object3D();
  player.add(camera);
  scene.add(player);
  camera.position.y = 1.6;

  let yaw = 0, pitch = 0, locked = false;
  const keys = {};

  // This click handler is what requests mouse capture.
  renderer.domElement.addEventListener("click", () => {
    if (!inventoryOpen && !locked) renderer.domElement.requestPointerLock();
  });

  document.addEventListener("pointerlockchange", () => {
    locked = document.pointerLockElement === renderer.domElement;
    message.style.display = locked || inventoryOpen ? "none" : "block";
  });

  document.addEventListener("mousemove", e => {
    if (!locked) return;
    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.002;
    pitch = Math.max(-1.5, Math.min(1.5, pitch));
    player.rotation.y = yaw;
    camera.rotation.x = pitch;
  });

  scene.add(new THREE.HemisphereLight(0xffffff, 0x52633f, 0.8));
  const sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.position.set(30, 60, 20);
  scene.add(sun);

  const mats = {};
  const colors = {
    grass: 0x55a544, dirt: 0x79502b, stone: 0x888888,
    wood: 0x80502e, leaves: 0x287a35, planks: 0xb17a45,
    brick: 0x9e5142, workbench: 0x9b6334, sand: 0xd9c77a
  };
  for (const name in colors) mats[name] = new THREE.MeshLambertMaterial({ color: colors[name] });

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const chunks = new Map();
  const edits = new Map();
  const blocks = new Map();
  const chunkSize = 16, renderDistance = 2;
  const inventory = {
    grass: 0, dirt: 0, stone: 0, wood: 0, leaves: 0,
    planks: 0, brick: 0, workbench: 0, sand: 0
  };
  const hotbar = ["grass", "dirt", "stone", "wood", "planks", "brick", "workbench", "sand"];
  let selected = 0, velocityY = 0, grounded = false;
  let inventoryOpen = false, lastCX = Infinity, lastCZ = Infinity, time = 0;

  const key = (x,y,z) => `${x},${y},${z}`;
  const chunkKey = (x,z) => `${x},${z}`;
  const floorDiv = n => Math.floor(n / chunkSize);

  function random2(x,z) {
    let n = Math.imul(x,374761393) + Math.imul(z,668265263);
    n = Math.imul(n ^ (n >>> 13),1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function heightAt(x,z) {
    return Math.floor(5 + Math.sin(x*.12)*2 + Math.cos(z*.13)*2 + Math.sin((x+z)*.06)*2);
  }

  function addBlock(x,y,z,type,group) {
    const k = key(x,y,z);
    if (blocks.has(k)) return;
    const mesh = new THREE.Mesh(cube,mats[type] || mats.dirt);
    mesh.position.set(x,y,z);
    mesh.userData = {x,y,z,type};
    group.add(mesh);
    blocks.set(k,mesh);
  }

  function removeBlock(x,y,z) {
    const k = key(x,y,z), mesh = blocks.get(k);
    if (!mesh) return false;
    mesh.parent.remove(mesh);
    blocks.delete(k);
    return true;
  }

  function buildHut(x,y,z,group) {
    for (let dx=0; dx<6; dx++) for (let dz=0; dz<6; dz++) {
      addBlock(x+dx,y,z+dz,"planks",group);
      addBlock(x+dx,y+3,z+dz,"wood",group);
    }
    for (let dy=1; dy<=2; dy++) for (let i=0; i<6; i++) {
      addBlock(x+i,y+dy,z,"wood",group);
      addBlock(x+i,y+dy,z+5,"wood",group);
      addBlock(x,y+dy,z+i,"wood",group);
      addBlock(x+5,y+dy,z+i,"wood",group);
    }
    removeBlock(x+2,y+1,z);
    addBlock(x+3,y+1,z+3,"workbench",group);
  }

  function generateChunk(cx,cz) {
    const ck = chunkKey(cx,cz);
    if (chunks.has(ck)) return;
    const group = new THREE.Group();
    scene.add(group);
    const sx=cx*chunkSize, sz=cz*chunkSize;

    for (let x=sx; x<sx+chunkSize; x++) for (let z=sz; z<sz+chunkSize; z++) {
      const h=heightAt(x,z), beach=h<=4;
      for (let y=0; y<=h; y++) {
        const cave=y>1 && y<h-2 && random2(x*3+y*13,z*7-y*5)>.84;
        if (cave) continue;
        const type=y===h ? (beach?"sand":"grass") : y>h-3 ? "dirt" : "stone";
        addBlock(x,y,z,type,group);
      }

      if (random2(x,z)>.985 && !beach) {
        for (let t=1;t<=4;t++) addBlock(x,h+t,z,"wood",group);
        for (let dx=-2;dx<=2;dx++) for (let dz=-2;dz<=2;dz++)
          for (let dy=3;dy<=5;dy++)
            if (Math.abs(dx)+Math.abs(dz)+Math.abs(dy-4)<5)
              addBlock(x+dx,h+dy,z+dz,"leaves",group);
      }

      if (x===sx+8 && z===sz+8 && random2(cx*19,cz*23)>.91)
        buildHut(x+3,h+1,z+3,group);
    }
    chunks.set(ck,group);
  }

  function updateChunks() {
    const cx=floorDiv(Math.floor(player.position.x));
    const cz=floorDiv(Math.floor(player.position.z));
    if (cx===lastCX && cz===lastCZ) return;
    lastCX=cx; lastCZ=cz;

    for (let x=cx-renderDistance;x<=cx+renderDistance;x++)
      for (let z=cz-renderDistance;z<=cz+renderDistance;z++) generateChunk(x,z);

    for (const [ck,group] of chunks) {
      const [gx,gz]=ck.split(",").map(Number);
      if (Math.abs(gx-cx)>renderDistance+1 || Math.abs(gz-cz)>renderDistance+1) {
        group.traverse(o => {
          if (o.isMesh) blocks.delete(key(o.position.x,o.position.y,o.position.z));
        });
        scene.remove(group);
        chunks.delete(ck);
      }
    }

    for (const [k,type] of edits) {
      const [x,y,z]=k.split(",").map(Number);
      const group=chunks.get(chunkKey(floorDiv(x),floorDiv(z)));
      if (group) {
        removeBlock(x,y,z);
        if (type) addBlock(x,y,z,type,group);
      }
    }
  }

  function drawHotbar() {
    const el=document.getElementById("hotbar");
    el.innerHTML="";
    hotbar.forEach((name,i)=>{
      const slot=document.createElement("div");
      slot.className="slot"+(i===selected?" selected":"");
      slot.innerHTML=`${i+1}<br>${name}<span class="count">${inventory[name]||""}</span>`;
      el.appendChild(slot);
    });
  }

  function drawInventory() {
    const bag=document.getElementById("backpack");
    bag.innerHTML="";
    Object.keys(inventory).concat(Array(23).fill("")).slice(0,32).forEach(name=>{
      const slot=document.createElement("div");
      slot.className="slot";
      slot.textContent=name ? `${name} ×${inventory[name]}` : "";
      bag.appendChild(slot);
    });

    const recipes=[
      ["Planks: 1 wood → 4","wood",1,"planks",4],
      ["Workbench: 4 planks → 1","planks",4,"workbench",1],
      ["Bricks: 2 stone → 1","stone",2,"brick",1]
    ];
    const craft=document.getElementById("craft");
    craft.innerHTML="";
    recipes.forEach(([label,input,n,output,count])=>{
      const b=document.createElement("button");
      b.textContent=label;
      b.onclick=()=>{
        if (inventory[input]>=n) {
          inventory[input]-=n;
          inventory[output]+=count;
          drawInventory(); drawHotbar();
        }
      };
      craft.appendChild(b);
    });
  }

  function toggleInventory() {
    inventoryOpen=!inventoryOpen;
    document.getElementById("inventory").style.display=inventoryOpen?"block":"none";
    if (inventoryOpen) {
      if (locked) document.exitPointerLock();
      drawInventory();
    }
  }
  document.getElementById("closeInventory").onclick=toggleInventory;

  document.addEventListener("keydown",e=>{
    keys[e.code]=true;
    if (e.code==="Tab") { e.preventDefault(); toggleInventory(); }
    if (e.code.startsWith("Digit")) {
      const n=Number(e.code.slice(5));
      if (n>=1 && n<=8) { selected=n-1; drawHotbar(); }
    }
  });
  document.addEventListener("keyup",e=>keys[e.code]=false);
  document.addEventListener("contextmenu",e=>e.preventDefault());

  document.addEventListener("mousedown",e=>{
    if (!locked || inventoryOpen) return;
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0,0),camera);
    const hits=ray.intersectObjects([...blocks.values()],false);
    if (!hits.length || hits[0].distance>6) return;
    const hit=hits[0], b=hit.object.userData;

    if (e.button===0) {
      if (removeBlock(b.x,b.y,b.z)) {
        inventory[b.type]=(inventory[b.type]||0)+1;
        edits.set(key(b.x,b.y,b.z),null);
        drawHotbar();
      }
    } else if (e.button===2) {
      const item=hotbar[selected];
      if (!inventory[item]) return;
      const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      const x=b.x+Math.round(normal.x), y=b.y+Math.round(normal.y), z=b.z+Math.round(normal.z);
      const group=chunks.get(chunkKey(floorDiv(x),floorDiv(z)));
      if (group && !blocks.has(key(x,y,z))) {
        addBlock(x,y,z,item,group);
        edits.set(key(x,y,z),item);
        inventory[item]--;
        drawHotbar();
      }
    }
  });

  function solid(x,y,z) { return blocks.has(key(Math.floor(x),Math.floor(y),Math.floor(z))); }

  function move(dt) {
    const speed=5;
    let f=0,s=0;
    if (keys.ArrowUp) f++;
    if (keys.ArrowDown) f--;
    if (keys.ArrowRight) s++;
    if (keys.ArrowLeft) s--;

    if (f || s) {
      const len=Math.hypot(f,s); f/=len; s/=len;
      const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
      const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
      player.position.addScaledVector(forward,f*speed*dt);
      player.position.addScaledVector(right,s*speed*dt);
    }

    if (keys.Space && grounded) { velocityY=8; grounded=false; }
    velocityY-=22*dt;
    player.position.y+=velocityY*dt;

    const feet=player.position.y-1.6;
    const bx=Math.floor(player.position.x), bz=Math.floor(player.position.z);
    if (velocityY<=0 && (solid(bx,feet,bz)||solid(bx+.3,feet,bz)||solid(bx-.3,feet,bz))) {
      player.position.y=Math.floor(feet)+1+1.6;
      velocityY=0; grounded=true;
    } else grounded=false;

    if (player.position.y < -20) {
      player.position.set(0,heightAt(0,0)+8,0);
      velocityY=0;
    }
  }

  const mobs=[];
  for (let i=0;i<8;i++) {
    const x=Math.floor(Math.random()*35-17), z=Math.floor(Math.random()*35-17);
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(.8,1.2,.8),mats.leaves);
    mesh.position.set(x,heightAt(x,z)+1.6,z);
    scene.add(mesh);
    mobs.push({mesh,angle:Math.random()*Math.PI*2,timer:0});
  }

  function updateMobs(dt) {
    mobs.forEach(m=>{
      m.timer-=dt;
      if (m.timer<=0) { m.angle+=(Math.random()-.5)*2; m.timer=1+Math.random()*3; }
      m.mesh.position.x+=Math.sin(m.angle)*dt*.7;
      m.mesh.position.z+=Math.cos(m.angle)*dt*.7;
      m.mesh.position.y=heightAt(Math.floor(m.mesh.position.x),Math.floor(m.mesh.position.z))+1.6;
    });
  }

  function updateDay(dt) {
    time+=dt*.025;
    const daylight=(Math.sin(time)+1)/2;
    const sky=nightSky.clone().lerp(daySky,daylight);
    scene.background.copy(sky);
    scene.fog.color.copy(sky);
    sun.intensity=.1+daylight*.9;
  }

  window.addEventListener("resize",()=>{
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  });

  player.position.set(0,heightAt(0,0)+8,0);
  updateChunks();
  drawHotbar();

  let previous=performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt=Math.min((now-previous)/1000,.05);
    previous=now;
    updateChunks();
    if (locked) move(dt);
    updateMobs(dt);
    updateDay(dt);
    renderer.render(scene,camera);
  }
  requestAnimationFrame(animate);
})();
