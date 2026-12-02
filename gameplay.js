(() => {
  'use strict';

  window.MumbaiGameplay = Object.freeze({
    init(api) {
      const { scene, cam, renderer, cv, roads, enterables, boxes, walls, onLand, nearRoad, focus, skyTick, mmC } = api;
      const sites = api.sites || [], midrise = api.midrise || [], rohitHome = api.rohitHome || null;
      const streetProps = api.streetProps || [];
      const mapCtx = mmC ? mmC.getContext('2d') : null;
      const station = api.policeStation || { x:-18, z:22, arrestX:-9, arrestZ:22, spawnX:-5, spawnZ:22 };
      const hospital = api.hospital || { x:34, z:46, respawnX:34, respawnZ:39.5 };
      const bankBuilding=api.bankBuilding||null;
      const clubBuilding=api.clubBuilding||null;
      const weaponBuilding=api.weaponBuilding||null;
      const Characters = window.MumbaiCharacters;
      if (!Characters) throw new Error('Не загружен characters.js');

      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const angleDelta = (a, b) => ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const keys = Object.create(null);
      const mobileMove={x:0,y:0};
      const mobileControls=document.getElementById('mobileControls'),joystick=document.getElementById('jb'),joystickKnob=document.getElementById('jk');
      const coarseQuery=matchMedia('(pointer:coarse)');let mobileForced=false,joystickPointer=null,mobileLookPointer=null;
      const prompt = document.getElementById('pr');
      const driverConfig = { name:'Водитель', skin:0x9c9c9c, hair:0x4d4d4d, hairStyle:'short',
        top:0x8a8a8a, bottom:0x666666, trim:0x808080, shoe:0x3d3d3d, sleeve:.4, height:.97, build:1 };
      const cars = [], policeCars = [], pedestrians = [], effects = [];
      const zeroInstanceMatrix = new THREE.Matrix4().makeScale(0,0,0);
      let state = 'onFoot', activeCar = null, hijack = null, cutscene = null, missionLock = false;
      let currentOutfit = 0, insideHome = false, wardrobeOpen = false;
      let wantedLevel = 0, crime = null, lastPoliceSight = -Infinity;
      const lastKnownPosition = new THREE.Vector3();
      let health = 100, money = 1226, ammo = 10, hasWeapon = true;
      let selectedWeapon='rifle';
      let aiming=false,fireHeld=false,nextShotTime=0;
      const crosshair=document.getElementById('crosshair');
      const shotRay=new THREE.Ray(),shotOrigin=new THREE.Vector3(),shotDirection=new THREE.Vector3(),shotPoint=new THREE.Vector3(),shotCenter=new THREE.Vector3(),shotBox=new THREE.Box3();
      const ammoByWeapon={rifle:10,pistol:0,shotgun:0,smg:0,awp:0};
      let notice = '', noticeTime = 0;
      const inventory = [{ slot:'large',type:'rifle' }];
      const homeSpawn=api.homeSpawn||{x:-.15,z:33,heading:Math.PI,cameraYaw:0};
      const deliveryPoint={x:6,z:18};
      const deliveryMission={status:'available'};
      const missionElement=document.getElementById('missionInfo');
      const bankPoint={x:bankBuilding?bankBuilding.position.x+3:25,z:bankBuilding?bankBuilding.position.z-1.55:25.45};
      const bankElement=document.getElementById('bankGame'),bankNeedle=document.getElementById('bankNeedle'),bankZone=document.getElementById('bankZone'),bankTime=document.getElementById('bankTime');
      let bankHeist=null,bankCooldownUntil=0,bankAlarmUntil=-Infinity,lastBankResult=null;
      const clubPoint={x:clubBuilding?clubBuilding.position.x:38,z:clubBuilding?clubBuilding.position.z:24};
      const clubVIPs=(clubBuilding?.userData.vipRooms||[{cz:1.25,name:'Ишита'},{cz:-1.25,name:'Мира'}]).map(room=>({
        x:clubPoint.x-10,z:clubPoint.z+room.cz,
        seatX:clubPoint.x-16.2,seatZ:clubPoint.z+room.cz,
        dancerX:clubPoint.x-14.5,dancerZ:clubPoint.z+room.cz,
        idleX:clubPoint.x-14.6,idleZ:clubPoint.z+room.cz,
        returnX:clubPoint.x-9.6,returnZ:clubPoint.z+room.cz,name:room.name
      }));
      const clubDancers=[],clubElement=document.getElementById('clubDance');
      let privateDance=null;
      const weaponPoint={x:weaponBuilding?weaponBuilding.position.x:54,z:weaponBuilding?weaponBuilding.position.z-1:13},weaponShopElement=document.getElementById('weaponShop');
      const weaponDefinitions={
        pistol:{name:'Пистолет',capacity:24,price:350,slot:'pistol',interval:.32,carDamage:42,pedDamage:70,icon:"<path d='M9 12h59l9 5v9H43l-5 16H23l3-17H12v-5H9Z'/><path d='m43 26 14 1-5 15H38ZM20 9h35v3H20Z'/>"},
        rifle:{name:'AK-47 «Мумбаи»',capacity:30,price:700,slot:'large',interval:.13,carDamage:28,pedDamage:55,icon:"<path d='M5 14h49l10-6h16v6h11v9H70l-7 5H49l-4 15h-10l3-16H26l-7 11H8l6-15H5Z'/><path d='m48 28 12 1-4 14H45Z'/><path d='M65 23h12v5H65ZM17 11h23v3H17Z'/>"},
        shotgun:{name:'Дробовик',capacity:8,price:550,slot:'large',interval:.72,carDamage:80,pedDamage:90,icon:"<path d='M4 13h68v8H44l-5 17H28l4-17H14v-5H4Z'/><path d='M65 11h24v4H65ZM20 10h34v3H20Z'/>"},
        smg:{name:'ПП «Скорпион»',capacity:45,price:900,slot:'large',interval:.075,carDamage:16,pedDamage:34,icon:"<path d='M8 13h45l8-5h18v7h10v9H64l-7 4H43l-3 13H29l3-15H18l-5 9H5l4-14H8Z'/><path d='m46 28 9 1-3 12h-9ZM67 24h10v4H67Z'/>"},
        awp:{name:'AWP «Сафрон»',capacity:5,price:1400,slot:'large',interval:1,carDamage:100,pedDamage:100,scope:true,icon:"<path d='M3 15h83v5H48l-4 3H28l-3 13H14l4-16H3Z'/><path d='M14 11h60v3H14ZM51 8h17v6H51ZM55 6h9v10h-9Z'/>"}
      };
      const unarmedDefinition={name:'Руки',icon:"<path d='M12 38V22a5 5 0 0 1 10 0v7-14a5 5 0 0 1 10 0v14-9a5 5 0 0 1 10 0v11-6a5 5 0 0 1 10 0v15c0 11-7 17-17 17h-3c-8 0-13-4-17-10l-8-12a5 5 0 0 1 8-6Z'/>"};
      const weaponWheelElement=document.getElementById('weaponWheel'),wheelSlots=document.getElementById('wheelSlots');
      let weaponWheelOpen=false,wheelIndex=0,wheelChoices=[];
      const musicTracks={
        calm:new Audio('music/saffron_morning.mp3'),
        chase:new Audio('music/breakneck_bazaar_pursuit.mp3')
      };
      let musicStarted=false;
      Object.values(musicTracks).forEach(track=>{
        track.loop=true;track.preload='auto';track.volume=0;
        track.addEventListener('error',()=>console.error('Не удалось загрузить музыку:',track.src));
      });
      const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
      const POLICE_VIEW_RANGE=100, POLICE_VIEW_HALF=Math.PI, POLICE_LOSE_TIME=14;

      function makeActor(config, anim = 'idle') {
        const actor = Characters.build(config);
        Object.assign(actor, { c:config, anim, phase:0, bt:-1, nextBlink:2, look:0,
          cur:{ ...Characters.pose(anim, 0) } });
        actor.root.name = config.name;
        scene.add(actor.root);
        return actor;
      }
      const player = makeActor(Characters.CHARS[0]);

      // Кэш Characters делит материалы между актёрами. У Рохита собственные копии:
      // вспышки/эффекты катсцены не окрашивают ни его самого, ни других персонажей.
      const playerMaterials = [], isolatedMaterials = new Map();
      player.root.traverse(object => {
        if (!object.isMesh) return;
        const copyMaterial = source => {
          if (!source || !source.isMaterial) return source;
          if (isolatedMaterials.has(source)) return isolatedMaterials.get(source);
          const material = source.clone();
          const snapshot = {
            material, color:source.color ? source.color.clone() : null,
            emissive:source.emissive ? source.emissive.clone() : null,
            map:source.map, bumpMap:source.bumpMap, normalMap:source.normalMap,
            roughnessMap:source.roughnessMap, metalnessMap:source.metalnessMap,
            alphaMap:source.alphaMap, opacity:source.opacity, transparent:source.transparent,
            side:source.side, depthWrite:source.depthWrite, depthTest:source.depthTest,
            visible:source.visible, wireframe:source.wireframe
          };
          isolatedMaterials.set(source, material); playerMaterials.push(snapshot);
          return material;
        };
        object.material = Array.isArray(object.material)
          ? object.material.map(copyMaterial) : copyMaterial(object.material);
      });
      function restorePlayerMaterials() {
        for (const saved of playerMaterials) {
          const material=saved.material;
          if (saved.color && material.color) material.color.copy(saved.color);
          if (saved.emissive && material.emissive) material.emissive.copy(saved.emissive);
          for (const key of ['map','bumpMap','normalMap','roughnessMap','metalnessMap','alphaMap',
            'opacity','transparent','side','depthWrite','depthTest','visible','wireframe']) material[key]=saved[key];
          material.needsUpdate=true;
        }
      }

      function roadDistance(x, z, road) {
        const dx = road[2] - road[0];
        const dz = road[3] - road[1];
        const t = clamp(((x - road[0]) * dx + (z - road[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        return Math.hypot(x - road[0] - t * dx, z - road[1] - t * dz);
      }

      function groundAt(x, z) {
        let height = -0.04;
        for (const road of roads) {
          if (roadDistance(x, z, road) < road[4] / 2 + 2.1) height = Math.max(height, 0.18);
        }
        for (const shop of enterables) {
          const inside=shop.contains?shop.contains(x,z):Math.abs(x-shop.x)<shop.hx&&Math.abs(z-shop.z)<shop.hz;
          if(inside)height=.13;
        }
        return height;
      }

      function lineBlocked(x1,z1,x2,z2,ignoreSmall=false) {
        const dx=x2-x1,dz=z2-z1,length2=dx*dx+dz*dz;
        if(length2<.0001)return false;
        for(const box of boxes){
          if(ignoreSmall&&box.r<1.2)continue;
          const t=clamp(((box.x-x1)*dx+(box.z-z1)*dz)/length2,0,1);
          if(t<.045||t>.955)continue;
          const ox=x1+dx*t-box.x,oz=z1+dz*t-box.z,r=box.r*.9;
          if(ox*ox+oz*oz<r*r)return true;
        }
        for(const wall of walls){
          let enter=.04,exit=.96;
          for(const axis of ['x','z']){
            const start=axis==='x'?x1:z1,delta=axis==='x'?dx:dz;
            const min=wall[axis]-(axis==='x'?wall.hx:wall.hz),max=wall[axis]+(axis==='x'?wall.hx:wall.hz);
            if(Math.abs(delta)<.0001){if(start<min||start>max){enter=2;break;}}
            else{
              let a=(min-start)/delta,b=(max-start)/delta;if(a>b){const q=a;a=b;b=q;}
              enter=Math.max(enter,a);exit=Math.min(exit,b);
            }
          }
          if(enter<=exit)return true;
        }
        return false;
      }
      function inVision(x,z,heading,targetX,targetZ,range=POLICE_VIEW_RANGE,half=POLICE_VIEW_HALF,ignoreSmall=false) {
        const dx=targetX-x,dz=targetZ-z,distance=Math.hypot(dx,dz);
        if(distance>range||distance<.001)return distance<.001;
        const dot=(dx*Math.sin(heading)+dz*Math.cos(heading))/distance;
        return dot>=Math.cos(half)&&!lineBlocked(x,z,targetX,targetZ,ignoreSmall);
      }
      function buildRoadGraph() {
        const samples=roads.map(r=>[{x:r[0],z:r[1],t:0},{x:r[2],z:r[3],t:1}]),nodes=[];
        for(let i=0;i<roads.length;i++)for(let j=i+1;j<roads.length;j++){
          const a=roads[i],b=roads[j],rx=a[2]-a[0],rz=a[3]-a[1],sx=b[2]-b[0],sz=b[3]-b[1];
          const denominator=rx*sz-rz*sx;if(Math.abs(denominator)<.0001)continue;
          const qx=b[0]-a[0],qz=b[1]-a[1],t=(qx*sz-qz*sx)/denominator,u=(qx*rz-qz*rx)/denominator;
          if(t<0||t>1||u<0||u>1)continue;
          const x=a[0]+rx*t,z=a[1]+rz*t;samples[i].push({x,z,t});samples[j].push({x,z,t:u});
        }
        function nodeAt(x,z){
          for(let i=0;i<nodes.length;i++)if(Math.hypot(nodes[i].x-x,nodes[i].z-z)<.7)return i;
          nodes.push({x,z,edges:[]});return nodes.length-1;
        }
        samples.forEach((points,i)=>{
          points.sort((a,b)=>a.t-b.t);
          for(let k=1;k<points.length;k++){
            const a=nodeAt(points[k-1].x,points[k-1].z),b=nodeAt(points[k].x,points[k].z);
            if(a===b)continue;
            const cost=Math.hypot(nodes[a].x-nodes[b].x,nodes[a].z-nodes[b].z);
            if(!nodes[a].edges.some(e=>e.to===b))nodes[a].edges.push({to:b,cost});
            if(!nodes[b].edges.some(e=>e.to===a))nodes[b].edges.push({to:a,cost});
          }
        });
        return nodes;
      }
      const roadGraph=buildRoadGraph();
      function nearestRoadNode(x,z) {
        let best=0,distance=Infinity;
        for(let i=0;i<roadGraph.length;i++){
          const node=roadGraph[i],d=(node.x-x)**2+(node.z-z)**2;
          if(d<distance){distance=d;best=i;}
        }
        return best;
      }
      function findRoadPath(sx,sz,tx,tz) {
        const start=nearestRoadNode(sx,sz),goal=nearestRoadNode(tx,tz),n=roadGraph.length;
        const g=new Float64Array(n),f=new Float64Array(n),came=new Int32Array(n),closed=new Uint8Array(n),open=[start];
        g.fill(Infinity);f.fill(Infinity);came.fill(-1);g[start]=0;
        f[start]=Math.hypot(roadGraph[start].x-roadGraph[goal].x,roadGraph[start].z-roadGraph[goal].z);
        while(open.length){
          let best=0;for(let i=1;i<open.length;i++)if(f[open[i]]<f[open[best]])best=i;
          const current=open.splice(best,1)[0];if(current===goal)break;if(closed[current])continue;closed[current]=1;
          for(const edge of roadGraph[current].edges){
            if(closed[edge.to])continue;const score=g[current]+edge.cost;
            if(score<g[edge.to]){
              came[edge.to]=current;g[edge.to]=score;
              f[edge.to]=score+Math.hypot(roadGraph[edge.to].x-roadGraph[goal].x,roadGraph[edge.to].z-roadGraph[goal].z);
              if(!open.includes(edge.to))open.push(edge.to);
            }
          }
        }
        const ids=[];let current=goal,guard=0;
        while(current>=0&&guard++<n){ids.push(current);if(current===start)break;current=came[current];}
        ids.reverse();const path=ids.map(i=>({x:roadGraph[i].x,z:roadGraph[i].z}));
        const last=path[path.length-1];
        if(last&&Math.hypot(last.x-tx,last.z-tz)<14&&onLand(tx,tz,.5)&&!lineBlocked(last.x,last.z,tx,tz))path.push({x:tx,z:tz});
        return path;
      }
      function setPolicePath(car,x,z,direct=false) {
        const position=car.root.position;
        car.path=direct&&Math.hypot(x-position.x,z-position.z)<16&&!lineBlocked(position.x,position.z,x,z)
          ?[{x,z}]:findRoadPath(position.x,position.z,x,z);
        if(car.path.length>1&&Math.hypot(car.path[0].x-position.x,car.path[0].z-position.z)<2.4)car.path.shift();
        car.pathIndex=0;car.goalX=x;car.goalZ=z;
      }

      function drawMini() {
        if (!mapCtx) return;
        const ctx=mapCtx,W=mmC.width,H=mmC.height,cx=W/2,cy=H/2,zoom=2.3;
        const px=player.root.position.x,pz=player.root.position.z,tx=x=>cx+(x-px)*zoom,tz=z=>cy+(z-pz)*zoom;
        ctx.clearRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.arc(cx,cy,W/2-2,0,Math.PI*2);ctx.clip();
        ctx.fillStyle='rgba(8,28,40,.78)';ctx.fillRect(0,0,W,H);
        ctx.beginPath();ctx.ellipse(tx(-5),tz(5),220*zoom,145*zoom,0,0,Math.PI*2);ctx.fillStyle='#496d43';ctx.fill();
        ctx.lineCap='round';
        for(const road of roads){ctx.strokeStyle='rgba(28,30,34,.95)';ctx.lineWidth=Math.max(2,road[4]*zoom*.82);ctx.beginPath();ctx.moveTo(tx(road[0]),tz(road[1]));ctx.lineTo(tx(road[2]),tz(road[3]));ctx.stroke();}
        for(const h of sites){
          if(Math.abs(h.x-px)>90||Math.abs(h.z-pz)>90)continue;
          ctx.save();ctx.translate(tx(h.x),tz(h.z));ctx.rotate(-h.yaw);ctx.fillStyle=h===rohitHome?'#ffd166':'rgba(213,190,150,.82)';ctx.fillRect(-h.w*zoom/2,-h.d*zoom/2,h.w*zoom,h.d*zoom);ctx.restore();
        }
        for(const h of midrise){ctx.fillStyle='rgba(175,165,150,.85)';ctx.fillRect(tx(h.x)-h.w*zoom/2,tz(h.z)-h.d*zoom/2,h.w*zoom,h.d*zoom);}
        const sx=tx(station.x),sz=tz(station.z);ctx.fillStyle='#4c88e8';ctx.beginPath();ctx.arc(sx,sz,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText('P',sx,sz+3.5);
        const hx=tx(hospital.x),hz=tz(hospital.z);ctx.fillStyle='#f4f4f4';ctx.fillRect(hx-7,hz-7,14,14);ctx.fillStyle='#d94141';ctx.fillRect(hx-2,hz-5,4,10);ctx.fillRect(hx-5,hz-2,10,4);
        for(const mark of [{x:bankPoint.x,z:bankPoint.z,label:'B',color:'#ffd166'},{x:clubPoint.x,z:clubPoint.z,label:'N',color:'#ff65bd'},{x:weaponPoint.x,z:weaponPoint.z,label:'A',color:'#b9c7ce'}]){
          const x=tx(mark.x),z=tz(mark.z);ctx.fillStyle=mark.color;ctx.beginPath();ctx.arc(x,z,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#17202a';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(mark.label,x,z+3.5);
        }
        if(wantedLevel>0)for(const car of policeCars){
          if(car.mode==='parked'||car.mode==='dispatchPending')continue;
          const x=tx(car.root.position.x),z=tz(car.root.position.z),yaw=car.root.rotation.y;
          const angle=Math.atan2(Math.cos(yaw),Math.sin(yaw));
          ctx.beginPath();ctx.moveTo(x,z);ctx.arc(x,z,POLICE_VIEW_RANGE*zoom,angle-POLICE_VIEW_HALF,angle+POLICE_VIEW_HALF);ctx.closePath();
          ctx.fillStyle=car.sees?'rgba(255,72,72,.10)':'rgba(74,145,255,.07)';ctx.fill();
        }
        for(const car of cars.concat(policeCars)){const x=tx(car.root.position.x),z=tz(car.root.position.z);ctx.fillStyle=policeCars.includes(car)?'#71a7ff':'#f5f5f5';ctx.beginPath();ctx.arc(x,z,2.2,0,Math.PI*2);ctx.fill();}
        if(rohitHome){
          const x=tx(rohitHome.x),z=tz(rohitHome.z);ctx.fillStyle='#ffd166';ctx.strokeStyle='#5b3610';ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(x-8,z);ctx.lineTo(x,z-8);ctx.lineTo(x+8,z);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillRect(x-6,z,12,8);ctx.strokeRect(x-6,z,12,8);
          ctx.font='bold 18px sans-serif';ctx.textAlign=x>cx+45?'right':'left';ctx.lineWidth=4;ctx.strokeStyle='rgba(10,15,20,.9)';const lx=x+(ctx.textAlign==='right'?-11:11);ctx.strokeText('Дом Рохита',lx,z+6);ctx.fillStyle='#ffe29a';ctx.fillText('Дом Рохита',lx,z+6);
        }
        ctx.restore();ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI-player.root.rotation.y);ctx.fillStyle='#ffd166';ctx.strokeStyle='#20140a';ctx.lineWidth=1.4;
        ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
        ctx.save();ctx.strokeStyle='rgba(255,255,255,.28)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,W/2-3,0,Math.PI*2);ctx.stroke();ctx.restore();
      }

      function resolveCollisions(position, radius) {
        for (const box of boxes) {
          let dx = position.x - box.x;
          let dz = position.z - box.z;
          let distance = Math.hypot(dx, dz);
          const minimum = box.r + radius;
          if (distance < minimum) {
            if (distance < 0.0001) { dx = 1; dz = 0; distance = 1; }
            position.x = box.x + dx / distance * minimum;
            position.z = box.z + dz / distance * minimum;
          }
        }
        for (const wall of walls) {
          const nearestX = clamp(position.x, wall.x - wall.hx, wall.x + wall.hx);
          const nearestZ = clamp(position.z, wall.z - wall.hz, wall.z + wall.hz);
          let dx = position.x - nearestX;
          let dz = position.z - nearestZ;
          const distance = Math.hypot(dx, dz);
          if (distance < radius && distance > 0.0001) {
            position.x = nearestX + dx / distance * radius;
            position.z = nearestZ + dz / distance * radius;
          }
        }
      }

      function resolveVehicleContacts(position, radius, ignore = null) {
        let contacted=null;
        for (const car of cars.concat(policeCars)) {
          if (car===ignore) continue;
          const dx=position.x-car.root.position.x, dz=position.z-car.root.position.z;
          const c=Math.cos(car.root.rotation.y), s=Math.sin(car.root.rotation.y);
          let lx=c*dx-s*dz, lz=s*dx+c*dz;
          const nx=clamp(lx,-1.12,1.12), nz=clamp(lz,-2.73,2.73);
          let ox=lx-nx, oz=lz-nz;
          const distance=Math.hypot(ox,oz);
          if (distance>=radius) continue;
          if (distance>.0001) { lx=nx+ox/distance*radius; lz=nz+oz/distance*radius; }
          else if (1.12+radius-Math.abs(lx)<2.73+radius-Math.abs(lz)) lx=(lx<0?-1:1)*(1.12+radius);
          else lz=(lz<0?-1:1)*(2.73+radius);
          position.x=car.root.position.x+c*lx+s*lz;
          position.z=car.root.position.z-s*lx+c*lz;
          contacted=car;
        }
        return contacted;
      }
      function carPoint(car, x, y, z, out = new THREE.Vector3()) {
        const angle = car.root.rotation.y, c = Math.cos(angle), s = Math.sin(angle);
        x *= 1.3; z *= 1.3;
        return out.set(car.root.position.x + c*x + s*z, car.root.position.y + y*1.3,
          car.root.position.z - s*x + c*z);
      }
      function seatPosition(car, actor, out = new THREE.Vector3()) {
        carPoint(car, .42, .74, -.08, out);
        out.y -= .95 * actor.c.height;
        return out;
      }
      function applyCar(car) {
        car.door.rotation.y = -car.doorAmount * .95;
        for (const wheel of car.wheels) {
          wheel.spin.rotation.x = car.spin;
          wheel.steer.rotation.y = wheel.front ? car.steer : 0;
        }
        car.root.updateMatrixWorld(true);
      }
      function makeFallenLamp(prop) {
        const root=new THREE.Group(),metal=new THREE.MeshStandardMaterial({color:0x262a2e,roughness:.6,metalness:.5});
        const pole=new THREE.Mesh(new THREE.CylinderGeometry(.075,.13,5.3,6),metal);pole.position.y=2.65;pole.castShadow=true;root.add(pole);
        const arm=new THREE.Mesh(new THREE.BoxGeometry(.9,.09,.09),metal);arm.position.set(prop.side*.42,5.28,0);root.add(arm);
        const bulb=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),new THREE.MeshStandardMaterial({color:0xffc477,emissive:0xff9c45,emissiveIntensity:.6}));
        bulb.position.set(prop.side*.82,5.22,0);root.add(bulb);
        root.position.set(prop.x,groundAt(prop.x,prop.z),prop.z);root.rotation.y=prop.yaw;scene.add(root);return root;
      }
      function knockStreetProp(prop,dx,dz,force=4) {
        if(!prop||!prop.active)return false;
        const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
        prop.active=false;prop.fallAmount=0;prop.fallSpeed=1.2+Math.min(force,15)*.12;
        prop.tipX=dz;prop.tipZ=-dx;prop.vx=dx*Math.min(force,15)*.16;prop.vz=dz*Math.min(force,15)*.16;
        if(prop.instances){
          for(const part of prop.instances){part.mesh.setMatrixAt(part.index,zeroInstanceMatrix);part.mesh.instanceMatrix.needsUpdate=true;}
          prop.root=makeFallenLamp(prop);
        }
        return true;
      }
      function knockStreetProps(x,z,radius,force,dx,dz) {
        for(const prop of streetProps){
          if(prop.active&&Math.hypot(x-prop.x,z-prop.z)<radius+prop.radius)knockStreetProp(prop,dx,dz,force);
        }
      }
      function createExplosion(car) {
        const group=new THREE.Group();group.position.copy(car.root.position);group.position.y+=.8;scene.add(group);
        const fire=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:0xff8a24,transparent:true,opacity:.9,depthWrite:false}));group.add(fire);
        const light=new THREE.PointLight(0xff641e,8,22,2);group.add(light);
        const fragments=[];
        for(let i=0;i<12;i++){
          const fragment=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.24),new THREE.MeshBasicMaterial({color:i%2?0x331b12:0xffa62b}));
          const angle=i/12*Math.PI*2;fragment.userData.velocity=new THREE.Vector3(Math.cos(angle)*(2+i%3),2.5+i%4,Math.sin(angle)*(2+i%3));
          group.add(fragment);fragments.push(fragment);
        }
        effects.push({kind:'explosion',group,fire,light,fragments,time:0});
      }
      function captureVehicleState(car) {
        const materials=new Map();
        car.root.traverse(object=>{if(object.isMesh)materials.set(object,object.material);});
        car.initialMaterials=materials;
        car.initialPosition=car.root.position.clone();
        car.initialRotation=car.root.rotation.y;
        car.initialTraffic=car.traffic?{...car.traffic}:null;
      }
      function explodeCar(car) {
        if(car.destroyed)return;
        car.destroyed=true;car.health=0;car.speed=0;car.traffic=null;createExplosion(car);
        if(car.driver)car.driver.root.visible=false;
        const copies=new Map();
        car.root.traverse(object=>{
          if(!object.isMesh)return;
          const darken=material=>{
            if(!material||!material.color)return material;
            if(!copies.has(material)){const copy=material.clone();copy.color.set(0x211c19);if(copy.emissive)copy.emissive.set(0x090402);copies.set(material,copy);}
            return copies.get(material);
          };
          object.material=Array.isArray(object.material)?object.material.map(darken):darken(object.material);
        });
        const distance=Math.hypot(player.root.position.x-car.root.position.x,player.root.position.z-car.root.position.z);
        if(distance<10)damagePlayer(95*(1-distance/10));
        for(const other of cars.concat(policeCars)){
          if(other===car||other.destroyed)continue;
          const d=Math.hypot(other.root.position.x-car.root.position.x,other.root.position.z-car.root.position.z);
          if(d<7)damageCar(other,75*(1-d/7));
        }
        showNotice('МАШИНА ВЗОРВАЛАСЬ',2.5);
      }
      function damageCar(car,amount) {
        if(!car||car.destroyed||amount<=0)return false;
        if(car.health===undefined)car.health=100;
        car.health=Math.max(0,car.health-amount);
        if(car.health<=0)explodeCar(car);
        return true;
      }
      function setAiming(value) {
        const allowed=value&&(state==='onFoot'||state==='driving')&&hasWeapon&&!cutscene&&!weaponWheelOpen;
        const wasAiming=aiming;
        aiming=!!allowed;
        if(!aiming){fireHeld=false;if(wasAiming)pitch=clamp(pitch,.05,.85);}
        if(crosshair)crosshair.classList.toggle('active',aiming);
        return aiming;
      }
      function damagePedestrian(actor,amount) {
        if(!actor||actor.down)return false;
        actor.health=Math.max(0,(actor.health??100)-amount);actor.hitTimer=.8;
        if(actor.health<=0){actor.down=true;actor.callTimer=0;actor.anim='dead';}
        else actor.anim='scared';
        addWanted('assault',null,2);return true;
      }
      function spawnShotEffect(end) {
        player.root.updateMatrixWorld(true);
        const start=new THREE.Vector3();player.armP.hand.getWorldPosition(start);
        const group=new THREE.Group(),geometry=new THREE.BufferGeometry().setFromPoints([start,end]);
        const tracer=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xffd88a,transparent:true,opacity:.85}));group.add(tracer);
        const flash=new THREE.Mesh(new THREE.SphereGeometry(.1,6,4),new THREE.MeshBasicMaterial({color:0xffd072}));flash.position.copy(start);group.add(flash);
        scene.add(group);effects.push({kind:'shot',group,time:0});
      }
      function shootWeapon() {
        if(!aiming||(state!=='onFoot'&&state!=='driving')||cutscene||elapsed<nextShotTime)return false;
        const type=selectedWeapon;
        if(!hasWeapon||(ammoByWeapon[type]||0)<=0){nextShotTime=elapsed+.35;showNotice('НЕТ ПАТРОНОВ',1.5);return false;}
        const definition=weaponDefinitions[type];
        nextShotTime=elapsed+definition.interval;ammoByWeapon[type]--;updateResources();
        cam.getWorldDirection(shotDirection);shotOrigin.copy(cam.position);shotRay.set(shotOrigin,shotDirection);
        let target=null,bestDistance=80;
        for(const actor of pedestrians){
          if(actor.down)continue;
          shotCenter.copy(actor.root.position);shotCenter.y+=1.05*actor.c.height;
          shotPoint.copy(shotCenter).sub(shotOrigin);const along=shotPoint.dot(shotDirection);
          if(along<=0||along>=bestDistance)continue;
          shotRay.at(along,shotPoint);
          if(shotPoint.distanceToSquared(shotCenter)<.42){target={kind:'npc',object:actor,point:shotCenter.clone()};bestDistance=along;}
        }
        for(const car of cars.concat(policeCars)){
          if(car===activeCar)continue;
          const c=Math.abs(Math.cos(car.root.rotation.y)),s=Math.abs(Math.sin(car.root.rotation.y));
          shotCenter.copy(car.root.position);shotCenter.y+=.9;
          shotBox.setFromCenterAndSize(shotCenter,shotPoint.set(2.5*c+5.4*s,1.9,2.5*s+5.4*c));
          const intersection=shotRay.intersectBox(shotBox,shotPoint);
          if(!intersection)continue;
          const distance=intersection.distanceTo(shotOrigin);
          if(distance>0&&distance<bestDistance){target={kind:'car',object:car,point:intersection.clone()};bestDistance=distance;}
        }
        const end=new THREE.Vector3();
        if(target){
          end.copy(target.point);
          if(lineBlocked(player.root.position.x,player.root.position.z,end.x,end.z))target=null;
        }
        if(!target)shotRay.at(70,end);
        else if(target.kind==='car')damageCar(target.object,definition.carDamage);
        else damagePedestrian(target.object,definition.pedDamage);
        spawnShotEffect(end);return true;
      }
      function updateWeapon() {
        if(aiming&&fireHeld)shootWeapon();
      }
      function startMusic() {
        if(musicStarted)return;
        musicStarted=true;
        Object.values(musicTracks).forEach(track=>{
          track.play().catch(error=>console.error('Не удалось запустить фоновую музыку:',error));
        });
      }
      function updateMusic(dt) {
        if(!musicStarted)return;
        const chase=wantedLevel>0;
        musicTracks.calm.volume=clamp(musicTracks.calm.volume+(chase?-1:1)*dt*.8,0,1);
        musicTracks.chase.volume=clamp(musicTracks.chase.volume+(chase?1:-1)*dt*.8,0,1);
      }
      function updateEffects(dt) {
        for(const prop of streetProps){
          if(prop.active||prop.fallAmount===undefined||prop.fallAmount>=Math.PI/2)continue;
          prop.fallSpeed+=dt*5.5;prop.fallAmount=Math.min(Math.PI/2,prop.fallAmount+prop.fallSpeed*dt);
          prop.root.rotation.x=prop.tipX*prop.fallAmount;prop.root.rotation.z=prop.tipZ*prop.fallAmount;
          prop.root.position.x+=prop.vx*dt;prop.root.position.z+=prop.vz*dt;prop.vx*=Math.exp(-dt*4);prop.vz*=Math.exp(-dt*4);
          prop.root.position.y=groundAt(prop.root.position.x,prop.root.position.z);
        }
        for(let i=effects.length-1;i>=0;i--){
          const effect=effects[i];effect.time+=dt;
          if(effect.kind==='explosion'){
            const t=effect.time;effect.fire.scale.setScalar(1+t*7);effect.fire.material.opacity=Math.max(0,.9-t*.75);effect.light.intensity=Math.max(0,8-t*7);
            for(const fragment of effect.fragments){
              const velocity=fragment.userData.velocity;velocity.y-=9.8*dt;fragment.position.addScaledVector(velocity,dt);fragment.rotation.x+=dt*7;fragment.rotation.z+=dt*5;
              if(fragment.position.y<-.65){fragment.position.y=-.65;velocity.y*=-.25;velocity.x*=.7;velocity.z*=.7;}
            }
            if(t>1.35){scene.remove(effect.group);effects.splice(i,1);}
          }else if(effect.kind==='shot'&&effect.time>.07){
            scene.remove(effect.group);effect.group.traverse(object=>{if(object.geometry)object.geometry.dispose();if(object.material)object.material.dispose();});effects.splice(i,1);
          }
        }
      }
      function spawnCars() {
        const places = [
          [-2.4,28,0,0xc93632], [-7.5,7.1,Math.PI/2,0x2874c8],
          [20,45,0,0xe6b92f], [45,-32,Math.PI,0x3c9960], [100,30,0,0xe8e5dc]
        ];
        const trafficRoads=[[1,1],[0,1],[4,1],[19,-1],[28,1]];let placeIndex=0;
        for (const [x,z,yaw,color] of places) {
          const car = Characters.buildCar(color);
          Object.assign(car, { speed:0, steer:0, spin:0, doorAmount:0, driver:null, driverGone:false, health:100, destroyed:false });
          const [roadIndex,direction]=trafficRoads[placeIndex++],road=roads[roadIndex],dx=road[2]-road[0],dz=road[3]-road[1],length=Math.hypot(dx,dz);
          car.traffic={roadIndex,direction,t:((x-road[0])*dx+(z-road[1])*dz)/(length*length),lane:((x-road[0])*(-dz/length)+(z-road[1])*(dx/length)),baseSpeed:3.2+placeIndex*.25};
          car.trafficSpeed=car.traffic.baseSpeed;car.lastHitAt=-Infinity;
          car.root.position.set(x,groundAt(x,z),z); car.root.rotation.y=yaw;
          car.root.name='Машина'; scene.add(car.root); cars.push(car); applyCar(car);captureVehicleState(car);ensureDriver(car);
        }
        const usedRoads=new Set(cars.map(car=>car.traffic.roadIndex));
        const extraRoads=roads.map((road,index)=>({road,index,length:Math.hypot(road[2]-road[0],road[3]-road[1])}))
          .filter(({road,index,length})=>length>42&&road[4]>=7&&!usedRoads.has(index));
        const extraColors=[0x2874c8,0xe6b92f,0x3c9960,0xe8e5dc,0xc93632,0x7d4ca5];
        extraRoads.slice(0,6).forEach(({road,index,length},i)=>{
          const direction=i%2? -1:1,t=.18+i*.12,lane=(i%2?1:-1)*1.65;
          const dx=road[2]-road[0],dz=road[3]-road[1],x=road[0]+dx*t-dz/length*lane,z=road[1]+dz*t+dx/length*lane;
          if(cars.some(car=>Math.hypot(car.root.position.x-x,car.root.position.z-z)<12))return;
          const car=Characters.buildCar(extraColors[i]);
          Object.assign(car,{speed:0,steer:0,spin:0,doorAmount:0,driver:null,driverGone:false,health:100,destroyed:false});
          car.traffic={roadIndex:index,direction,t,lane,baseSpeed:3.4+i*.2};car.trafficSpeed=car.traffic.baseSpeed;car.lastHitAt=-Infinity;
          car.root.position.set(x,groundAt(x,z),z);car.root.rotation.y=Math.atan2(dx*direction,dz*direction);
          car.root.name='Машина';scene.add(car.root);cars.push(car);applyCar(car);captureVehicleState(car);ensureDriver(car);
        });
      }
      function ensureDriver(car) {
        if (car.driver || car.driverGone) return;
        const driver = makeActor(driverConfig, 'seated');
        seatPosition(car,driver,driver.root.position);
        driver.root.rotation.y=car.root.rotation.y;
        driver.fleeing=false; driver.fleeTime=0;
        car.driver=driver;
        Characters.update(driver,0,.2);
      }
      function setPrompt(text) {
        if (!prompt) return;
        prompt.textContent=text;
        prompt.style.display=text ? 'block' : 'none';
      }
      function updateResources() {
        const moneyElement = document.getElementById('money');
        const weaponElement = document.getElementById('weapon');
        if (moneyElement) moneyElement.textContent = '$' + money;
        ammo=selectedWeapon==='none'?0:(ammoByWeapon[selectedWeapon]||0);
        hasWeapon=selectedWeapon!=='none'&&inventory.length>0;
        if (weaponElement) weaponElement.textContent = selectedWeapon==='none'?'—':ammo+'/'+weaponDefinitions[selectedWeapon].capacity;
        updateWeaponHUD();
      }
      function updateWeaponHUD() {
        const icon=document.getElementById('weaponIcon'),definition=weaponDefinitions[selectedWeapon]||unarmedDefinition;
        if(icon){icon.innerHTML=definition?definition.icon:'';icon.style.display=definition?'':'none';}
        const stat=document.getElementById('weaponStat');if(stat)stat.title=definition.name+' · Tab';
      }
      function availableWeapons() {
        const owned=new Set(inventory.map(item=>item.type||(item.slot==='pistol'?'pistol':'rifle')));
        return ['none',...Object.keys(weaponDefinitions).filter(type=>owned.has(type))];
      }
      function renderWheelSelection() {
        if(!wheelSlots)return;
        wheelSlots.querySelectorAll('.wheelSegment').forEach((segment,i)=>segment.classList.toggle('selected',i===wheelIndex));
        const type=wheelChoices[wheelIndex],definition=type==='none'?unarmedDefinition:weaponDefinitions[type];
        const name=document.getElementById('wheelName'),ammoText=document.getElementById('wheelAmmo');
        if(name)name.textContent=definition?definition.name:'Нет оружия';
        if(ammoText)ammoText.textContent=type==='none'?'Без оружия':(ammoByWeapon[type]||0)+' / '+definition.capacity;
      }
      function renderWeaponWheel() {
        wheelChoices=availableWeapons();if(wheelIndex>=wheelChoices.length)wheelIndex=0;
        if(!wheelSlots)return;
        const count=wheelChoices.length,center=200,outer=170,inner=82;
        const point=(radius,angle)=>({x:center+Math.cos(angle)*radius,y:center+Math.sin(angle)*radius});
        wheelSlots.innerHTML=wheelChoices.map((type,i)=>{
          const mid=-Math.PI/2+i*Math.PI*2/count;let path;
          if(count===1){
            path='M200 30 A170 170 0 1 1 200 370 A170 170 0 1 1 200 30 M200 118 A82 82 0 1 0 200 282 A82 82 0 1 0 200 118 Z';
          }else{
            const start=mid-Math.PI/count+.025,end=mid+Math.PI/count-.025;
            const a=point(outer,start),b=point(outer,end),c=point(inner,end),d=point(inner,start);
            path=`M${a.x} ${a.y} A${outer} ${outer} 0 0 1 ${b.x} ${b.y} L${c.x} ${c.y} A${inner} ${inner} 0 0 0 ${d.x} ${d.y} Z`;
          }
          const iconPoint=point(126,mid),scale=count===1?1.05:.88;
          const definition=type==='none'?unarmedDefinition:weaponDefinitions[type];
          return `<g class='wheelSegment' data-wheel='${type}' tabindex='0'><path class='sector' d='${path}' fill-rule='evenodd'/><g class='gunIcon' transform='translate(${iconPoint.x-48*scale} ${iconPoint.y-24*scale}) scale(${scale})'>${definition.icon}</g></g>`;
        }).join('');
        wheelSlots.querySelectorAll('[data-wheel]').forEach((segment,i)=>{
          segment.addEventListener('pointerenter',()=>{wheelIndex=i;renderWheelSelection();});
          segment.addEventListener('click',()=>{wheelIndex=i;closeWeaponWheel(true);});
          segment.addEventListener('keydown',event=>{if(event.code==='Enter'){event.preventDefault();wheelIndex=i;closeWeaponWheel(true);}});
        });
        renderWheelSelection();
      }
      function openWeaponWheel() {
        if(weaponWheelOpen||cutscene||(state!=='onFoot'&&state!=='driving'))return false;
        setAiming(false);
        weaponWheelOpen=true;resetMobileControls();for(const code of Object.keys(keys))keys[code]=false;
        wheelChoices=availableWeapons();wheelIndex=Math.max(0,wheelChoices.indexOf(selectedWeapon));
        if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock();
        if(weaponWheelElement)weaponWheelElement.classList.add('active');renderWeaponWheel();setPrompt('');return true;
      }
      function closeWeaponWheel(apply=false) {
        if(!weaponWheelOpen)return false;
        if(apply&&wheelChoices[wheelIndex])selectWeapon(wheelChoices[wheelIndex]);
        weaponWheelOpen=false;if(weaponWheelElement)weaponWheelElement.classList.remove('active');return true;
      }
      function toggleWeaponWheel() {return weaponWheelOpen?closeWeaponWheel(true):openWeaponWheel();}
      function selectWeapon(type) {
        if(type!=='none'&&!inventory.some(item=>(item.type||(item.slot==='pistol'?'pistol':'rifle'))===type))return false;
        selectedWeapon=type;Characters.syncEquipment(player,inventory,type);updateResources();return true;
      }
      function openWeaponShop() {
        if(state!=='onFoot'||cutscene||Math.hypot(player.root.position.x-weaponPoint.x,player.root.position.z-weaponPoint.z)>2.6)return false;
        setAiming(false);
        state='weaponShop';for(const code of Object.keys(keys))keys[code]=false;
        if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock();
        if(weaponShopElement)weaponShopElement.classList.add('active');setPrompt('');return true;
      }
      function closeWeaponShop() {if(state==='weaponShop')state='onFoot';if(weaponShopElement)weaponShopElement.classList.remove('active');}
      function buyWeapon(type) {
        if(state!=='weaponShop'||!weaponDefinitions[type])return false;
        const owned=inventory.some(item=>(item.type||(item.slot==='pistol'?'pistol':'rifle'))===type);
        if(owned){showNotice('ЭТО ОРУЖИЕ УЖЕ ЕСТЬ',2);return false;}
        if(inventory.length>=Object.keys(weaponDefinitions).length){showNotice('ЛИМИТ ОРУЖИЯ',2);return false;}
        const definition=weaponDefinitions[type];
        if(money<definition.price){showNotice('НЕДОСТАТОЧНО ДЕНЕГ',2);return false;}
        money-=definition.price;inventory.push({slot:definition.slot,type});ammoByWeapon[type]=definition.capacity;
        selectWeapon(type);closeWeaponShop();showNotice(definition.name.toUpperCase()+' КУПЛЕН · ОН В РУКАХ РОХИТА',3);return true;
      }
      function updateHealth() {
        const healthElement = document.getElementById('health');
        if (healthElement) healthElement.style.width = health + '%';
      }
      function showNotice(text, duration = 2.6) {
        notice = text; noticeTime = duration; setPrompt(text);
      }
      function renderBankHeist() {
        if(!bankHeist)return;
        if(bankNeedle)bankNeedle.style.left=(bankHeist.cursor*100)+'%';
        if(bankZone){bankZone.style.left=(bankHeist.zoneStart*100)+'%';bankZone.style.width=(bankHeist.zoneWidth*100)+'%';}
        if(bankTime){bankTime.textContent=bankHeist.timeLeft.toFixed(1)+' с';bankTime.classList.toggle('urgent',bankHeist.timeLeft<=3);}
        const dots=document.querySelectorAll('#bankHits i');
        dots.forEach((dot,i)=>dot.classList.toggle('hit',i<bankHeist.hits));
      }
      function closeBankHeist() {
        bankHeist=null;state='onFoot';keys.Space=false;
        if(bankElement)bankElement.classList.remove('active');
      }
      function startBankHeist() {
        if(state!=='onFoot'||cutscene||Math.hypot(player.root.position.x-bankPoint.x,player.root.position.z-bankPoint.z)>2.25)return false;
        if(elapsed<bankCooldownUntil){showNotice('СЕЙФ ПУСТ · Попробуйте позже',2);return false;}
        setAiming(false);
        state='bank';bankHeist={hits:0,cursor:.08,direction:1,speed:.56,zoneStart:.38,zoneWidth:.19,timeLeft:10};
        for(const code of Object.keys(keys))keys[code]=false;
        if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock();
        if(bankElement)bankElement.classList.add('active');renderBankHeist();setPrompt('');return true;
      }
      function finishBankHeist(success) {
        if(!bankHeist)return;
        const hits=bankHeist.hits;
        bankCooldownUntil=elapsed+45;bankAlarmUntil=elapsed+30;
        closeBankHeist();addWanted('bank',null,4);
        if(success){money+=5000;updateResources();showNotice('СЕЙФ ВЗЛОМАН · +$5000 · УХОДИТЕ ИЗ РАЙОНА!',4);}
        else{
          const salvage=hits*100;
          money+=salvage;updateResources();
          showNotice(salvage?'ВЗЛОМ ПРЕРВАН · +$'+salvage+' · ПОЛИЦИЯ УЖЕ В ПУТИ':'ОШИБКА ВЗЛОМА · СИГНАЛИЗАЦИЯ · ДЕНЬГИ НЕ ПОЛУЧЕНЫ',4);
        }
      }
      function bankAttempt() {
        if(state!=='bank'||!bankHeist)return false;
        const hit=bankHeist.cursor>=bankHeist.zoneStart&&bankHeist.cursor<=bankHeist.zoneStart+bankHeist.zoneWidth;
        if(!hit){finishBankHeist(false);return false;}
        bankHeist.hits++;
        if(bankHeist.hits>=3){finishBankHeist(true);return true;}
        bankHeist.zoneWidth=.19-bankHeist.hits*.025;
        bankHeist.zoneStart=.06+Math.random()*(.88-bankHeist.zoneWidth);
        bankHeist.speed+=.15;renderBankHeist();return true;
      }
      function updateBank(dt) {
        if(!bankHeist)return;
        bankHeist.timeLeft=Math.max(0,bankHeist.timeLeft-dt);
        if(bankHeist.timeLeft<=0){finishBankHeist(false);return;}
        bankHeist.cursor+=bankHeist.direction*bankHeist.speed*dt;
        if(bankHeist.cursor>=1){bankHeist.cursor=1;bankHeist.direction=-1;}
        else if(bankHeist.cursor<=0){bankHeist.cursor=0;bankHeist.direction=1;}
        renderBankHeist();
      }
      function currentInteraction() {
        if(state!=='onFoot')return null;
        if(deliveryMission.status==='available'&&Math.hypot(player.root.position.x-homeSpawn.x,player.root.position.z-homeSpawn.z)<2.8)
          return {type:'deliveryStart',prompt:'Нажмите E, чтобы взять поручение'};
        if(deliveryMission.status==='active'&&Math.hypot(player.root.position.x-deliveryPoint.x,player.root.position.z-deliveryPoint.z)<2.8)
          return {type:'deliveryEnd',prompt:'Нажмите E, чтобы передать посылку'};
        if(Math.hypot(player.root.position.x-bankPoint.x,player.root.position.z-bankPoint.z)<2.25)
          return {type:'bank',prompt:elapsed<bankCooldownUntil?'Сейф пуст · попробуйте позже':'Нажмите E для ограбления'};
        if(Math.hypot(player.root.position.x-weaponPoint.x,player.root.position.z-weaponPoint.z)<2.6)
          return {type:'weaponShop',prompt:'Нажмите E, чтобы купить'};
        for(let i=0;i<clubVIPs.length;i++){
          const vip=clubVIPs[i];
          if(Math.hypot(player.root.position.x-vip.x,player.root.position.z-vip.z)<1.55)
            return {type:'vip',index:i,prompt:'Нажмите E для VIP · $500'};
        }
        return null;
      }
      function performInteraction() {
        if(cutscene)return;
        if(state==='privateDance'){finishPrivateDance();return;}
        if(state==='weaponShop'){closeWeaponShop();return;}
        if(state!=='onFoot')return;
        const interaction=currentInteraction();if(!interaction)return;
        if(interaction.type==='deliveryStart'){
          deliveryMission.status='active';
          if(missionElement)missionElement.classList.add('active');
          startCutscene('mission');
        }
        else if(interaction.type==='deliveryEnd'){
          deliveryMission.status='complete';money+=750;updateResources();
          if(missionElement)missionElement.classList.remove('active');
          showNotice('ПОСЫЛКА ДОСТАВЛЕНА · НАГРАДА $750',4);
        }
        else if(interaction.type==='bank')startBankHeist();
        else if(interaction.type==='vip')startPrivateDance(interaction.index);
        else if(interaction.type==='weaponShop')openWeaponShop();
      }
      function performVehicleAction() {
        if(state==='onFoot'&&!currentInteraction())startHijack(nearestCar());
        else if(state==='driving')exitCar();
      }
      function renderPrivateDance() {
        if(!privateDance||!clubElement)return;
        const seconds=Math.max(0,Math.ceil(privateDance.timeLeft));
        clubElement.textContent='VIP · '+privateDance.vip.name+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+
          ' · T — чаевые $100 (+15 с) · Esc — выйти';
      }
      function startPrivateDance(index=0) {
        if(state!=='onFoot'||cutscene)return false;
        const vip=clubVIPs[index];if(!vip||Math.hypot(player.root.position.x-vip.x,player.root.position.z-vip.z)>1.7)return false;
        if(money<500){showNotice('VIP · Нужно $500',2);return false;}
        const dancer=clubDancers[6+index];if(!dancer){showNotice('VIP-комната сейчас занята',2);return false;}
        money-=500;updateResources();
        setAiming(false);
        privateDance={time:0,timeLeft:40,dancer,index,vip,wave:0,cameraStart:cam.position.clone()};
        state='privateDance';for(const code of Object.keys(keys))keys[code]=false;resetMobileControls();
        if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock();
        player.root.position.set(vip.seatX,groundAt(vip.seatX,vip.seatZ)-.33,vip.seatZ);
        player.root.rotation.set(0,Math.PI/2,0);player.anim='seatedRest';
        Object.assign(player.cur,Characters.pose('seatedRest',0));
        dancer.root.position.set(vip.dancerX,groundAt(vip.dancerX,vip.dancerZ),vip.dancerZ);
        dancer.root.rotation.y=-Math.PI/2;dancer.anim='sway';
        if(clubElement)clubElement.classList.add('active');setPrompt('');renderPrivateDance();
        Characters.update(player,elapsed,.25);Characters.update(dancer,elapsed,.25);
        return true;
      }
      function restorePrivateDance() {
        if(!privateDance)return;
        const dance=privateDance,vip=dance.vip,dancer=dance.dancer;
        privateDance=null;if(clubElement)clubElement.classList.remove('active');
        player.root.position.set(vip.returnX,groundAt(vip.returnX,vip.returnZ),vip.returnZ);
        player.root.rotation.set(0,Math.PI/2,0);player.anim='idle';Object.assign(player.cur,Characters.pose('idle',0));
        dancer.root.position.set(vip.idleX,groundAt(vip.idleX,vip.idleZ),vip.idleZ);
        dancer.root.rotation.y=Math.PI/2;dancer.anim='idle';Object.assign(dancer.cur,Characters.pose('idle',0));
        Characters.update(player,elapsed,.25);Characters.update(dancer,elapsed,.25);
      }
      function finishPrivateDance() {
        if(!privateDance)return;
        restorePrivateDance();state='onFoot';updateCamera(0,true);showNotice('VIP-ТАНЕЦ ЗАВЕРШЁН',2);
      }
      function tipPrivateDance() {
        if(state!=='privateDance'||!privateDance)return false;
        if(money<100){showNotice('НЕ ХВАТАЕТ НА ЧАЕВЫЕ · $100',2);return false;}
        money-=100;privateDance.timeLeft+=15;privateDance.wave=1.6;updateResources();renderPrivateDance();
        showNotice('ЧАЕВЫЕ $100 · ВРЕМЯ +15 СЕКУНД',2);return true;
      }
      function updateClub(dt) {
        const pulse=Math.pow(1-((elapsed*126/60)%1),3);
        const nearClub=Math.hypot(player.root.position.x-clubPoint.x,player.root.position.z-clubPoint.z)<140;
        for(let i=0;i<clubDancers.length;i++){
          const dancer=clubDancers[i],show=dancer.clubShow,p=dancer.root.position;
          dancer.root.visible=nearClub;if(!nearClub)continue;
          if(privateDance&&privateDance.dancer===dancer)continue;
          if(show.kind==='poleDance'){
            const angle=elapsed*.7+show.ph;
            p.set(clubPoint.x+show.cx+Math.sin(angle)*.5,groundAt(p.x,p.z)+show.y,clubPoint.z+show.cz+Math.cos(angle)*.5);
            dancer.root.rotation.y=angle+Math.PI;dancer.anim='poleDance';
          }else if(show.vip===undefined){
            dancer.anim=show.kind;p.set(clubPoint.x+show.x,groundAt(p.x,p.z)+show.y,clubPoint.z+show.z);
            dancer.root.rotation.y=show.yaw+Math.sin(elapsed*.6+show.x)*.5;
          }else dancer.anim='idle';
          dancer.look=clamp(angleDelta(Math.atan2(cam.position.x-p.x,cam.position.z-p.z),dancer.root.rotation.y),-.9,.9);
          Characters.update(dancer,elapsed+(show.ph||0),dt);
        }
        if(!clubBuilding)return;
        if(!nearClub)return;
        const data=clubBuilding.userData;
        data.tileMats.forEach((material,i)=>{material.emissive.setHSL((elapsed*.12+i*.25)%1,1,.5);material.emissiveIntensity=.35+.9*pulse*(i%2?1:.6);});
        data.facadeNeon.forEach((material,i)=>{material.emissiveIntensity=1.6+1.4*pulse*(i?.75:1);});
        data.screenM.emissiveIntensity=1+.6*pulse;
        data.ball.rotation.y+=dt*.8;data.ball.scale.setScalar(1+.05*pulse);
        data.beams.forEach((beam,i)=>{beam.rotation.z=Math.sin(elapsed*.9+i*1.3)*.6;beam.rotation.x=Math.cos(elapsed*.7+i)*.5;});
        data.lights.forEach((light,i)=>{light.position.set(Math.sin(elapsed*.6+i*1.6)*7,3.4,Math.cos(elapsed*.5+i*1.7)*5);light.intensity=1+1.6*pulse;});
        data.clubLight.intensity=.55+.35*pulse;
      }
      function updatePrivateDance(dt) {
        if(!privateDance){state='onFoot';return;}
        const dance=privateDance,vip=dance.vip,dancer=dance.dancer;
        dance.time+=dt;dance.timeLeft-=dt;dance.wave=Math.max(0,dance.wave-dt);
        if(dance.timeLeft<=0){finishPrivateDance();return;}
        updateClub(dt);noticeTime=Math.max(0,noticeTime-dt);
        const moves=['sway','dance3','sway','dance'];
        dancer.anim=dance.wave>0?'wave':moves[Math.floor(dance.time/6)%moves.length];
        dancer.root.position.set(vip.dancerX+Math.sin(dance.time*.5)*.25,groundAt(vip.dancerX,vip.dancerZ),vip.dancerZ+Math.sin(dance.time*.35)*.3);
        dancer.root.rotation.y=-Math.PI/2+Math.sin(dance.time*.8)*.45;
        dancer.look=clamp(angleDelta(Math.atan2(cam.position.x-dancer.root.position.x,cam.position.z-dancer.root.position.z),dancer.root.rotation.y),-.9,.9);
        player.anim='seatedRest';Characters.update(player,elapsed,dt);Characters.update(dancer,elapsed,dt);
        const roof=enterables.find(entry=>entry.contains===clubBuilding?.userData.contains);if(roof)roof.roof.visible=false;
        cameraTarget.set(clubPoint.x-15.4,1.28,vip.seatZ);
        cameraGoal.set(clubPoint.x-12.4,1.7,vip.seatZ+1.7);
        cam.position.lerp(cameraGoal,1-Math.exp(-dt*4));cam.lookAt(cameraTarget);focus.set(vip.dancerX,0,vip.dancerZ);
        renderPrivateDance();updatePolice(dt);
      }
      const patrolRoutes=[
        [{x:-5,z:-40},{x:-5,z:5},{x:45,z:5},{x:45,z:-45}],
        [{x:100,z:-40},{x:100,z:65},{x:160,z:65},{x:160,z:-45}],
        [{x:-110,z:-40},{x:-110,z:65},{x:-40,z:65},{x:-40,z:-45}]
      ];
      function createPoliceCar(x,z,heading,reserve=false) {
        const car=Characters.buildCar(0x24578c);
        Object.assign(car,{speed:0,steer:0,spin:0,doorAmount:0,reserve,mode:reserve?'parked':'patrol',
          path:null,pathIndex:0,sees:false,lastSeen:-Infinity,routeIndex:1,nextRouteRepath:0,searchTime:0,
          homeX:x,homeZ:z,homeHeading:heading,avoidDirection:1,health:100,destroyed:false,lastHitAt:-Infinity,lastRamAt:-Infinity,lastShot:-Infinity});
        const white=new THREE.MeshStandardMaterial({color:0xf1f1ed,roughness:.65});
        for(const side of[-1,1]){
          const panel=new THREE.Mesh(new THREE.BoxGeometry(.035,.38,1.25),white);
          panel.position.set(side*.84,.65,-.05);car.inner.add(panel);
        }
        const bar=new THREE.Mesh(new THREE.BoxGeometry(.9,.07,.24),new THREE.MeshStandardMaterial({color:0x20252a,roughness:.5}));
        bar.position.set(0,1.82,-.15);car.inner.add(bar);
        const red=new THREE.Mesh(new THREE.BoxGeometry(.38,.13,.22),new THREE.MeshStandardMaterial({color:0xff3030,emissive:0xff2020,emissiveIntensity:.1}));
        const blue=new THREE.Mesh(new THREE.BoxGeometry(.38,.13,.22),new THREE.MeshStandardMaterial({color:0x3080ff,emissive:0x2050ff,emissiveIntensity:.1}));
        red.position.set(-.23,1.9,-.15);blue.position.set(.23,1.9,-.15);car.inner.add(red,blue);
        car.red=red.material;car.blue=blue.material;
        car.root.position.set(x,groundAt(x,z),z);car.root.rotation.y=heading;
        car.root.name=reserve?'Полиция · выезд из участка':'Полиция · патруль';
        scene.add(car.root);policeCars.push(car);applyCar(car);captureVehicleState(car);return car;
      }
      function spawnPoliceFleet() {
        patrolRoutes.forEach((route,i)=>{
          const point=route[0],next=route[1],car=createPoliceCar(point.x,point.z,Math.atan2(next.x-point.x,next.z-point.z));
          car.route=route;car.routeIndex=1;
        });
        const reserves=station.reservePlaces||[[-11.6,14],[-11.6,18],[-11.6,32]];
        reserves.forEach((place,i)=>{
          const car=createPoliceCar(place[0],place[1],-Math.PI/2,true);car.reserveIndex=i;car.dispatchAt=Infinity;
        });
      }
      function spawnPedestrians() {
        const walks=[
          [-28,10.4,-8,10.4],[5,10.4,25,10.4],[38,-.4,62,-.4],[-10.9,15,-10.9,30],
          [.9,38,.9,55],[-30,30,-12,30],[-45,40,-25,40],[49.9,10,49.9,28],
          [72,10.4,88,10.4],[-70,10.4,-52,10.4]
        ];
        walks.forEach((walk,i)=>{
          const config=Object.assign({},Characters.CHARS[i%6+1],{name:'Пешеход '+(i+1)});
          const actor=makeActor(config,'walk');
          actor.walkA={x:walk[0],z:walk[1]};actor.walkB={x:walk[2],z:walk[3]};actor.walkTarget=1;
          actor.callTimer=0;actor.callCooldown=0;actor.hitTimer=0;actor.health=100;actor.down=false;actor.root.position.set(walk[0],groundAt(walk[0],walk[1]),walk[1]);
          resolveCollisions(actor.root.position,.3);pedestrians.push(actor);
        });
      }
      function clearWanted(silent=false) {
        const hadWanted=wantedLevel>0;
        wantedLevel=0;crime=null;lastPoliceSight=-Infinity;
        const wantedElement=document.getElementById('wanted');
        const starsElement=document.getElementById('stars');
        if (wantedElement) wantedElement.classList.remove('active');
        if (starsElement) starsElement.textContent='☆☆☆☆☆☆';
        for(const car of policeCars){
          car.sees=false;car.lastSeen=-Infinity;car.path=null;car.dispatchAt=Infinity;
          if(car.reserve){
            if(car.mode==='parked'||car.mode==='dispatchPending')car.mode='parked';
            else{car.mode='return';setPolicePath(car,car.homeX,car.homeZ);}
          }else{
            car.mode='patrol';
            let best=1,distance=Infinity;
            car.route.forEach((p,i)=>{const d=Math.hypot(p.x-car.root.position.x,p.z-car.root.position.z);if(d<distance){distance=d;best=i;}});
            car.routeIndex=best;
          }
        }
        if(hadWanted&&!silent)showNotice('РОЗЫСК ПРЕКРАЩЁН · Полиция потеряла след',3);
      }
      function dispatchSwat() {
        let units=policeCars.filter(car=>car.swat);
        if(!units.length){
          const places=station.swatPlaces||[[-11.6,38],[-11.6,44]];
          units=places.map((place,i)=>{
            const car=createPoliceCar(place[0],place[1],-Math.PI/2,true);
            car.swat=true;car.reserveIndex=3+i;car.root.name='СПЕЦНАЗ · тактическая группа';
            const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=64;
            const context=labelCanvas.getContext('2d');context.fillStyle='#111820';context.fillRect(0,0,256,64);
            context.strokeStyle='#d9e3e8';context.lineWidth=3;context.strokeRect(3,3,250,58);context.fillStyle='#f2f5f6';
            context.font='bold 34px sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillText('SWAT · СПЕЦНАЗ',128,34);
            const texture=new THREE.CanvasTexture(labelCanvas);texture.encoding=THREE.sRGBEncoding;
            for(const side of[-1,1]){
              const label=new THREE.Mesh(new THREE.PlaneGeometry(1.55,.39),new THREE.MeshBasicMaterial({map:texture}));
              label.position.set(side*.86,.88,-.05);label.rotation.y=side*Math.PI/2;car.inner.add(label);
            }
            const ram=new THREE.Mesh(new THREE.BoxGeometry(1.8,.18,.18),new THREE.MeshStandardMaterial({color:0x151a1e,metalness:.75,roughness:.4}));
            ram.position.set(0,.52,2.85);car.inner.add(ram);captureVehicleState(car);return car;
          });
        }
        units.forEach((car,i)=>{
          if(car.mode==='parked'){car.mode='dispatchPending';car.dispatchAt=elapsed+4+i*2;}
          else if(car.mode==='return'){car.mode='search';car.path=null;car.searchTime=0;}
        });
      }
      function addWanted(source='patrol',observer=null,level=1) {
        if(wantedLevel>=level)return;
        const previous=wantedLevel;wantedLevel=clamp(level,1,6);
        lastPoliceSight=elapsed;lastKnownPosition.copy(player.root.position);
        if(crime)crime.reported=true;
        const wantedElement=document.getElementById('wanted');
        const starsElement=document.getElementById('stars');
        if(wantedElement)wantedElement.classList.add('active');
        if(starsElement)starsElement.textContent='★'.repeat(wantedLevel)+'☆'.repeat(6-wantedLevel);
        for(const car of policeCars){
          if(car.reserve){
            if(car.mode==='parked'){
              car.mode='dispatchPending';
              car.dispatchAt=elapsed+10+Math.min(car.reserveIndex,2)+Math.random()*Math.max(1,4-Math.min(car.reserveIndex,2));
            }else if(car.mode==='return'){car.mode='search';car.path=null;}
          }else if(car!==observer){car.mode='search';car.path=null;car.searchTime=0;}
        }
        if(observer){observer.mode='chase';observer.path=null;observer.lastSeen=elapsed;}
        if(wantedLevel>=4)dispatchSwat();
        const message=source==='bank'?'СИГНАЛИЗАЦИЯ БАНКА · ВЫЗВАНЫ ПОЛИЦИЯ И СПЕЦНАЗ':
          source==='pedestrian'?'СВИДЕТЕЛЬ ВЫЗВАЛ ПОЛИЦИЮ':source==='assault'?'НАПАДЕНИЕ · ПОЛИЦИЯ ВЫЕХАЛА НА ВЫЗОВ':'ПАТРУЛЬ ЗАМЕТИЛ УГОН';
        showNotice(message,3);
      }
      const cutsceneElement=document.getElementById('cutscene');
      const cutsceneFade=document.getElementById('cutsceneFade');
      const cutsceneTitle=document.getElementById('cutsceneTitle');
      const closeFocus=new THREE.Vector3(),closeGoal=new THREE.Vector3();
      const closeNormal=new THREE.Vector3(),closeRight=new THREE.Vector3();
      const normalTarget=new THREE.Vector3(),normalGoal=new THREE.Vector3();
      const headQuaternion=new THREE.Quaternion();

      function arrestPlayer() { startCutscene('arrest'); }
      function respawnPlayer() { startCutscene('death'); }
      function startCutscene(kind) {
        if (cutscene || (kind!=='death' && kind!=='arrest' && kind!=='mission')) return;
        const missionIntro=kind==='mission';
        setAiming(false);
        if(bankHeist)closeBankHeist();
        if(state==='weaponShop')closeWeaponShop();
        if(weaponWheelOpen)closeWeaponWheel(false);
        if(privateDance)restorePrivateDance();
        if (activeCar) {
          const car=activeCar;
          car.speed=0; car.doorAmount=0; applyCar(car);
          carPoint(car,1.75,0,-.35,player.root.position);
          player.root.position.y=groundAt(player.root.position.x,player.root.position.z);
          player.root.rotation.y=car.root.rotation.y;
        }
        activeCar=null; hijack=null; state='cutscene'; verticalVelocity=0;
        for (const code of Object.keys(keys)) keys[code]=false;
        restorePlayerMaterials();
        player.look=0; player.root.rotation.x=0; player.root.rotation.z=0;
        player.anim=missionIntro?'idle':kind==='death'?'dead':'arrested';
        if (kind==='death') { health=0; updateHealth(); }
        cutscene={
          kind,time:0,relocated:false,fade:0,
          cameraStart:cam.position.clone(),
          targetStart:player.root.position.clone().add(new THREE.Vector3(0,1.15,0))
        };
        if (cutsceneTitle) cutsceneTitle.textContent=kind==='death'?'УБИТ':missionIntro?'ПОРУЧЕНИЕ · ДОСТАВКА':'ПОЙМАН';
        if (cutsceneFade) cutsceneFade.style.opacity='0';
        if (cutsceneTitle) cutsceneTitle.style.opacity='0';
        if (cutsceneElement) cutsceneElement.classList.add('active');
        setPrompt('');
        if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      }
      function updateCloseCamera() {
        player.root.updateMatrixWorld(true);
        closeFocus.set(0,.16,.035); player.head.localToWorld(closeFocus);
        player.head.getWorldQuaternion(headQuaternion);
        closeNormal.set(0,0,1).applyQuaternion(headQuaternion).normalize();
        closeRight.set(1,0,0).applyQuaternion(headQuaternion).normalize();
        closeGoal.copy(closeFocus).addScaledVector(closeNormal,.72).addScaledVector(closeRight,.48);
        closeGoal.y+=.08;
        closeGoal.y=Math.max(closeGoal.y,groundAt(closeGoal.x,closeGoal.z)+.22);
      }
      function resetVehiclesAndEffects() {
        activeCar=null;hijack=null;
        for(const effect of effects.splice(0)){
          scene.remove(effect.group);
          effect.group.traverse(object=>{
            if(object.geometry)object.geometry.dispose();
            if(object.material)(Array.isArray(object.material)?object.material:[object.material]).forEach(material=>material.dispose());
          });
        }
        for(const car of cars){
          car.root.traverse(object=>{if(car.initialMaterials.has(object))object.material=car.initialMaterials.get(object);});
          car.root.position.copy(car.initialPosition);car.root.rotation.set(0,car.initialRotation,0);
          car.traffic=car.initialTraffic?{...car.initialTraffic}:null;
          car.trafficSpeed=car.traffic?.baseSpeed??0;
          car.speed=0;car.steer=0;car.spin=0;car.doorAmount=0;car.health=100;car.destroyed=false;
          car.driverGone=false;car.root.visible=true;
          if(car.driver){
            car.driver.root.visible=true;car.driver.fleeing=false;car.driver.fleeTime=0;
            car.driver.anim='seated';Object.assign(car.driver.cur,Characters.pose('seated',0));
            seatPosition(car,car.driver,car.driver.root.position);car.driver.root.rotation.y=car.root.rotation.y;
          }
          applyCar(car);
        }
        for(const car of policeCars){
          car.root.traverse(object=>{if(car.initialMaterials.has(object))object.material=car.initialMaterials.get(object);});
          car.root.position.set(car.homeX,groundAt(car.homeX,car.homeZ),car.homeZ);
          car.root.rotation.set(0,car.homeHeading,0);car.root.visible=true;
          car.health=100;car.destroyed=false;car.speed=0;car.steer=0;car.spin=0;car.doorAmount=0;
          car.sees=false;car.lastSeen=-Infinity;car.path=null;car.searchTime=0;car.dispatchAt=Infinity;
          car.mode=car.reserve?'parked':'patrol';car.routeIndex=1;car.nextRouteRepath=0;
          if(car.red)car.red.emissiveIntensity=.08;
          if(car.blue)car.blue.emissiveIntensity=.08;
          applyCar(car);
        }
      }
      function advanceWorldTime(hours) {
        if(!api.time)return;
        const total=api.time.h+hours;
        api.time.day+=Math.floor(total/24);
        api.time.h=((total%24)+24)%24;
        skyTick(0);
      }
      function relocateForCutscene() {
        const death=cutscene.kind==='death', place=death?hospital:station;
        const doorX=place.doorX ?? (death?place.x:place.x+3.25);
        const doorZ=place.doorZ ?? (death?place.z-3.65:place.z);
        const destinationX=death?place.respawnX:place.arrestX;
        const destinationZ=death?place.respawnZ:place.arrestZ;
        const heading=place.releaseHeading ?? (death?Math.PI:Math.PI/2);
        cutscene.door=new THREE.Vector3(doorX,Math.max(.12,groundAt(doorX,doorZ)),doorZ);
        cutscene.destination=new THREE.Vector3(destinationX,groundAt(destinationX,destinationZ),destinationZ);
        cutscene.heading=heading; cutscene.relocated=true;
        activeCar=null; hijack=null; clearWanted(true);
        resetVehiclesAndEffects();advanceWorldTime(1);
        if (death) { health=100; updateHealth(); }
        else {
          money=0; ammo=0; Object.keys(ammoByWeapon).forEach(type=>ammoByWeapon[type]=0);selectedWeapon='none';hasWeapon=false; inventory.length=0;
          Characters.syncEquipment(player,inventory,'none'); updateResources();
        }
        restorePlayerMaterials();
        player.root.rotation.set(0,heading,0); player.root.position.copy(cutscene.door);
        player.anim='idle'; Object.assign(player.cur,Characters.pose('idle',0));
        Characters.update(player,elapsed,1);
        yaw=heading-Math.PI/2; pitch=.34; cameraDistance=5.2;
        updateCloseCamera(); cam.position.copy(closeGoal); cam.lookAt(closeFocus);
        focus.set(doorX,0,doorZ); skyTick(0);
      }
      function finishCutscene() {
        const kind=cutscene.kind,death=kind==='death';
        state='onFoot'; player.anim='idle'; player.root.rotation.x=0; player.root.rotation.z=0;
        Object.assign(player.cur,Characters.pose('idle',0));
        verticalVelocity=0; restorePlayerMaterials();
        Characters.update(player,elapsed,.25);
        cutscene=null;
        if (cutsceneElement) cutsceneElement.classList.remove('active');
        if (cutsceneFade) cutsceneFade.style.opacity='0';
        if (cutsceneTitle) cutsceneTitle.style.opacity='0';
        updateCamera(0,true);
        showNotice(death?'БОЛЬНИЦА · Здоровье восстановлено':kind==='mission'?'ДОСТАВЬТЕ ПОСЫЛКУ К ЧАЙНОЙ ЛАВКЕ':'ЗАДЕРЖАНИЕ · Полицейский участок',3);
      }
      function updateCutscene(dt) {
        if (!cutscene) return;
        cutscene.time+=dt;
        const t=cutscene.time;
        if(t>=2&&!cutscene.relocated&&cutscene.kind!=='mission')relocateForCutscene();
        if(cutscene.kind==='mission'){
          Characters.update(player,elapsed,dt);updateCloseCamera();
          const blend=ease(t/1.1);
          cam.position.lerpVectors(cutscene.cameraStart,closeGoal,blend);
          cameraTarget.lerpVectors(cutscene.targetStart,closeFocus,blend);
          cam.lookAt(cameraTarget);cutscene.fade=ease((t-3.1)/.4);
          if(cutsceneTitle)cutsceneTitle.style.opacity=String(1-ease((t-3.25)/.4));
          if(t>=3.8){finishCutscene();return;}
        }else if (!cutscene.relocated) {
          Characters.update(player,elapsed,dt); updateCloseCamera();
          const blend=ease(t/.95);
          cam.position.lerpVectors(cutscene.cameraStart,closeGoal,blend);
          cameraTarget.lerpVectors(cutscene.targetStart,closeFocus,blend);
          cam.lookAt(cameraTarget);
          cutscene.fade=ease((t-1.25)/.75);
          if (cutsceneTitle) cutsceneTitle.style.opacity=String(ease((t-.12)/.35));
        } else {
          const rt=t-2, move=ease((rt-.12)/1.85);
          player.root.position.lerpVectors(cutscene.door,cutscene.destination,move);
          player.anim=rt<2.02?'walk':'idle';
          Characters.update(player,elapsed,dt); updateCloseCamera();
          normalTarget.copy(player.root.position); normalTarget.y+=1.15;
          const horizontal=Math.cos(pitch)*cameraDistance;
          normalGoal.set(
            player.root.position.x+Math.sin(yaw)*horizontal,
            normalTarget.y+Math.sin(pitch)*cameraDistance+.35,
            player.root.position.z+Math.cos(yaw)*horizontal
          );
          const blend=ease((rt-.18)/2.35);
          cam.position.lerpVectors(closeGoal,normalGoal,blend);
          cameraTarget.lerpVectors(closeFocus,normalTarget,blend); cam.lookAt(cameraTarget);
          cutscene.fade=1-ease(rt/.85);
          if (cutsceneTitle) cutsceneTitle.style.opacity=String(1-ease(rt/.5));
          if (rt>=2.65) { finishCutscene(); return; }
        }
        focus.set(player.root.position.x,0,player.root.position.z);
        if (cutsceneFade) cutsceneFade.style.opacity=String(cutscene.fade);
      }
      function damagePlayer(amount) {
        if (cutscene || health <= 0 || amount <= 0) return;
        health = clamp(health-amount,0,100); updateHealth();
      }
      function policeObstacle(x,z,radius,ignore) {
        for(const box of boxes)if(Math.hypot(x-box.x,z-box.z)<radius+box.r)return true;
        for(const wall of walls){
          const nx=clamp(x,wall.x-wall.hx,wall.x+wall.hx),nz=clamp(z,wall.z-wall.hz,wall.z+wall.hz);
          if(Math.hypot(x-nx,z-nz)<radius)return true;
        }
        for(const other of cars.concat(policeCars)){
          if(other===ignore||(other===activeCar&&wantedLevel>0))continue;
          const dx=x-other.root.position.x,dz=z-other.root.position.z,c=Math.cos(other.root.rotation.y),s=Math.sin(other.root.rotation.y);
          const lx=c*dx-s*dz,lz=s*dx+c*dz;
          if(Math.abs(lx)<1.12+radius&&Math.abs(lz)<2.65+radius)return true;
        }
        return false;
      }
      function drivePolice(car,originalTarget,dt,maxSpeed) {
        const position=car.root.position;
        let target=originalTarget;
        if(car.avoidTarget){
          car.avoidTimer-=dt;
          if(Math.hypot(car.avoidTarget.x-position.x,car.avoidTarget.z-position.z)<.9||car.avoidTimer<=0)car.avoidTarget=null;
          else target=car.avoidTarget;
        }
        const dx=target.x-position.x,dz=target.z-position.z,distance=Math.hypot(dx,dz);
        if(distance<.05)return distance;
        let heading=car.root.rotation.y,desired=Math.atan2(dx,dz),speed=maxSpeed;
        const probe=4.1+Math.min(2,car.speed*.3),fx=Math.sin(heading),fz=Math.cos(heading);
        const blockedAhead=policeObstacle(position.x+fx*probe,position.z+fz*probe,1.05,car);
        if(blockedAhead&&!car.avoidTarget){
          const options=[];
          for(const offset of [-.35,.35,-.65,.65,-.95,.95,-1.25,1.25,-1.57,1.57]){
            const sideHeading=heading+offset,x=position.x+Math.sin(sideHeading)*(probe+.8),z=position.z+Math.cos(sideHeading)*(probe+.8);
            if(policeObstacle(x,z,1.05,car)||!onLand(x,z,.8)||(car.mode==='patrol'&&!nearRoad(x,z,1.5)))continue;
            options.push({direction:Math.sign(offset),x,z,turn:Math.abs(angleDelta(desired,sideHeading))});
          }
          options.sort((a,b)=>a.turn-b.turn);
          if(options.length){
            const option=options[0];car.avoidDirection=option.direction;
            car.avoidTarget={x:option.x,z:option.z};car.avoidTimer=3.4;
            target=car.avoidTarget;desired=Math.atan2(target.x-position.x,target.z-position.z);
          }else speed=0;
        }
        if(car.avoidTarget)speed=Math.min(speed,2.8);
        const turnDifference=angleDelta(desired,heading);
        if(Math.abs(turnDifference)>.65)speed=Math.min(speed,1.7);
        if(distance<3&&activeCar)speed=Math.min(speed,2.2);
        car.speed+=(speed-car.speed)*(1-Math.exp(-dt*2.8));
        car.steer=clamp(turnDifference,-.45,.45);
        heading+=clamp(turnDifference,-dt*1.8,dt*1.8);car.root.rotation.y=heading;
        const nx=position.x+Math.sin(heading)*car.speed*dt,nz=position.z+Math.cos(heading)*car.speed*dt;
        const drivable=(x,z)=>onLand(x,z,.8)&&(car.mode!=='patrol'||nearRoad(x,z,1.5))&&!policeObstacle(x,z,1.05,car);
        if(drivable(nx,nz)){
          position.x=nx;position.z=nz;
        }else{
          const side=car.avoidDirection*Math.max(1.4,car.speed)*dt,sx=position.x+Math.cos(heading)*side,sz=position.z-Math.sin(heading)*side;
          if(drivable(sx,sz)){position.x=sx;position.z=sz;}
          else if(drivable(nx,position.z))position.x=nx;
          else if(drivable(position.x,nz))position.z=nz;
          car.speed*=.35;
        }
        position.y=groundAt(position.x,position.z);
        car.spin+=car.speed*dt/.429;applyCar(car);return distance;
      }
      function followPolicePath(car,dt,speed) {
        if(!car.path||car.pathIndex>=car.path.length)return true;
        let target=car.path[car.pathIndex];
        if(Math.hypot(target.x-car.root.position.x,target.z-car.root.position.z)<1.55){
          car.pathIndex++;
          if(car.pathIndex>=car.path.length){car.speed=0;applyCar(car);return true;}
          target=car.path[car.pathIndex];
        }
        drivePolice(car,target,dt,speed);return false;
      }
      function choosePoliceSearch(car) {
        for(let tries=0;tries<12;tries++){
          const node=roadGraph[(Math.random()*roadGraph.length)|0];
          if(Math.hypot(node.x-lastKnownPosition.x,node.z-lastKnownPosition.z)>38)continue;
          setPolicePath(car,node.x,node.z);car.searchTime=0;return;
        }
        const node=roadGraph[nearestRoadNode(lastKnownPosition.x,lastKnownPosition.z)];
        setPolicePath(car,node.x,node.z);car.searchTime=0;
      }
      function updatePedestrians(dt) {
        for(const actor of pedestrians){
          if(actor.down){actor.anim='dead';Characters.update(actor,elapsed,dt);continue;}
          if(actor.hitTimer>0){actor.hitTimer-=dt;actor.anim='scared';Characters.update(actor,elapsed,dt);continue;}
          actor.callCooldown=Math.max(0,actor.callCooldown-dt);
          if(actor.callTimer>0){
            actor.callTimer-=dt;actor.anim='phone';
            faceTo(actor,Math.atan2(player.root.position.x-actor.root.position.x,player.root.position.z-actor.root.position.z),dt,8);
            if(actor.callTimer<=0){actor.callCooldown=18;addWanted('pedestrian');actor.anim='idle';}
          }else{
            const target=actor.walkTarget?actor.walkB:actor.walkA,dx=target.x-actor.root.position.x,dz=target.z-actor.root.position.z,distance=Math.hypot(dx,dz);
            if(distance<.45)actor.walkTarget=1-actor.walkTarget;
            else{
              const step=Math.min(distance,.72*dt);
              actor.root.position.x+=dx/distance*step;actor.root.position.z+=dz/distance*step;
              actor.root.position.y=groundAt(actor.root.position.x,actor.root.position.z);
              actor.root.rotation.y=Math.atan2(dx,dz);actor.anim='walk';
            }
            if(crime&&!crime.reported&&wantedLevel===0&&actor.callCooldown<=0&&
              inVision(actor.root.position.x,actor.root.position.z,actor.root.rotation.y,player.root.position.x,player.root.position.z,20,Math.PI*2/3)){
              actor.callTimer=1.4;actor.anim='phone';
            }
          }
          Characters.update(actor,elapsed,dt);
        }
        if(crime&&elapsed>crime.expires&&!pedestrians.some(actor=>actor.callTimer>0))crime=null;
      }
      function policeShoot(car) {
        if(!activeCar||state!=='driving')return;
        car.lastShot=elapsed+.25*Math.random();
        const start=car.root.position.clone();start.y+=1.5;
        const end=activeCar.root.position.clone();end.y+=.8;
        const tracer=new THREE.Line(new THREE.BufferGeometry().setFromPoints([start,end]),new THREE.LineBasicMaterial({color:0xffb05a,transparent:true,opacity:.8}));
        scene.add(tracer);effects.push({kind:'shot',group:tracer,time:0});
        damageCar(activeCar,wantedLevel>=4?8:5);
        if(noticeTime<.2)showNotice('ПОЛИЦИЯ СТРЕЛЯЕТ ПО МАШИНЕ',1.2);
      }
      function policeRam(car) {
        if(!activeCar||elapsed-car.lastRamAt<1)return;
        car.lastRamAt=elapsed;
        const policeSpeed=Math.abs(car.speed),playerSpeed=Math.abs(activeCar.speed);
        damageCar(activeCar,8+policeSpeed*1.8);damageCar(car,4+playerSpeed*.8);
        if(policeSpeed>5)damagePlayer((policeSpeed-4)*1.5);
        activeCar.speed*=.78;car.speed*=.5;showNotice('ПОЛИЦИЯ ПЫТАЕТСЯ ОСТАНОВИТЬ МАШИНУ',1.5);
      }
      function policeContact(car,position,targetPosition) {
        if(wantedLevel<=0||car.mode==='return')return false;
        const distance=Math.hypot(position.x-targetPosition.x,position.z-targetPosition.z);
        if(car.sees&&wantedLevel>=3&&state==='driving'&&distance<45&&elapsed-car.lastShot>1.1)policeShoot(car);
        if(distance>4.4||lineBlocked(position.x,position.z,targetPosition.x,targetPosition.z))return false;
        if(activeCar){
          if((state==='driving'||state==='hijack')&&Math.abs(activeCar.speed)<1.2&&Math.abs(car.speed)<2.4){arrestPlayer();return true;}
          if(state==='driving'&&Math.abs(car.speed)>2)policeRam(car);
        }else if(state==='onFoot'){
          if(distance<3.5&&Math.abs(car.speed)>3)hitPlayerByCar(car,Math.sin(car.root.rotation.y),Math.cos(car.root.rotation.y),Math.abs(car.speed));
          else if(distance<2.25&&Math.abs(car.speed)<2.5){arrestPlayer();return true;}
        }
        return false;
      }
      function updatePolice(dt) {
        updatePedestrians(dt);
        const targetPosition=activeCar?activeCar.root.position:player.root.position;
        for(const car of policeCars){
          if(car.destroyed){car.speed=0;applyCar(car);continue;}
          const position=car.root.position;
          const active=car.mode!=='parked'&&car.mode!=='dispatchPending';
          car.sees=active&&inVision(position.x,position.z,car.root.rotation.y,targetPosition.x,targetPosition.z,POLICE_VIEW_RANGE,POLICE_VIEW_HALF,true);
          if(car.sees){
            if(crime&&!crime.reported)addWanted('patrol',car);
            if(wantedLevel>0){
              lastPoliceSight=elapsed;lastKnownPosition.copy(targetPosition);car.lastSeen=elapsed;
              if(car.mode!=='exiting')car.mode='chase';
            }
          }else if(wantedLevel>0&&car.mode==='chase'&&elapsed-car.lastSeen>.65){car.mode='search';car.path=null;car.searchTime=0;}

          if(car.mode==='dispatchPending'&&elapsed>=car.dispatchAt){
            car.mode='exiting';
            car.path=[{x:station.spawnX,z:car.homeZ},{x:station.spawnX,z:car.homeZ<station.z?(station.exitNorthZ??5):(station.exitSouthZ??35)}];car.pathIndex=0;
          }
          if(active&&policeContact(car,position,targetPosition))return;

          if(car.mode==='parked'||car.mode==='dispatchPending'){car.speed=0;applyCar(car);}
          else if(car.mode==='return'){
            if(followPolicePath(car,dt,5)){car.mode='parked';car.root.rotation.y=car.homeHeading;car.speed=0;applyCar(car);}
          }else if(car.mode==='exiting'){
            if(followPolicePath(car,dt,5)){car.mode=wantedLevel>0?'search':'return';car.path=null;}
          }else if(wantedLevel>0&&car.mode==='chase'){
            car.nextRouteRepath-=dt;
            if(!car.path||car.nextRouteRepath<=0){setPolicePath(car,targetPosition.x,targetPosition.z,true);car.nextRouteRepath=.45+Math.random()*.25;}
            followPolicePath(car,dt,11.2);
          }else if(wantedLevel>0){
            car.searchTime+=dt;
            if(!car.path||followPolicePath(car,dt,4.4)||car.searchTime>11)choosePoliceSearch(car);
          }else if(car.mode==='patrol'){
            if(!car.path){
              const point=car.route[car.routeIndex];setPolicePath(car,point.x,point.z);
            }
            if(followPolicePath(car,dt,5.4)){
              car.routeIndex=(car.routeIndex+1)%car.route.length;car.path=null;
            }
          }
          if(policeContact(car,position,targetPosition))return;
          const flashing=wantedLevel>0&&car.mode!=='parked'&&car.mode!=='dispatchPending'&&car.mode!=='return';
          const flash=Math.sin(elapsed*12)>0;
          car.red.emissiveIntensity=flashing?(flash?3:.15):.08;
          car.blue.emissiveIntensity=flashing?(flash?.15:3):.08;
        }
        if(wantedLevel>0&&elapsed-lastPoliceSight>=POLICE_LOSE_TIME)clearWanted();
      }
      function nearestCar() {
        let best=null, bestDistance=2.15;
        for (const car of cars) {
          if(car.destroyed)continue;
          const dx=player.root.position.x-car.root.position.x, dz=player.root.position.z-car.root.position.z;
          const c=Math.cos(car.root.rotation.y), s=Math.sin(car.root.rotation.y);
          const lx=c*dx-s*dz, lz=s*dx+c*dz;
          const distance=Math.hypot(Math.max(0,Math.abs(lx)-1.2),Math.max(0,Math.abs(lz)-2.8));
          if (distance<bestDistance) { bestDistance=distance; best=car; }
        }
        return best;
      }
      function startHijack(car) {
        if (!car || car.destroyed || state!=='onFoot') return;
        setAiming(false);car.traffic=null;
        crime={x:player.root.position.x,z:player.root.position.z,started:elapsed,expires:elapsed+14,reported:wantedLevel>0};
        ensureDriver(car); activeCar=car; state='hijack'; car.speed=0;
        if (car.driver && !car.driverGone) {
          car.driver.root.visible=true; car.driver.fleeing=false;
          seatPosition(car,car.driver,car.driver.root.position);
          car.driver.root.rotation.y=car.root.rotation.y;
          car.driver.anim='seated'; Object.assign(car.driver.cur,Characters.pose('seated',0));
        }
        hijack={ time:0, start:player.root.position.clone(), stand:carPoint(car,1.55,0,-.85,new THREE.Vector3()),
          ground:carPoint(car,1.25,0,-.25,new THREE.Vector3()) };
        hijack.stand.y=groundAt(hijack.stand.x,hijack.stand.z);
        hijack.ground.y=groundAt(hijack.ground.x,hijack.ground.z);
        player.anim='idle'; verticalVelocity=0; setPrompt('');
      }
      function exitCar() {
        if (state!=='driving' || !activeCar) return;
        setAiming(false);
        const car=activeCar;
        car.speed=0; car.doorAmount=0; applyCar(car);
        carPoint(car,1.75,0,-.35,player.root.position);
        player.root.position.y=groundAt(player.root.position.x,player.root.position.z);
        resolveCollisions(player.root.position,.32);
        player.root.position.y=groundAt(player.root.position.x,player.root.position.z);
        player.root.rotation.y=car.root.rotation.y;
        player.anim='idle'; verticalVelocity=0; cameraDistance=5.2; pitch=.34;
        state='onFoot'; activeCar=null; setPrompt('');
      }

      player.root.position.set(homeSpawn.x,groundAt(homeSpawn.x,homeSpawn.z),homeSpawn.z);
      player.root.rotation.y=homeSpawn.heading;
      const clubShow=[
        {name:'Диа',kind:'poleDance',cx:-2.2,cz:-5.8,y:.6,ph:0,base:2},
        {name:'Нейха',kind:'poleDance',cx:2.2,cz:-5.8,y:.6,ph:2.4,base:4},
        {name:'Ритика',kind:'dance3',x:-5.5,z:-1,y:.9,yaw:.5,base:6},
        {name:'Симран',kind:'dance2',x:5.5,z:-1,y:.9,yaw:-.5,base:2},
        {name:'Анжали',kind:'dance',x:-1.7,z:2.3,y:0,yaw:.25,base:4},
        {name:'Пуджа',kind:'dance2',x:1.7,z:2.5,y:0,yaw:-.25,base:6},
        {name:'Ишита',kind:'idle',x:-14.6,z:-3,y:0,yaw:Math.PI/2,base:2,vip:0},
        {name:'Мира',kind:'idle',x:-14.6,z:5.6,y:0,yaw:Math.PI/2,base:6,vip:1}
      ];
      clubShow.forEach((show,i)=>{
        const config=Object.assign({},Characters.CHARS[show.base],{name:show.name});
        const x=clubPoint.x+(show.cx??show.x),z=clubPoint.z+(show.cz??show.z);
        const dancer=makeActor(config,show.kind);
        dancer.root.position.set(x,groundAt(x,z)+show.y,z);dancer.root.rotation.y=show.yaw||0;
        dancer.clubIndex=i;dancer.clubShow=show;dancer.vipIndex=show.vip;
        Object.assign(dancer.cur,Characters.pose(show.kind,show.ph||0));clubDancers.push(dancer);
      });
      spawnCars();
      spawnPoliceFleet();
      spawnPedestrians();

      let yaw = homeSpawn.cameraYaw??(homeSpawn.heading-Math.PI);
      let pitch = 0.34;
      let cameraDistance = 5.2;
      let verticalVelocity = 0;
      let elapsed = 0;
      let previousTime = performance.now(), frameNo = 0, gameRunning = false;

      addEventListener('keydown', event => {
        if(missionLock)return;
        if (cutscene) {
          if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(event.code)) event.preventDefault();
          return;
        }
        if(weaponWheelOpen){
          event.preventDefault();
          if(!event.repeat&&(event.code==='Tab'||event.code==='Enter'))closeWeaponWheel(true);
          else if(!event.repeat&&event.code==='Escape')closeWeaponWheel(false);
          else if(!event.repeat&&['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(event.code)&&wheelChoices.length){
            const direction=event.code==='ArrowLeft'||event.code==='ArrowUp'?-1:1;
            wheelIndex=(wheelIndex+direction+wheelChoices.length)%wheelChoices.length;renderWheelSelection();
          }
          return;
        }
        if(event.code==='Tab'){event.preventDefault();if(!event.repeat)openWeaponWheel();return;}
        if(state==='weaponShop'){
          event.preventDefault();
          if(!event.repeat&&event.code==='Digit1')buyWeapon('pistol');
          else if(!event.repeat&&event.code==='Digit2')buyWeapon('rifle');
          else if(!event.repeat&&event.code==='Digit3')buyWeapon('shotgun');
          else if(!event.repeat&&event.code==='Digit4')buyWeapon('smg');
          else if(!event.repeat&&event.code==='Digit5')buyWeapon('awp');
          else if(!event.repeat&&event.code==='Escape')closeWeaponShop();
          return;
        }
        if(state==='bank'){
          event.preventDefault();
          if(!event.repeat&&event.code==='Space')bankAttempt();
          else if(!event.repeat&&event.code==='Escape')finishBankHeist(false);
          return;
        }
        if(state==='privateDance'){
          event.preventDefault();
          if(!event.repeat&&event.code==='Escape')finishPrivateDance();
          else if(!event.repeat&&event.code==='KeyT')tipPrivateDance();
          return;
        }
        keys[event.code] = true;
        if(!event.repeat&&event.code==='KeyE')performInteraction();
        if (!event.repeat && event.code==='KeyF')performVehicleAction();
        if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(event.code)) {
          event.preventDefault();
        }
      });
      addEventListener('keyup', event => { keys[event.code] = false; });
      addEventListener('blur', () => {
        for (const code of Object.keys(keys)) keys[code] = false;
        setAiming(false);resetMobileControls();
      });
      cv.addEventListener('mousedown',event=>{
        if(cutscene||coarseQuery.matches||weaponWheelOpen)return;
        if(event.button===2){
          event.preventDefault();
          if(setAiming(true)&&document.pointerLockElement!==cv&&cv.requestPointerLock)cv.requestPointerLock();
        }else if(event.button===0&&aiming){fireHeld=true;shootWeapon();}
      });
      addEventListener('mouseup',event=>{
        if(event.button===0)fireHeld=false;
        else if(event.button===2)setAiming(false);
      });
      cv.addEventListener('click', () => {
        if (cutscene||coarseQuery.matches||weaponWheelOpen) return;
        if (document.pointerLockElement !== cv && cv.requestPointerLock) cv.requestPointerLock();
      });
      cv.addEventListener('contextmenu', event => event.preventDefault());
      addEventListener('mousemove', event => {
        if (cutscene || document.pointerLockElement !== cv) return;
        yaw -= event.movementX * 0.0025;
        pitch = clamp(pitch + event.movementY * 0.002, -1.1, 0.95);
      });
      cv.addEventListener('wheel', event => {
        if (cutscene) { event.preventDefault(); return; }
        cameraDistance = clamp(cameraDistance + event.deltaY * 0.004, 2.8, 9);
        event.preventDefault();
      }, { passive: false });

      // Сенсорное управление полностью событийное: без таймеров и RAF.
      function syncMobileControls() {
        if(!mobileControls)return;
        mobileControls.classList.toggle('enabled',mobileForced||coarseQuery.matches);
        mobileControls.classList.toggle('forced',mobileForced);
      }
      function setMobileControls(force) {mobileForced=!!force;syncMobileControls();if(!mobileForced&&!coarseQuery.matches)resetMobileControls();}
      function resetMobileControls() {
        mobileMove.x=mobileMove.y=0;joystickPointer=null;mobileLookPointer=null;keys.ShiftLeft=false;keys.Space=false;
        if(joystickKnob)joystickKnob.style.transform='';
        document.querySelectorAll('.touchButton.pressed').forEach(button=>button.classList.remove('pressed'));
      }
      function moveJoystick(event) {
        if(!joystick)return;
        const rect=joystick.getBoundingClientRect(),radius=rect.width*.34;
        let dx=event.clientX-(rect.left+rect.width/2),dy=event.clientY-(rect.top+rect.height/2);
        const length=Math.hypot(dx,dy);if(length>radius){dx*=radius/length;dy*=radius/length;}
        mobileMove.x=dx/radius;mobileMove.y=dy/radius;
        if(joystickKnob)joystickKnob.style.transform='translate('+dx+'px,'+dy+'px)';
      }
      if(joystick){
        joystick.addEventListener('pointerdown',event=>{
          if(joystickPointer!==null)return;event.preventDefault();joystickPointer=event.pointerId;
          try{joystick.setPointerCapture(event.pointerId);}catch(_){}moveJoystick(event);
        });
        joystick.addEventListener('pointermove',event=>{if(event.pointerId===joystickPointer){event.preventDefault();moveJoystick(event);}});
        const end=event=>{if(event.pointerId!==joystickPointer)return;joystickPointer=null;mobileMove.x=mobileMove.y=0;if(joystickKnob)joystickKnob.style.transform='';};
        joystick.addEventListener('pointerup',end);joystick.addEventListener('pointercancel',end);joystick.addEventListener('lostpointercapture',end);
      }
      function touchAction(name,pressed) {
        if(name==='run'){keys.ShiftLeft=pressed;return;}
        if(name==='action'){
          if(pressed&&state==='bank')bankAttempt();else keys.Space=pressed;
          if(!pressed)keys.Space=false;return;
        }
        if(!pressed)return;
        if(name==='interact')performInteraction();else if(name==='vehicle')performVehicleAction();
        else if(name==='wheel')toggleWeaponWheel();
      }
      document.querySelectorAll('[data-touch]').forEach(button=>{
        button.addEventListener('pointerdown',event=>{
          event.preventDefault();button.classList.add('pressed');try{button.setPointerCapture(event.pointerId);}catch(_){}
          touchAction(button.dataset.touch,true);
        });
        const end=event=>{event.preventDefault();button.classList.remove('pressed');touchAction(button.dataset.touch,false);};
        button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);
      });
      let lookX=0,lookY=0;
      cv.addEventListener('pointerdown',event=>{
        if(event.pointerType!=='touch'||mobileLookPointer!==null||cutscene)return;
        mobileLookPointer=event.pointerId;lookX=event.clientX;lookY=event.clientY;
        try{cv.setPointerCapture(event.pointerId);}catch(_){}
      });
      cv.addEventListener('pointermove',event=>{
        if(event.pointerId!==mobileLookPointer)return;event.preventDefault();
        yaw-=(event.clientX-lookX)*.006;pitch=clamp(pitch+(event.clientY-lookY)*.004,-1.1,.95);
        lookX=event.clientX;lookY=event.clientY;
      });
      const endLook=event=>{if(event.pointerId===mobileLookPointer)mobileLookPointer=null;};
      cv.addEventListener('pointerup',endLook);cv.addEventListener('pointercancel',endLook);
      if(coarseQuery.addEventListener)coarseQuery.addEventListener('change',syncMobileControls);
      const bankTouch=document.getElementById('bankTouch');if(bankTouch)bankTouch.addEventListener('click',bankAttempt);
      const weaponStat=document.getElementById('weaponStat');if(weaponStat){
        weaponStat.addEventListener('click',toggleWeaponWheel);
        weaponStat.addEventListener('keydown',event=>{if(event.code==='Enter'){event.preventDefault();toggleWeaponWheel();}});
      }
      syncMobileControls();

      const cameraTarget = new THREE.Vector3();
      const cameraGoal = new THREE.Vector3();

      function updatePlayer(dt) {
        if(player.knockTime>0){
          player.knockTime=Math.max(0,player.knockTime-dt);
          const nx=player.root.position.x+player.knockX*5*dt,nz=player.root.position.z+player.knockZ*5*dt;
          if(onLand(nx,nz,.3)){player.root.position.x=nx;player.root.position.z=nz;resolveCollisions(player.root.position,.32);}
          verticalVelocity-=18*dt;player.root.position.y+=verticalVelocity*dt;
          const ground=groundAt(player.root.position.x,player.root.position.z);if(player.root.position.y<=ground){player.root.position.y=ground;verticalVelocity=0;}
          player.anim='fall';Characters.update(player,elapsed,dt);setPrompt('');return;
        }
        const forward = clamp(Number(!!(keys.KeyW || keys.ArrowUp)) - Number(!!(keys.KeyS || keys.ArrowDown))-mobileMove.y,-1,1);
        const side = clamp(Number(!!(keys.KeyD || keys.ArrowRight)) - Number(!!(keys.KeyA || keys.ArrowLeft))+mobileMove.x,-1,1);
        let dx = -Math.sin(yaw) * forward + Math.cos(yaw) * side;
        let dz = -Math.cos(yaw) * forward - Math.sin(yaw) * side;
        const length = Math.hypot(dx, dz),moveAmount=Math.min(1,length);
        const moving = length > 0.01;
        const running = !!(keys.ShiftLeft || keys.ShiftRight);

        if (moving) {
          dx /= length;
          dz /= length;
          const speed = aiming ? 2.1 : running ? 5.6 : 3;
          const nextX = player.root.position.x + dx * speed * dt * moveAmount;
          const nextZ = player.root.position.z + dz * speed * dt * moveAmount;
          if (onLand(nextX, player.root.position.z, 0.3)) player.root.position.x = nextX;
          if (onLand(player.root.position.x, nextZ, 0.3)) player.root.position.z = nextZ;
          resolveCollisions(player.root.position, 0.32);
          resolveVehicleContacts(player.root.position, 0.32);
          knockStreetProps(player.root.position.x,player.root.position.z,.32,running?6:3,dx,dz);
          const targetYaw = Math.atan2(dx, dz);
          player.root.rotation.y += angleDelta(targetYaw, player.root.rotation.y) * Math.min(1, dt * 12);
        }
        if(aiming)player.root.rotation.y+=angleDelta(yaw+Math.PI,player.root.rotation.y)*Math.min(1,dt*18);
        player.anim = aiming ? 'aim' : moving ? (running ? 'run' : 'walk') : 'idle';

        verticalVelocity -= 18 * dt;
        player.root.position.y += verticalVelocity * dt;
        const ground = groundAt(player.root.position.x, player.root.position.z);
        if (player.root.position.y <= ground) {
          player.root.position.y = ground;
          verticalVelocity = 0;
        }
        Characters.update(player, elapsed, dt);
        if(aiming){
          player.armP.sh.rotation.x+=pitch*.7;player.armN.sh.rotation.x+=pitch*.7;
          player.armP.el.rotation.x+=pitch*.2;player.armN.el.rotation.x+=pitch*.2;
          if(moving){const step=Math.sin(elapsed*8)*.32;player.legP.hip.rotation.x=step;player.legN.hip.rotation.x=-step;}
        }
        const interaction=currentInteraction();
        setPrompt(noticeTime > 0 ? notice : aiming ? 'ЛКМ — огонь · отпустите ПКМ, чтобы убрать прицел' : interaction ? interaction.prompt : nearestCar() ? 'Нажмите F, чтобы угнать' : '');
      }

      const ease = value => { const u=clamp(value,0,1); return u*u*(3-2*u); };
      function faceTo(actor, angle, dt, speed=12) {
        actor.root.rotation.y+=angleDelta(angle,actor.root.rotation.y)*(1-Math.exp(-dt*speed));
      }
      function curve(a,b,c,u,out) {
        return out.copy(a).multiplyScalar((1-u)*(1-u)).addScaledVector(b,2*u*(1-u)).addScaledVector(c,u*u);
      }
      function hitPlayerByCar(car,forwardX,forwardZ,speedOverride=null) {
        if(state!=='onFoot'||cutscene||elapsed-car.lastHitAt<1)return;
        car.lastHitAt=elapsed;setAiming(false);
        const impact=Math.max(2,speedOverride??car.trafficSpeed??car.speed??0);damagePlayer(impact*6);
        player.knockTime=.6;player.knockX=forwardX;player.knockZ=forwardZ;verticalVelocity=3.8;
        if(car.traffic)car.trafficSpeed*=.2;else car.speed*=.35;showNotice('ВАС СБИЛА МАШИНА',2);
      }
      function updateTraffic(dt) {
        for(const car of cars){
          const traffic=car.traffic;if(!traffic||car.destroyed||car===activeCar)continue;
          if(Math.hypot(player.root.position.x-car.root.position.x,player.root.position.z-car.root.position.z)>170)continue;
          const road=roads[traffic.roadIndex],dx=road[2]-road[0],dz=road[3]-road[1],length=Math.hypot(dx,dz);
          const forwardX=dx/length*traffic.direction,forwardZ=dz/length*traffic.direction;
          const rx=player.root.position.x-car.root.position.x,rz=player.root.position.z-car.root.position.z;
          const ahead=rx*forwardX+rz*forwardZ,lateral=rx*forwardZ-rz*forwardX;
          const playerInFront=state==='onFoot'&&ahead>0&&ahead<4+car.trafficSpeed*1.25&&Math.abs(lateral)<1.55;
          const targetSpeed=playerInFront?0:traffic.baseSpeed;
          car.trafficSpeed+=(targetSpeed-car.trafficSpeed)*(1-Math.exp(-dt*(playerInFront?7:1.8)));
          traffic.t+=traffic.direction*car.trafficSpeed*dt/length;
          if(traffic.t<0||traffic.t>1){traffic.t=clamp(traffic.t,0,1);traffic.direction*=-1;car.trafficSpeed=0;}
          const nx=-dz/length,nz=dx/length;
          car.root.position.set(road[0]+dx*traffic.t+nx*traffic.lane,0,road[1]+dz*traffic.t+nz*traffic.lane);
          car.root.position.y=groundAt(car.root.position.x,car.root.position.z);
          car.root.rotation.y=Math.atan2(dx*traffic.direction,dz*traffic.direction);
          car.spin+=car.trafficSpeed*dt/.429;applyCar(car);
          const hitAhead=(player.root.position.x-car.root.position.x)*forwardX+(player.root.position.z-car.root.position.z)*forwardZ;
          const hitSide=(player.root.position.x-car.root.position.x)*forwardZ-(player.root.position.z-car.root.position.z)*forwardX;
          if(state==='onFoot'&&Math.abs(hitAhead)<2.75&&Math.abs(hitSide)<1.3&&car.trafficSpeed>1.1)hitPlayerByCar(car,forwardX,forwardZ);
          if(car.driver&&!car.driverGone){seatPosition(car,car.driver,car.driver.root.position);car.driver.root.rotation.y=car.root.rotation.y;Characters.update(car.driver,elapsed,dt);}
        }
      }
      function updateEscapedDrivers(dt) {
        for (const car of cars) {
          const driver=car.driver;
          if (!driver || !car.driverGone || !driver.root.visible || (state==='hijack' && car===activeCar)) continue;
          driver.fleeTime+=dt;
          if (driver.fleeTime<5) {
            const yaw=car.root.rotation.y, dx=Math.cos(yaw)+Math.sin(yaw)*.35, dz=-Math.sin(yaw)+Math.cos(yaw)*.35;
            const length=Math.hypot(dx,dz), nx=driver.root.position.x+dx/length*4.2*dt, nz=driver.root.position.z+dz/length*4.2*dt;
            if (onLand(nx,nz,.3)) { driver.root.position.x=nx; driver.root.position.z=nz; }
            driver.root.position.y=groundAt(driver.root.position.x,driver.root.position.z);
            driver.anim='run'; faceTo(driver,Math.atan2(dx,dz),dt);
          } else driver.anim='idle';
          Characters.update(driver,elapsed,dt);
          if (driver.fleeTime>8) driver.root.visible=false;
        }
      }
      function finishHijack(car) {
        state='driving'; car.speed=0; car.doorAmount=0;
        seatPosition(car,player,player.root.position);
        player.root.rotation.y=car.root.rotation.y; player.anim='drive';
        yaw=car.root.rotation.y+Math.PI; cameraDistance=8.4; pitch=Math.max(pitch,.58);
        setPrompt('WASD — газ и поворот · Пробел — ручник · F — выйти');
        applyCar(car); Characters.update(player,elapsed,.12);
      }
      function updateHijack(dt) {
        const car=activeCar;
        if (!car) { state='onFoot'; return; }
        hijack.time+=dt;
        const t=hijack.time, driver=car.driverGone?null:car.driver, yawCar=car.root.rotation.y;
        if (driver) {
          car.doorAmount=ease((t-2.8)/.7)*(1-ease((t-8.3)/.55));
          if (t<2.8) {
            const u=ease(t/2.8);
            player.root.position.lerpVectors(hijack.start,hijack.stand,u); player.anim='walk';
            faceTo(player,t>2.3?yawCar-1.2:Math.atan2(hijack.stand.x-hijack.start.x,hijack.stand.z-hijack.start.z),dt);
          } else if (t<7) {
            player.root.position.copy(hijack.stand); faceTo(player,yawCar-1.2,dt);
            player.anim=t<4?'reach':t<5.6?'pull':'menace';
          } else if (t<8.3) {
            const u=ease((t-7)/1.3);
            carPoint(car,1,.02,-.2,v1); seatPosition(car,player,v2);
            curve(hijack.stand,v1,v2,u,player.root.position);
            player.anim=u<.45?'enter':'seated'; faceTo(player,yawCar,dt,7);
          } else {
            seatPosition(car,player,player.root.position); player.root.rotation.y=yawCar;
            player.anim='closeDoor';
          }
          if (t<2) driver.anim='seated';
          else if (t<4) driver.anim='startled';
          else if (t<5.6) {
            const u=ease((t-4)/1.6);
            seatPosition(car,driver,v1); carPoint(car,1,.08,-.1,v2);
            curve(v1,v2,hijack.ground,u,driver.root.position); driver.anim='pulled';
            faceTo(driver,u<.35?yawCar:Math.atan2(player.root.position.x-driver.root.position.x,player.root.position.z-driver.root.position.z),dt,8);
          } else {
            if (!car.driverGone) {
              car.driverGone=true; driver.fleeing=true; driver.fleeTime=0;
              driver.root.position.copy(hijack.ground);
            }
            if (t<6.1) {
              driver.anim='fear';
              faceTo(driver,Math.atan2(player.root.position.x-driver.root.position.x,player.root.position.z-driver.root.position.z),dt);
            } else {
              const dx=Math.cos(yawCar)+Math.sin(yawCar)*.35, dz=-Math.sin(yawCar)+Math.cos(yawCar)*.35, length=Math.hypot(dx,dz);
              const nx=driver.root.position.x+dx/length*4.2*dt, nz=driver.root.position.z+dz/length*4.2*dt;
              if (onLand(nx,nz,.3)) { driver.root.position.x=nx; driver.root.position.z=nz; }
              driver.anim='run'; faceTo(driver,Math.atan2(dx,dz),dt);
            }
            driver.root.position.y=groundAt(driver.root.position.x,driver.root.position.z);
          }
          Characters.update(driver,elapsed,dt);
          if (t>=8.9) { finishHijack(car); return; }
        } else {
          car.doorAmount=ease((t-.55)/.35)*(1-ease((t-1.65)/.45));
          if (t<.6) {
            player.root.position.lerpVectors(hijack.start,hijack.stand,ease(t/.6)); player.anim='walk';
            faceTo(player,Math.atan2(hijack.stand.x-hijack.start.x,hijack.stand.z-hijack.start.z),dt);
          } else if (t<.95) { player.root.position.copy(hijack.stand); player.anim='reach'; faceTo(player,yawCar-1.2,dt); }
          else if (t<1.65) {
            const u=ease((t-.95)/.7); carPoint(car,1,.02,-.2,v1); seatPosition(car,player,v2);
            curve(hijack.stand,v1,v2,u,player.root.position); player.anim=u<.45?'enter':'seated'; faceTo(player,yawCar,dt,7);
          } else {
            seatPosition(car,player,player.root.position); player.root.rotation.y=yawCar; player.anim='closeDoor';
          }
          if (t>=2.15) { finishHijack(car); return; }
        }
        applyCar(car); Characters.update(player,elapsed,dt);
      }

      function updateDriving(dt) {
        const car=activeCar;
        if (!car) { state='onFoot'; return; }
        if(car.destroyed){exitCar();return;}
        const throttle=clamp(Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))-mobileMove.y,-1,1);
        const turn=clamp(Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))+mobileMove.x,-1,1);
        const previousSpeed=car.speed, impactSpeed=Math.abs(car.speed);
        if (throttle>0) car.speed+= (car.speed<0?10:5.8)*dt;
        else if (throttle<0) car.speed-= (car.speed>0?10:4.2)*dt;
        else car.speed-=Math.sign(car.speed)*Math.min(Math.abs(car.speed),1.7*dt);
        if (keys.Space) car.speed-=Math.sign(car.speed)*Math.min(Math.abs(car.speed),14*dt);
        car.speed=clamp(car.speed,-5.5,15)*Math.exp(-dt*.08);
        const steerTarget=turn*.45*clamp(Math.abs(car.speed)/3,0,1);
        car.steer+=(steerTarget-car.steer)*(1-Math.exp(-dt*8));
        car.root.rotation.y-=car.steer/.45*clamp(car.speed/5,-1.1,1.1)*1.15*dt;
        const yawCar=car.root.rotation.y;
        v1.copy(car.root.position);
        v1.x+=Math.sin(yawCar)*car.speed*dt; v1.z+=Math.cos(yawCar)*car.speed*dt;
        const oldX=v1.x, oldZ=v1.z;
        knockStreetProps(v1.x,v1.z,1.15,impactSpeed,Math.sin(yawCar)*Math.sign(car.speed||1),Math.cos(yawCar)*Math.sign(car.speed||1));
        resolveCollisions(v1,1.15);const contactedCar=resolveVehicleContacts(v1,1.15,car);
        const collided=Math.hypot(v1.x-oldX,v1.z-oldZ)>.025;
        if (onLand(v1.x,v1.z,.8)) {
          car.root.position.x=v1.x; car.root.position.z=v1.z;
          car.root.position.y=groundAt(v1.x,v1.z);
        } else car.speed*=-.18;
        if (collided) {
          car.speed*=-.16;
          if(impactSpeed>2.5){damageCar(car,(impactSpeed-2.5)*7);if(contactedCar)damageCar(contactedCar,(impactSpeed-2.5)*4.5);}
          if (impactSpeed>6) damagePlayer((impactSpeed-5)*5);
        }
        car.spin+=car.speed*dt/.429;
        car.inner.rotation.x=clamp((previousSpeed-car.speed)*.012,-.025,.025);
        car.inner.rotation.z=-car.steer*car.speed*.006;
        applyCar(car);
        seatPosition(car,player,player.root.position);
        player.root.rotation.y=yawCar; player.anim='drive';
        Characters.update(player,elapsed,dt);
        if(aiming){
          player.armP.sh.rotation.set(-1.15+pitch*.7,0,.35);player.armP.el.rotation.x=-.25+pitch*.2;
        }
        setPrompt(noticeTime>0?notice:aiming?'ЛКМ — стрельба из машины · отпустите ПКМ, чтобы убрать прицел':'WASD — газ и поворот · Пробел — ручник · F — выйти');
        if (document.pointerLockElement!==cv) yaw+=angleDelta(yawCar+Math.PI,yaw)*(1-Math.exp(-dt*2.5));
      }

      function updateCamera(dt, instant = false) {
        const position = state==='driving' && activeCar ? activeCar.root.position : player.root.position;
        for(const shop of enterables){
          const inside=shop.contains?shop.contains(position.x,position.z,.1):Math.abs(position.x-shop.x)<shop.hx-.1&&Math.abs(position.z-shop.z)<shop.hz-.1;
          shop.roof.visible=!inside;
        }
        const aimingDriving=aiming&&state==='driving';
        const shoulder=aiming ? (aimingDriving ? .8 : .55) : 0,offsetX=Math.cos(yaw)*shoulder,offsetZ=-Math.sin(yaw)*shoulder;
        if(aiming){
          const back=aimingDriving?3.8:2.6;
          cameraGoal.set(position.x+offsetX+Math.sin(yaw)*back,position.y+(aimingDriving?2.15:1.55),position.z+offsetZ+Math.cos(yaw)*back);
          const horizontal=Math.cos(pitch)*10;
          cameraTarget.set(cameraGoal.x-Math.sin(yaw)*horizontal,cameraGoal.y-Math.sin(pitch)*10,cameraGoal.z-Math.cos(yaw)*horizontal);
        }else{
          cameraTarget.set(position.x,position.y+1.15,position.z);
          const horizontal=Math.cos(pitch)*cameraDistance;
          cameraGoal.set(position.x+Math.sin(yaw)*horizontal,cameraTarget.y+Math.sin(pitch)*cameraDistance+.35,position.z+Math.cos(yaw)*horizontal);
        }
        cam.position.lerp(cameraGoal, instant ? 1 : 1 - Math.exp(-dt * 10));
        cam.lookAt(cameraTarget);
        const targetFov=aiming?(weaponDefinitions[selectedWeapon]?.scope?24:48):58;
        if(Math.abs(cam.fov-targetFov)>.05){cam.fov=targetFov;cam.updateProjectionMatrix();}
        focus.set(position.x, 0, position.z);
      }

      function step(dt) {
        if(missionLock)return;
        elapsed += dt;
        updateEffects(dt);
        if (cutscene) { updateCutscene(dt); return; }
        if(weaponWheelOpen){updateCamera(dt);return;}
        if(bankBuilding&&bankBuilding.userData.alarm)
          bankBuilding.userData.alarm.intensity=elapsed<bankAlarmUntil?(Math.sin(elapsed*12)>0?3.2:.15):0;
        if(state==='bank'){updateBank(dt);return;}
        if(state==='weaponShop')return;
        if(state==='privateDance'){updatePrivateDance(dt);return;}
        updateClub(dt);
        noticeTime = Math.max(0,noticeTime-dt);
        updateTraffic(dt);
        if (state==='onFoot') updatePlayer(dt);
        else if (state==='hijack') updateHijack(dt);
        else if (state==='driving') updateDriving(dt);
        updateWeapon();
        if (health <= 0) { respawnPlayer(); updateCutscene(0); return; }
        updateEscapedDrivers(dt);
        updatePolice(dt);
        if (cutscene) { updateCutscene(0); return; }
        updateCamera(dt);
      }
      function frame(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - previousTime) / 1000));
        previousTime = now;
        step(dt);
        updateMusic(dt);
        if (!cutscene) skyTick(dt);
        if(frameNo++%3===0) drawMini();
        renderer.render(scene, cam);
        requestAnimationFrame(frame);
      }
      function startFreeRoam() {
        if (gameRunning) return;
        gameRunning = true;
        startMusic();
        previousTime = performance.now();
        requestAnimationFrame(frame);
      }
      let loadingAssetsPromise=null;
      function prepareLoadingAssets(onProgress=()=>{}) {
        if(loadingAssetsPromise)return loadingAssetsPromise;
        loadingAssetsPromise=new Promise(resolve=>setTimeout(()=>{
          onProgress(1);
          resolve();
        },0));
        return loadingAssetsPromise;
      }
      function setMissionLock(value) {
        missionLock=!!value;
        if(missionLock){setAiming(false);for(const code of Object.keys(keys))keys[code]=false;}
      }
      function missionTeleport(x,z,heading=player.root.rotation.y) {
        if(state==='driving')exitCar();
        state='onFoot';activeCar=null;hijack=null;
        player.root.position.set(x,groundAt(x,z),z);player.root.rotation.y=heading;
        player.anim='idle';verticalVelocity=0;updateCamera(0,true);
      }
      function prepareMissionCar() {
        const car=cars[0];if(!car)return null;
        car.traffic=null;car.speed=0;car.health=100;car.destroyed=false;car.driverGone=true;
        if(car.driver)car.driver.root.visible=false;
        car.root.position.set(-2.4,groundAt(-2.4,28),28);car.root.rotation.y=0;applyCar(car);return car;
      }
      function setMissionTime(hour) {
        if(api.time)api.time.h=hour;
        skyTick(0);
      }

      // В r128 Frustum учитывает только geometry.boundingSphere, поэтому для
      // instanced-партий добавляем границы, рассчитанные по всем матрицам.
      const cullSphere=new THREE.Sphere(),instanceMatrix=new THREE.Matrix4();
      const instanceBox=new THREE.Box3(),combinedBox=new THREE.Box3();
      const baseFrustumTest=THREE.Frustum.prototype.intersectsObject;
      THREE.Frustum.prototype.intersectsObject=function(object){
        if(object.isInstancedMesh&&object.boundingSphere){
          cullSphere.copy(object.boundingSphere).applyMatrix4(object.matrixWorld);
          return this.intersectsSphere(cullSphere);
        }
        return baseFrustumTest.call(this,object);
      };
      function computeInstanceBounds(object){
        const geometry=object.geometry;
        if(!geometry.boundingBox)geometry.computeBoundingBox();
        combinedBox.makeEmpty();
        for(let i=0;i<object.count;i++){
          object.getMatrixAt(i,instanceMatrix);
          instanceBox.copy(geometry.boundingBox).applyMatrix4(instanceMatrix);
          combinedBox.union(instanceBox);
        }
        if(combinedBox.isEmpty())combinedBox.setFromCenterAndSize(new THREE.Vector3(),new THREE.Vector3(1,1,1));
        object.boundingSphere=object.boundingSphere||new THREE.Sphere();
        combinedBox.getBoundingSphere(object.boundingSphere);
        object.boundingSphere.radius+=.3; // запас на покачивание листвы в шейдере
      }

      // Разбиваем большие партии по секторам: отсеиваются только видимые
      // кварталы, а не вся карта целиком. Экземпляры и их цвета сохраняются.
      const instanced=[];scene.traverse(object=>{if(object.isInstancedMesh)instanced.push(object);});
      for(const source of instanced){
        if(source.count<2||source.userData.destructible){computeInstanceBounds(source);continue;}
        const buckets=new Map(),worldPosition=new THREE.Vector3();
        for(let i=0;i<source.count;i++){
          source.getMatrixAt(i,instanceMatrix);worldPosition.setFromMatrixPosition(instanceMatrix);
          const key=Math.floor(worldPosition.x/48)+':'+Math.floor(worldPosition.z/48);
          if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);
        }
        if(buckets.size===1){computeInstanceBounds(source);continue;}
        const parent=source.parent;let partNo=0;
        for(const indices of buckets.values()){
          const chunk=new THREE.InstancedMesh(source.geometry,source.material,indices.length);
          chunk.position.copy(source.position);chunk.quaternion.copy(source.quaternion);chunk.scale.copy(source.scale);
          chunk.castShadow=source.castShadow;chunk.receiveShadow=source.receiveShadow;
          chunk.renderOrder=source.renderOrder;chunk.name=source.name+' · сектор '+(++partNo);
          indices.forEach((oldIndex,newIndex)=>{
            source.getMatrixAt(oldIndex,instanceMatrix);chunk.setMatrixAt(newIndex,instanceMatrix);
            if(source.instanceColor){const color=new THREE.Color();source.getColorAt(oldIndex,color);chunk.setColorAt(newIndex,color);}
          });
          chunk.instanceMatrix.needsUpdate=true;if(chunk.instanceColor)chunk.instanceColor.needsUpdate=true;
          computeInstanceBounds(chunk);chunk.frustumCulled=true;parent.add(chunk);
        }
        parent.remove(source);
      }
      scene.traverse(object=>{
        if(!object.isMesh&&!object.isLine&&!object.isPoints)return;
        object.frustumCulled=true;
        if(object.isInstancedMesh){if(!object.boundingSphere)computeInstanceBounds(object);}
        else if(object.geometry&&!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
      });

      Characters.syncEquipment(player,inventory,selectedWeapon);updateResources();
      document.querySelectorAll('[data-buy]').forEach(button=>button.addEventListener('click',()=>buyWeapon(button.dataset.buy)));
      updateCamera(0, true); drawMini();
      renderer.render(scene, cam);
      updateHealth();
      window.MumbaiGame = { scene,cam,player, cars, policeCars, pedestrians, groundAt, startHijack, exitCar, nearestCar, step, damagePlayer, respawnPlayer, arrestPlayer,
        setMissionLock,missionTeleport,prepareMissionCar,setMissionTime,clearWanted,
        restorePlayerMaterials, drawMini, homeSpawn, policeStation:station, bankPoint, clubPoint, startBankHeist, bankAttempt,clubVIPs,clubDancers,startPrivateDance,finishPrivateDance,
        streetProps,damageCar,explodeCar,knockStreetProp,shootWeapon,setAiming,damagePedestrian,prepareLoadingAssets,
        weaponPoint,openWeaponShop,closeWeaponShop,buyWeapon,selectWeapon,inventory,setMobileControls,openWeaponWheel,closeWeaponWheel,toggleWeaponWheel,startFreeRoam,
        get weaponWheelOpen(){return weaponWheelOpen;},get wheelChoices(){return wheelChoices.slice();},
        get mobileInput(){return {x:mobileMove.x,y:mobileMove.y,running:!!keys.ShiftLeft,action:!!keys.Space};},
        get selectedWeapon(){return selectedWeapon;},get ammoByWeapon(){return ammoByWeapon;},
        get privateDance(){return privateDance;},
        get money(){return money;},
        policeVision:{range:POLICE_VIEW_RANGE,halfAngle:POLICE_VIEW_HALF},
        get aiming(){return aiming;},get state() { return state; }, get activeCar() { return activeCar; }, get health() { return health; },
        get cutscene() { return cutscene; }, get wantedLevel() { return wantedLevel; }, get crime() { return crime; },
        get bankHeist(){return bankHeist;},get swatCars(){return policeCars.filter(car=>car.swat);},
        get lastPoliceSight() { return lastPoliceSight; }, get elapsed() { return elapsed; } };
      console.log('Игра запущена · Рохит · машины и угон');
      if(window.MumbaiLoading)window.MumbaiLoading.ready();
    }
  });
})();
