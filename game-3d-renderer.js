(() => {
  'use strict';

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const LANE_POSITIONS = [-2.35, 0, 2.35];
  function laneIndex(value) {
    const parsed = Number(value ?? 1);
    return Number.isFinite(parsed) ? clamp(Math.round(parsed), 0, LANE_POSITIONS.length - 1) : 1;
  }
  function lanePosition(value) { return LANE_POSITIONS[laneIndex(value)]; }
  const palettes = {
    city:    { sky:[0.035,0.12,0.23], road:[0.08,0.11,0.17], neon:[0.14,0.82,0.95], buildings:[[0.08,0.18,0.29],[0.12,0.25,0.36],[0.18,0.25,0.38],[0.13,0.31,0.39]], accent:[0.12,0.83,0.89] },
    night:   { sky:[0.04,0.035,0.17], road:[0.07,0.08,0.17], neon:[0.52,0.28,1], buildings:[[0.11,0.08,0.28],[0.16,0.12,0.38],[0.08,0.16,0.32],[0.20,0.08,0.30]], accent:[0.66,0.32,1] },
    desert:  { sky:[0.45,0.22,0.09], road:[0.20,0.13,0.10], neon:[1,0.63,0.26], buildings:[[0.47,0.27,0.14],[0.57,0.34,0.18],[0.38,0.22,0.13],[0.63,0.40,0.22]], accent:[1,0.58,0.20] },
    snow:    { sky:[0.20,0.36,0.56], road:[0.18,0.23,0.30], neon:[0.40,0.88,1], buildings:[[0.38,0.48,0.62],[0.23,0.36,0.51],[0.48,0.58,0.69],[0.27,0.42,0.57]], accent:[0.35,0.82,1] },
    cyber:   { sky:[0.08,0.035,0.22], road:[0.08,0.06,0.18], neon:[0.12,0.95,0.78], buildings:[[0.12,0.08,0.31],[0.07,0.22,0.33],[0.19,0.08,0.35],[0.06,0.28,0.29]], accent:[0.05,0.96,0.75] },
    volcano: { sky:[0.24,0.045,0.035], road:[0.15,0.065,0.055], neon:[1,0.30,0.12], buildings:[[0.25,0.10,0.10],[0.35,0.11,0.07],[0.20,0.08,0.12],[0.38,0.17,0.10]], accent:[1,0.27,0.08] }
  };

  function identity() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); }
  function multiply(a,b) {
    const out = new Float32Array(16);
    for(let c=0;c<4;c++) for(let r=0;r<4;r++)
      out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
    return out;
  }
  function translation(x,y,z) { const m=identity();m[12]=x;m[13]=y;m[14]=z;return m; }
  function scaling(x,y,z) { const m=identity();m[0]=x;m[5]=y;m[10]=z;return m; }
  function rotateX(a) { const c=Math.cos(a),s=Math.sin(a),m=identity();m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m; }
  function rotateY(a) { const c=Math.cos(a),s=Math.sin(a),m=identity();m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m; }
  function rotateZ(a) { const c=Math.cos(a),s=Math.sin(a),m=identity();m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m; }
  function compose(x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
    return multiply(translation(x,y,z),multiply(rotateY(ry),multiply(rotateX(rx),multiply(rotateZ(rz),scaling(sx,sy,sz)))));
  }
  function perspective(fov,aspect,near,far) {
    const f=1/Math.tan(fov/2),nf=1/(near-far),m=new Float32Array(16);
    m[0]=f/aspect;m[5]=f;m[10]=(far+near)*nf;m[11]=-1;m[14]=2*far*near*nf;return m;
  }
  function lookAt(eye,target) {
    let zx=eye[0]-target[0],zy=eye[1]-target[1],zz=eye[2]-target[2],zl=Math.hypot(zx,zy,zz)||1;
    zx/=zl;zy/=zl;zz/=zl;
    let xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xy,xz)||1;xx/=xl;xz/=xl;
    const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx,m=identity();
    m[0]=xx;m[1]=yx;m[2]=zx;m[4]=xy;m[5]=yy;m[6]=zy;m[8]=xz;m[9]=yz;m[10]=zz;
    m[12]=-(xx*eye[0]+xy*eye[1]+xz*eye[2]);m[13]=-(yx*eye[0]+yy*eye[1]+yz*eye[2]);m[14]=-(zx*eye[0]+zy*eye[1]+zz*eye[2]);
    return m;
  }
  function boxGeometry() {
    const p=[],n=[],ix=[];
    const faces=[
      {normal:[0,0,1],verts:[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]},
      {normal:[0,0,-1],verts:[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]},
      {normal:[1,0,0],verts:[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]]},
      {normal:[-1,0,0],verts:[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]]},
      {normal:[0,1,0],verts:[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]},
      {normal:[0,-1,0],verts:[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]}
    ];
    for(const f of faces){
      const offset=p.length/3;
      for(const v of f.verts){p.push(...v);n.push(...f.normal);}
      ix.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
    }
    return {positions:p,normals:n,indices:ix};
  }
  function sphereGeometry(rows=14,segments=20) {
    const p=[],n=[],ix=[];
    for(let y=0;y<=rows;y++){
      const v=y/rows,phi=v*Math.PI;
      for(let x=0;x<=segments;x++){
        const u=x/segments,theta=u*Math.PI*2;
        const nx=Math.sin(phi)*Math.cos(theta),ny=Math.cos(phi),nz=Math.sin(phi)*Math.sin(theta);
        p.push(nx*.5,ny*.5,nz*.5);n.push(nx,ny,nz);
      }
    }
    for(let y=0;y<rows;y++)for(let x=0;x<segments;x++){
      const a=y*(segments+1)+x,b=a+segments+1;
      ix.push(a,b,a+1,b,b+1,a+1);
    }
    return {positions:p,normals:n,indices:ix};
  }
  function torusGeometry(major=0.34,tube=0.075,segments=18,tubes=8) {
    const p=[],n=[],ix=[];
    for(let y=0;y<=tubes;y++){
      const v=y/tubes*Math.PI*2;
      for(let x=0;x<=segments;x++){
        const u=x/segments*Math.PI*2,ring=major+tube*Math.cos(v);
        const nx=Math.cos(v)*Math.cos(u),ny=Math.sin(v),nz=Math.cos(v)*Math.sin(u);
        p.push(ring*Math.cos(u),tube*ny,ring*Math.sin(u));n.push(nx,ny,nz);
      }
    }
    for(let y=0;y<tubes;y++)for(let x=0;x<segments;x++){
      const a=y*(segments+1)+x,b=a+segments+1;
      ix.push(a,a+1,b,a+1,b+1,b);
    }
    return {positions:p,normals:n,indices:ix};
  }
  function coneGeometry(segments=12) {
    const p=[],n=[],ix=[];
    for(let i=0;i<segments;i++){
      const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;
      const x1=Math.cos(a)*.5,z1=Math.sin(a)*.5,x2=Math.cos(b)*.5,z2=Math.sin(b)*.5;
      const base=p.length/3;
      p.push(x1,-.5,z1,x2,-.5,z2,0,.5,0);
      for(const [x,y,z] of [[x1,0.5,z1],[x2,0.5,z2],[0.4,1,0.4]]){const l=Math.hypot(x,y,z)||1;n.push(x/l,y/l,z/l);}
      ix.push(base,base+1,base+2);
    }
    return {positions:p,normals:n,indices:ix};
  }

  function compile(gl,type,source) {
    const shader=gl.createShader(type);
    if(!shader)throw new Error("Unable to create shader.");
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)||"Shader compilation failed.");
    return shader;
  }
  function createProgram(gl) {
    const vertex=compile(gl,gl.VERTEX_SHADER,
      "attribute vec3 aPosition;attribute vec3 aNormal;uniform mat4 uModel;uniform mat4 uView;uniform mat4 uProjection;varying vec3 vNormal;void main(){vNormal=mat3(uModel)*aNormal;gl_Position=uProjection*uView*uModel*vec4(aPosition,1.0);}");
    const fragment=compile(gl,gl.FRAGMENT_SHADER,
      "precision mediump float;uniform vec3 uColor;uniform float uGlow;varying vec3 vNormal;void main(){vec3 normal=normalize(vNormal);float light=max(dot(normal,normalize(vec3(-0.35,0.82,0.44))),0.0);float shade=0.48+light*0.62;vec3 color=uColor*shade+uColor*uGlow;gl_FragColor=vec4(color,1.0);}");
    const program=gl.createProgram();if(!program)throw new Error("Unable to create WebGL program.");
    gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||"Program linking failed.");
    return program;
  }

  function create(canvas) {
    const gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"high-performance"});
    if(!gl)throw new Error("WebGL is not available on this device.");
    const program=createProgram(gl);
    const loc={
      position:gl.getAttribLocation(program,"aPosition"),normal:gl.getAttribLocation(program,"aNormal"),
      model:gl.getUniformLocation(program,"uModel"),view:gl.getUniformLocation(program,"uView"),
      projection:gl.getUniformLocation(program,"uProjection"),color:gl.getUniformLocation(program,"uColor"),
      glow:gl.getUniformLocation(program,"uGlow")
    };
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
    const geometries={box:boxGeometry(),sphere:sphereGeometry(),torus:torusGeometry(),cone:coneGeometry()};
    const buffers={};
    for(const [name,geo] of Object.entries(geometries)){
      const position=gl.createBuffer(),normal=gl.createBuffer(),index=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,position);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geo.positions),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,normal);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geo.normals),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(geo.indices),gl.STATIC_DRAW);
      buffers[name]={position,normal,index,count:geo.indices.length};
    }

    let width=1,height=1,dpr=1,currentWorld="",worldObjects=[];
    let activePalette=palettes.city;
    let quality=1;
    function resize(){
      dpr=Math.min(window.devicePixelRatio||1,quality>0.8?1.6:1.15);
      const w=Math.max(1,Math.floor(canvas.clientWidth*dpr)),h=Math.max(1,Math.floor(canvas.clientHeight*dpr));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      width=w;height=h;gl.viewport(0,0,w,h);
    }
    function drawMesh(name,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0,glow=0){
      const b=buffers[name]||buffers.box;
      gl.bindBuffer(gl.ARRAY_BUFFER,b.position);gl.enableVertexAttribArray(loc.position);gl.vertexAttribPointer(loc.position,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,b.normal);gl.enableVertexAttribArray(loc.normal);gl.vertexAttribPointer(loc.normal,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.index);
      gl.uniformMatrix4fv(loc.model,false,compose(x,y,z,sx,sy,sz,rx,ry,rz));
      gl.uniform3fv(loc.color,color);gl.uniform1f(loc.glow,glow);
      gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
    }
    function seeded(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
    function buildWorld(world){
      if(currentWorld===world)return;
      currentWorld=world;activePalette=palettes[world]||palettes.city;worldObjects=[];
      const rand=seeded(world.split("").reduce((a,c)=>a+c.charCodeAt(0),1729));
      const colors=activePalette.buildings;
      for(let side of [-1,1]){
        for(let i=0;i<18;i++){
          const z=-i*5.7-3-rand()*2,x=side*(7.8+rand()*5.4),h=4+rand()*15,w=2.2+rand()*2.2,d=2.2+rand()*2.0;
          const color=colors[Math.floor(rand()*colors.length)];
          worldObjects.push({kind:"building",x,y:h/2-0.18,z,w,h,d,color});
          if(i%2===0){
            for(let row=0;row<Math.min(5,Math.floor(h/2.5));row++){
              const windowColor=rand()>0.5?[0.25,0.68,0.92]:[0.95,0.62,0.25];
              worldObjects.push({kind:"window",x:x-side*(w*.18),y:0.65+row*1.35,z:z+d*.51,w:.18,h:.42,d:.04,color:windowColor});
              worldObjects.push({kind:"window",x:x+side*(w*.18),y:0.65+row*1.35,z:z+d*.51,w:.18,h:.42,d:.04,color:windowColor});
            }
          }
        }
      }
      for(let i=0;i<13;i++){
        const z=-i*8-4;
        for(let side of [-1,1]){
          worldObjects.push({kind:"lamp",x:side*5.1,y:2.5,z,w:.16,h:5,d:.16,color:[0.25,0.38,0.52]});
          worldObjects.push({kind:"lampLight",x:side*5.1,y:5.0,z,w:.5,h:.13,d:.5,color:activePalette.neon});
        }
      }
    }
    function drawWorld(){
      for(const item of worldObjects){
        if(item.kind==="building")drawMesh("box",item.x,item.y,item.z,item.w,item.h,item.d,item.color);
        else if(item.kind==="window")drawMesh("box",item.x,item.y,item.z,item.w,item.h,item.d,item.color,0,0,0,.38);
        else if(item.kind==="lamp")drawMesh("box",item.x,item.y,item.z,item.w,item.h,item.d,item.color);
        else drawMesh("sphere",item.x,item.y,item.z,item.w,item.h,item.d,item.color,0,0,0,.62);
      }
    }
    function drawRoad(now,speed){
      drawMesh("box",0,-.34,-34,9.3,.28,82,activePalette.road);
      drawMesh("box",-4.72,-.34,-34,.22,.33,82,activePalette.neon,0,0,0,.2);
      drawMesh("box",4.72,-.34,-34,.22,.33,82,activePalette.neon,0,0,0,.2);
      const offset=(now*speed*.38)%5.1;
      for(const x of [-1.52,1.52]){
        for(let i=0;i<15;i++){
          const z=-i*5.1+offset-2.0;
          drawMesh("box",x,-.175,z,.065,.035,2.4,[0.58,0.71,0.80],0,0,0,.10);
        }
      }
      drawMesh("box",0,-.18,7.0,9.5,.06,.22,activePalette.neon,0,0,0,.25);
    }
    function drawRunner(x,z,jump,now,color=[0.1,0.85,0.95],scaleFactor=1,ghost=false){
      const s=clamp(Number(scaleFactor)||1,.72,1.12);
      const stride=Math.sin(now*12.5)*.34;
      const armSwing=-stride*.72;
      const bob=Math.abs(Math.cos(now*12.5))*.025;
      const sway=Math.sin(now*6.2)*.025;
      const y=jump+bob;
      const jacket=color.map(v=>clamp(v*.88+.035,0,1));
      const jacketLight=color.map(v=>clamp(v*1.12+.10,0,1));
      const jacketDark=color.map(v=>clamp(v*.48,0,1));
      const pants=[.075,.12,.22],pantsLight=[.12,.19,.31],skin=[.96,.72,.57];
      const hair=[.045,.055,.085],shoe=[.91,.95,1],shoeSole=[.12,.17,.24];
      const part=(name,px,py,pz,sx,sy,sz,tint,rz=0,glow=0)=>{
        drawMesh(name,x+px*s,y+py*s,z+pz*s,sx*s,sy*s,sz*s,tint,0,0,rz,glow);
      };

      if(!ghost)part("sphere",0,.055,0,.54,.085,.48,[.012,.022,.038],0,.06);

      // Running shoes and legs: rounded segments make the silhouette read as a person.
      const leftHip=-.17,rightHip=.17;
      for(const [side,hip,step] of [[-1,leftHip,stride],[1,rightHip,-stride]]){
        const kneeX=hip+Math.sin(step)*.055;
        part("sphere",kneeX,.62,-.005,.245,.47,.255,pants,step);
        part("sphere",kneeX,.285,.025,.19,.34,.205,pantsLight,-step*.42);
        part("box",hip+Math.sin(step)*.08,.085,.13,.34,.17,.48,shoe,step*.12,.02);
        part("box",hip+Math.sin(step)*.08,.018,.12,.345,.055,.49,shoeSole,step*.12);
        part("box",hip+Math.sin(step)*.08,.175,.235,.20,.045,.055,jacketLight,step*.12,.08);
      }

      // Backpack, body and jacket details.
      if(!ghost)part("box",0,1.12,-.225,.40,.55,.18,[.055,.075,.12],0,.02);
      part("sphere",0,1.10+sway,0,.59,.72,.365,jacket,0,ghost?.32:.08);
      part("sphere",0,1.34+sway,.005,.55,.34,.36,jacketLight,0,ghost?.28:.05);
      part("sphere",0,1.47+sway,.005,.37,.15,.29,jacketDark,0,.025);
      part("box",0,1.16+sway,.195,.17,.20,.035,ghost?[.82,.78,1]:[.97,.94,.84],0,.22);
      part("box",0,1.40+sway,.27,.30,.095,.12,jacketDark,0,.015);

      // Sleeves, forearms and gloves swing opposite to the legs.
      for(const [side,swing] of [[-1,armSwing],[1,-armSwing]]){
        part("sphere",side*.40,1.13+sway,0,.235,.47,.245,jacket,swing*.72,ghost?.30:.025);
        part("sphere",side*.43,.84+sway,.035,.19,.34,.205,jacketLight,swing*.38,ghost?.26:0);
        part("sphere",side*.44,.625+sway,.075,.17,.17,.17,ghost?[.72,.69,.94]:skin,0,.015);
      }

      // Neck, face and hair give the runner a clear human profile.
      part("sphere",0,1.56,.005,.17,.20,.17,skin);
      part("sphere",0,1.79,.035,.39,.43,.36,skin,0,ghost?.28:.01);
      part("sphere",0,1.97,-.035,.405,.235,.365,hair,0,ghost?.24:0);
      part("sphere",-.18,1.82,-.015,.12,.235,.31,hair,0,ghost?.22:0);
      part("sphere",.18,1.82,-.015,.12,.235,.31,hair,0,ghost?.22:0);
      part("sphere",-.105,1.815,.207,.078,.058,.032,[.98,.99,1],0,.02);
      part("sphere",-.105,1.815,.228,.027,.039,.018,[.055,.075,.11],0,.04);
      part("sphere",.105,1.815,.207,.078,.058,.032,[.98,.99,1],0,.02);
      part("sphere",.105,1.815,.228,.027,.039,.018,[.055,.075,.11],0,.04);
      part("sphere",0,1.735,.222,.045,.055,.035,skin);
      part("box",0,1.66,.222,.105,.022,.025,[.28,.085,.10]);

    }
    function drawCar(x,z,seed=0){
      const body=seed%2?[.82,.20,.20]:[.11,.48,.75];
      drawMesh("box",x,.68,z,.96,.78,1.65,body,0,0,0,.04);
      drawMesh("box",x,1.15,z-.18,.78,.52,.78,[.13,.19,.28]);
      drawMesh("box",x-.34,.72,z+.82,.18,.16,.07,[1,.83,.34],0,0,0,.3);
      drawMesh("box",x+.34,.72,z+.82,.18,.16,.07,[1,.83,.34],0,0,0,.3);
      for(const side of [-1,1])for(const end of [-1,1]){
        drawMesh("sphere",x+side*.52,.33,z+end*.55,.26,.34,.34,[.025,.035,.05],0,0,Math.PI/2);
      }
    }
    function drawBarrier(x,z){
      drawMesh("box",x,.63,z,1.75,.35,.30,[.91,.37,.11],0,0,0,.08);
      for(let i=-2;i<=2;i++)drawMesh("box",x+i*.32,.63,z-.17,.13,.34,.05,i%2?[.95,.86,.54]:[.13,.15,.19]);
      for(let side of [-1,1])drawMesh("box",x+side*.72,.30,z,.18,.55,.25,[.24,.27,.32]);
    }
    function drawConstruction(x,z){
      for(const offset of [-.48,0,.48]){
        drawMesh("cone",x+offset,.39,z,.42,.78,.42,[1,.39,.09],0,0,0,.06);
        drawMesh("box",x+offset,.16,z,.47,.12,.47,[.93,.89,.76]);
      }
    }
    function drawObstacle(obj){
      if(obj.type==="car")drawCar(obj.laneX,obj.z,obj.seed||0);
      else if(obj.type==="barrier")drawBarrier(obj.laneX,obj.z);
      else drawConstruction(obj.laneX,obj.z);
      if(obj.z>-3)drawMesh("sphere",obj.laneX,obj.type==="car"?1.8:1.25,obj.z,.13,.13,.13,[1,.24,.29],0,0,0,.75);
    }
    function drawCoin(obj,now){
      const bob=Math.sin(now*4+obj.spin)*.13;
      drawMesh("torus",obj.laneX,1.25+bob,obj.z,.92,.92,.92,[1,.73,.15],Math.PI/2,now*1.3+obj.spin,0,.58);
      drawMesh("sphere",obj.laneX,1.25+bob,obj.z,.15,.15,.15,[1,.93,.58],0,0,0,.9);
    }
    function drawWorldObjects(objects,now){
      for(const obj of objects){
        if(obj.z < -65 || obj.z > 12)continue;
        if(obj.kind==="coin")drawCoin(obj,now);
        else drawObstacle(obj);
      }
    }
    function render(frame){
      const world=frame.world||"city";buildWorld(world);resize();
      gl.clearColor(activePalette.sky[0],activePalette.sky[1],activePalette.sky[2],1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const seconds=frame.time||0,aspect=width/Math.max(1,height);
      const projection=perspective(Math.PI/3.15,aspect,.1,135);
      const targetX=lanePosition(frame.lane)*.10;
      const view=lookAt([targetX,4.35,8.0],[targetX*.25,1.2,-17],[0,1,0]);
      gl.uniformMatrix4fv(loc.view,false,view);gl.uniformMatrix4fv(loc.projection,false,projection);
      drawWorld();drawRoad(seconds,frame.speed||13);
      drawWorldObjects(frame.objects||[],seconds);
      for(const player of frame.remotePlayers||[]){
        const laneX=lanePosition(player.lane);
        if(player.user_id===frame.userId)continue;
        drawRunner(laneX,2.6,Math.max(0,Number(player.jump)||0),seconds,[.47,.38,1],.86,true);
      }
      drawRunner(lanePosition(frame.lane),2.25,frame.jump||0,seconds,frame.runnerColor||[.10,.83,.94],1,false);
      drawMesh("box",0,-.20,10,9.3,.12,8,[.025,.04,.07]);
      return { playerX:width*.5+(lanePosition(frame.lane)/10)*width*.72, playerY:height*.86 };
    }
    function setQuality(value){quality=clamp(Number(value)||1,.55,1.2);}
    function destroy(){for(const b of Object.values(buffers)){gl.deleteBuffer(b.position);gl.deleteBuffer(b.normal);gl.deleteBuffer(b.index);}gl.deleteProgram(program);}
    return {render,resize,setQuality,destroy,get size(){return {width,height};}};
  }

  window.DontStop3DRenderer={create,palettes,laneIndex,lanePosition};
})();