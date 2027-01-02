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


  const DISTRICTS = {
    'neon-city': { label:'NEON CITY', roadStyle:'neon', accent:[0.12,0.86,1], secondary:[0.58,0.36,1], ground:[0.045,0.09,0.16] },
    industrial:  { label:'INDUSTRIAL DISTRICT', roadStyle:'industrial', accent:[1,0.48,0.16], secondary:[0.93,0.72,0.38], ground:[0.12,0.105,0.095] },
    skyline:     { label:'SKYLINE DISTRICT', roadStyle:'skyline', accent:[0.36,0.82,1], secondary:[0.63,0.48,1], ground:[0.055,0.10,0.18] }
  };
  const DISTRICT_SEQUENCE = ['neon-city','industrial','skyline'];
  const DISTRICT_DURATION = 42;
  const WORLD_LOOP_LENGTH = 108;
  const districtAt = seconds => DISTRICT_SEQUENCE[Math.floor(Math.max(0,Number(seconds)||0)/DISTRICT_DURATION)%DISTRICT_SEQUENCE.length];
  const mixColor = (a,b,t) => a.map((v,i)=>v*(1-t)+b[i]*t);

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
      "attribute vec3 aPosition;attribute vec3 aNormal;uniform mat4 uModel;uniform mat4 uView;uniform mat4 uProjection;varying vec3 vNormal;varying vec3 vViewPosition;varying float vFogDepth;void main(){vec4 viewPosition=uView*uModel*vec4(aPosition,1.0);vViewPosition=viewPosition.xyz;vNormal=normalize(mat3(uModel)*aNormal);vFogDepth=max(0.0,-viewPosition.z);gl_Position=uProjection*viewPosition;}");
    const fragment=compile(gl,gl.FRAGMENT_SHADER,
      "precision mediump float;uniform vec3 uColor;uniform vec3 uFogColor;uniform float uGlow;varying vec3 vNormal;varying vec3 vViewPosition;varying float vFogDepth;void main(){vec3 normal=normalize(vNormal);vec3 lightDir=normalize(vec3(-0.35,0.82,0.44));vec3 viewDir=normalize(-vViewPosition);float diffuse=max(dot(normal,lightDir),0.0);float hemisphere=0.5+0.5*normal.y;float shade=0.42+diffuse*0.52+hemisphere*0.12;vec3 base=uColor*shade;float specular=pow(max(dot(reflect(-lightDir,normal),viewDir),0.0),24.0);float rim=pow(1.0-max(dot(normal,viewDir),0.0),2.0);vec3 highlights=vec3(0.42,0.68,0.98)*specular*0.16+uColor*rim*0.10;vec3 emissive=uColor*min(1.5,uGlow*1.12);vec3 lit=base+highlights+emissive;float fog=smoothstep(30.0,98.0,vFogDepth);vec3 color=mix(lit,uFogColor,fog*0.72);gl_FragColor=vec4(color,1.0);}");
    const program=gl.createProgram();if(!program)throw new Error("Unable to create WebGL program.");
    gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||"Program linking failed.");
    return program;
  }

  function create(canvas) {
    const isSmallScreen=Boolean(window.matchMedia?.('(max-width: 700px)')?.matches||window.matchMedia?.('(pointer: coarse)')?.matches);
    const deviceCores=Number(window.navigator?.hardwareConcurrency||8);
    const deviceMemory=Number(window.navigator?.deviceMemory||8);
    const isLowResource=isSmallScreen||deviceCores<=4||deviceMemory<=4;
    const gl=canvas.getContext("webgl",{alpha:false,antialias:!isLowResource,powerPreference:"high-performance"});
    if(!gl)throw new Error("WebGL is not available on this device.");
    const program=createProgram(gl);
    const loc={
      position:gl.getAttribLocation(program,"aPosition"),normal:gl.getAttribLocation(program,"aNormal"),
      model:gl.getUniformLocation(program,"uModel"),view:gl.getUniformLocation(program,"uView"),
      projection:gl.getUniformLocation(program,"uProjection"),color:gl.getUniformLocation(program,"uColor"),
      glow:gl.getUniformLocation(program,"uGlow"),fogColor:gl.getUniformLocation(program,"uFogColor")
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

    let width=1,height=1,dpr=1,currentWorld="",currentDistrict="",worldObjects=[];
    let activePalette=palettes.city;
    let activeDistrict=DISTRICTS['neon-city'];
    let quality=isSmallScreen?0.68:(isLowResource?0.82:1);
    function resize(){
      const dprLimit=quality>=0.95?1.6:quality>=0.78?1.3:1.05;
      dpr=Math.min(window.devicePixelRatio||1,dprLimit);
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

    function buildWorld(world,district='neon-city'){
      if(currentWorld===world&&currentDistrict===district)return;
      currentWorld=world;currentDistrict=district;
      const base=palettes[world]||palettes.city;
      activeDistrict=DISTRICTS[district]||DISTRICTS['neon-city'];
      activePalette={...base,neon:mixColor(base.neon,activeDistrict.accent,.66),accent:activeDistrict.accent,road:mixColor(base.road,activeDistrict.ground,.34)};
      worldObjects=[];
      const rand=seeded((world+':'+district).split("").reduce((a,c)=>a+c.charCodeAt(0),1729));
      const colors=activePalette.buildings,accent=activeDistrict.accent,secondary=activeDistrict.secondary;
      const industrial=district==='industrial',skyline=district==='skyline';
      const add=(kind,props)=>worldObjects.push({kind,...props});
      for(const side of [-1,1]){
        for(let i=0;i<17;i++){
          const z=-i*6.25-4-rand()*1.4;
          const h=industrial?4.8+rand()*4.8:skyline?12+rand()*16:6+rand()*15;
          const w=industrial?3.2+rand()*2.6:skyline?2.25+rand()*2.0:2.4+rand()*2.4;
          const d=industrial?4.0+rand()*2.0:3.0+rand()*2.2;
          const x=side*(8.0+rand()*3.3),color=colors[Math.floor(rand()*colors.length)];
          add('building',{x,y:h/2-.16,z,w,h,d,color,side});
          add('roof',{x,y:h-.02,z,w:w+.12,d:d+.12,color:mixColor(color,[.28,.38,.50],.25)});
          if(!industrial&&i%2===0){
            add('facade-strip',{x:x-w*.43,y:h*.52,z:z+d*.515,w:.055,h:h*.86,d:.055,color:accent});
            add('facade-strip',{x:x+w*.43,y:h*.52,z:z+d*.515,w:.055,h:h*.86,d:.055,color:secondary});
          }
          if(skyline&&i%6===0){
            add('antenna',{x:x+side*w*.17,y:h+.55,z,w:.10,h:1.25,d:.10,color:accent});
            add('roof',{x:x-side*w*.18,y:h+.20,z,w:.55,d:.55,color:secondary});
          }
          if(!industrial&&i%3===0){
            const floors=Math.min(skyline?3:2,Math.max(2,Math.floor(h/3.0)));
            for(let row=0;row<floors;row++){
              const windowY=.85+row*(h/(floors+1));
              for(const column of [-1,0,1]){
                const frontX=x+column*w*.28,windowColor=rand()>.42?accent:secondary;
                add('window',{x:frontX,y:windowY,z:z+d*.505,w:skyline ? .18 : .16,h:skyline ? .72 : .48,d:.045,color:windowColor,phase:rand()*8});
              }
            }
          }else if(industrial&&i%4===0){
            for(const column of [-1,1])add('window',{x:x+column*w*.24,y:1.35,z:z+d*.505,w:.30,h:.42,d:.05,color:secondary,phase:rand()*8});
          }
          if(industrial){
            if(i%3===0)add('factory-pipe',{x:x+side*w*.30,y:h+.50,z:z-d*.18,w:.32,h:1.25+rand()*.65,d:.32,color:mixColor(color,[.38,.43,.48],.48)});
            if(i%10===0){
              add('container',{x:side*(9.2+rand()*.25),y:.82,z:z+2.6,w:2.0,h:1.55,d:3.2,color:rand()>.5?[.72,.27,.12]:[.16,.39,.48]});
              add('container',{x:side*(9.25+rand()*.25),y:2.40,z:z+2.6,w:2.0,h:1.52,d:3.2,color:rand()>.5?[.16,.34,.42]:[.70,.39,.13]});
            }
            if(i===5)add('crane',{x:side*10.0,y:0,z:z-1,w:1.0,h:9.0,d:1.0,color:[.28,.34,.39],side});
            if(i===0||i===12)add('smoke',{x:x+side*.6,y:h+1.6,z,w:.62,h:.70,d:.62,color:[.34,.37,.40],phase:rand()*8});
          }else if(skyline){
            if(side===1&&i%6===0){
              add('skybridge',{x:0,y:6.4+rand()*2,z:z-2,w:10.8,h:.55,d:.75,color:mixColor(accent,[.30,.42,.58],.55)});
              add('skybridge-rail',{x:0,y:7.0+rand()*2,z:z-2,w:10.7,h:.12,d:.14,color:secondary});
            }
            if(i%6===1)add('billboard',{x:x-side*(w*.15),y:h*.58,z:z+d*.53,w:1.5,h:.85,d:.12,color:secondary,accent});
          }else{
            if(i%6===1)add('billboard',{x:x-side*(w*.15),y:2.6,z:z+d*.53,w:1.65,h:.92,d:.12,color:secondary,accent});
            if(i%6===0)add('tree',{x:side*(6.25+rand()*.2),y:0,z:z-1,color:[.10,.42,.34]});
            if(i%8===2)add('awning',{x:x-side*(w*.12),y:1.45,z:z+d*.53,w:1.7,h:.18,d:.7,color:accent});
          }
        }
      }
      for(let i=0;i<7;i++){
        const z=-i*12.5-5;
        for(const side of [-1,1]){
          add('lamp',{x:side*5.25,y:2.55,z,w:.13,h:5.1,d:.13,color:[.20,.32,.44]});
          add('lamp-light',{x:side*5.25,y:5.02,z,w:.50,h:.16,d:.50,color:accent,phase:i*.7});
          if(!industrial&&i%3===0)add('signal',{x:side*4.85,y:0,z:z-2.0,w:.18,h:3.0,d:.18,color:accent,phase:i*.9});
        }
      }
      for(const z of [-25,-78])add('gateway',{x:0,y:0,z,w:10.1,h:5.2,d:.32,color:accent,secondary});
    }
    function scrollWorldZ(baseZ,seconds,speed){
      const offset=(Math.max(0,seconds)*Math.max(8,Number(speed)||13)*.38)%WORLD_LOOP_LENGTH;
      return ((baseZ+offset+WORLD_LOOP_LENGTH*4)%WORLD_LOOP_LENGTH)-WORLD_LOOP_LENGTH;
    }
    function drawWorld(seconds,speed){
      for(let index=0;index<worldObjects.length;index++){
        const item=worldObjects[index],z=scrollWorldZ(item.z,seconds,speed);
        if(z<-99||z>4)continue;
        if(z < -58 && (item.kind==='window'||item.kind==='facade-strip'||item.kind==='billboard'||item.kind==='lamp-light'||item.kind==='signal'||item.kind==='awning'))continue;
        if(quality<.72){
          if(item.kind==='window')continue;
          if(item.kind==='facade-strip')continue;
          if(item.kind==='billboard'&&index%2!==0)continue;
          if(item.kind==='lamp-light')continue;
          if(item.kind==='smoke')continue;
          if(item.kind==='awning')continue;
        }
        if(item.kind==='building')drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color);
        else if(item.kind==='roof')drawMesh('box',item.x,item.y,z,item.w,.14,item.d,item.color);
        else if(item.kind==='window'){
          const pulse=.20+.22*(.5+.5*Math.sin(seconds*1.55+(item.phase||0)));
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color,0,0,0,pulse);
        }else if(item.kind==='facade-strip'){
          const pulse=.16+.18*(.5+.5*Math.sin(seconds*1.35+(item.x||0)));
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color,0,0,0,pulse);
        }else if(item.kind==='lamp'){
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color);
          drawMesh('box',item.x+Math.sign(item.x)*.34,item.y+2.35,z,.72,.10,.18,activeDistrict.accent,0,0,-Math.sign(item.x)*.18,.18);
        }else if(item.kind==='lamp-light'){
          if(quality>=.8){
            const pulse=.38+.2*(.5+.5*Math.sin(seconds*2.1+(item.phase||0)));
            drawMesh('sphere',item.x,item.y,z,item.w,item.h,item.d,item.color,0,0,0,pulse);
          }
        }else if(item.kind==='billboard'){
          drawMesh('box',item.x,item.y,z,item.w+.18,item.h+.18,.16,[.035,.055,.10]);
          const pulse=.22+.28*(.5+.5*Math.sin(seconds*3+(item.x||0)));
          drawMesh('box',item.x,item.y,z+.10,item.w,item.h,.06,item.color,0,0,0,pulse);
          drawMesh('box',item.x,item.y-item.h*.32,z+.145,item.w*.66,.055,.035,item.accent,0,0,0,.5);
        }else if(item.kind==='container'){
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color);
          if(quality>=.8)for(let rib=-1;rib<=1;rib++)drawMesh('box',item.x+rib*.42,item.y,z+item.d*.505,.045,item.h*.9,.035,mixColor(item.color,[.86,.89,.92],.36));
        }else if(item.kind==='crane'){
          drawMesh('box',item.x,item.y+item.h*.5,z,item.w,item.h,item.d,item.color);
          drawMesh('box',item.x-item.side*item.h*.44,item.y+item.h*.92,z,item.h*.95,.25,.35,activeDistrict.secondary);
          drawMesh('box',item.x+item.h*.02,item.y+item.h*.60,z,.15,item.h*.78,.15,item.color);
          drawMesh('box',item.x+item.h*.18,item.y+item.h*.34,z,.10,item.h*.34,.10,activeDistrict.secondary);
        }else if(item.kind==='factory-pipe'){
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color);
          drawMesh('box',item.x,item.y+item.h*.48,z,item.w*1.35,.15,item.d*1.35,activeDistrict.secondary);
        }else if(item.kind==='smoke'){
          const drift=Math.sin(seconds*.45+(item.phase||0))*.28,puff=.8+.12*Math.sin(seconds*1.4+(item.phase||0));
          drawMesh('sphere',item.x+drift,item.y+Math.sin(seconds*.7+(item.phase||0))*.22,z,item.w*puff,item.h*puff,item.d*puff,item.color,0,0,0,.03);
        }else if(item.kind==='skybridge'){
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color,0,0,0,.05);
          drawMesh('box',item.x,item.y-item.h*.70,z,item.w,.10,.12,activeDistrict.secondary,0,0,0,.12);
        }else if(item.kind==='skybridge-rail'){
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color,0,0,0,.12);
        }else if(item.kind==='antenna'){
          drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color);
          if(quality>=.8)drawMesh('sphere',item.x,item.y+item.h*.56,z,.28,.28,.28,activeDistrict.accent,0,0,0,.65);
        }else if(item.kind==='awning')drawMesh('box',item.x,item.y,z,item.w,item.h,item.d,item.color,0,0,0,.18);
        else if(item.kind==='tree'){
          drawMesh('box',item.x,.85,z,.18,1.7,.18,[.27,.20,.14]);
          drawMesh('sphere',item.x,2.0,z,.95,1.65,.90,item.color);
        }else if(item.kind==='gateway'){
          drawMesh('box',item.x-item.w*.47,item.h*.46,z,.34,item.h,.42,item.color,0,0,0,.35);
          drawMesh('box',item.x+item.w*.47,item.h*.46,z,.34,item.h,.42,item.color,0,0,0,.35);
          drawMesh('box',item.x,item.h*.94,z,item.w,.34,.48,item.color,0,0,0,.42);
          drawMesh('box',item.x,item.h*.94+.22,z+.26,item.w*.52,.14,.08,item.secondary,0,0,0,.7);
        }else if(item.kind==='signal'){
          drawMesh('box',item.x,1.4,z,item.w,2.8,item.d,[.14,.18,.23]);
          const phase=Math.floor(seconds*1.4+(item.phase||0))%3;
          const signalColors=[[1,.18,.18],[1,.68,.12],[.18,.95,.48]];
          if(quality<.8)drawMesh('sphere',item.x,item.y+2.25-phase*.62,z+.12,.20,.20,.12,signalColors[phase],0,0,0,.75);
          else for(let lamp=0;lamp<3;lamp++)drawMesh('sphere',item.x,item.y+2.25-lamp*.62,z+.12,.20,.20,.12,signalColors[lamp],0,0,0,lamp===phase ? .75 : .08);
        }
      }
    }
    function drawRoad(seconds,speed){
      drawMesh('box',0,-.15,-48,10.2,.30,112,activePalette.road);
      drawMesh('box',-4.92,-.12,-48,.22,.38,112,activeDistrict.accent,0,0,0,.16);
      drawMesh('box',4.92,-.12,-48,.22,.38,112,activeDistrict.accent,0,0,0,.16);
      for(const side of [-1,1]){
        drawMesh('box',side*5.55,-.09,-48,.95,.22,112,activeDistrict.ground);
        drawMesh('box',side*6.08,-.09,-48,.10,.22,112,mixColor(activeDistrict.accent,[.5,.58,.68],.55));
        drawMesh('box',side*7.42,-.17,-48,1.85,.26,112,mixColor(activePalette.road,[.025,.035,.055],.35));
        drawMesh('box',side*6.42,.01,-48,.045,.04,112,activeDistrict.secondary,0,0,0,.12);
      }
      const offset=(seconds*speed*.38)%5.1;
      for(const x of [-1.52,1.52])for(let i=0;i<12;i++){
        const z=-i*5.1+offset-2.0;
        drawMesh('box',x,.0125,z,.065,.025,2.4,[.70,.79,.88],0,0,0,.08);
      }
      const guideCount=quality<.72?4:8;
      const guideOffset=(seconds*speed*.42)%7.2;
      for(const x of [-3.02,3.02])for(let i=0;i<guideCount;i++){
        const z=-i*7.2+guideOffset-2.4;
        drawMesh('box',x,.0125,z,.035,.025,1.35,activeDistrict.secondary,0,0,0,.16);
      }
      const crossing=(seconds*speed*.25)%24;
      for(let bar=0;bar<5;bar++){
        const z=-bar*.42-crossing+1;
        if(z<4&&z>-95)drawMesh('box',(bar-3)*1.24,.0175,z,.82,.035,.24,[.56,.68,.78]);
      }
      for(let i=0;i<9;i++){
        const z=-i*11.8+((seconds*speed*.45)%11.8);
        drawMesh('box',0,.0125,z,9.7,.025,.10,activeDistrict.accent,0,0,0,.10);
      }
      if(activeDistrict.roadStyle==='industrial'){
        const hazard=[1,.66,.16];
        const offset=(seconds*speed*.24)%10.5;
        const detailCount=quality<.72?3:6;
        for(let i=0;i<detailCount;i++){
          const z=-i*10.5+offset-3;
          for(const side of [-1,1]){
            drawMesh('box',side*4.48,.0225,z,.10,.045,1.35,hazard,0,0,side*.12,.10);
            drawMesh('box',side*6.55,.0225,z,.20,.045,.72,activeDistrict.secondary,0,0,0,.04);
          }
        }
      }else if(activeDistrict.roadStyle==='skyline'){
        const offset=(seconds*speed*.38)%5.4;
        const detailCount=quality<.72?5:10;
        for(let i=0;i<detailCount;i++){
          const z=-i*5.4+offset-2;
          drawMesh('box',0,.0225,z,.12,.045,.36,activeDistrict.accent,0,0,0,.30);
          for(const side of [-1,1])drawMesh('box',side*4.48,.02,z,.08,.04,.48,activeDistrict.secondary,0,0,0,.22);
        }
      }else{
        const offset=(seconds*speed*.35)%12;
        const detailCount=quality<.72?2:4;
        for(let i=0;i<detailCount;i++){
          const z=-i*12+offset-4;
          drawMesh('box',-4.45,.02,z,.07,.04,.72,activeDistrict.secondary,0,0,0,.22);
          drawMesh('box',4.45,.02,z,.07,.04,.72,activeDistrict.secondary,0,0,0,.22);
        }
      }
    }
    function drawAmbientTraffic(seconds,speed){
      for(const side of [-1,1])for(let i=0;i<(quality<.72?1:2);i++){
        const phase=(seconds*speed*.48+i*37+(side>0?16:0))%92;
        const direction=side<0?1:-1;
        const z=direction>0?-97+phase:-5-phase;
        drawCar(side*(7.42+(i%2)*.22),z,i+(side>0?2:0),direction,quality>=.8);
      }
    }
    function drawWeather(seconds,speed,district){
      if(district==='skyline')return;
      const count=quality<.72?7:quality<.9?10:14,isIndustrial=district==='industrial';
      for(let i=0;i<count;i++){
        const x=((i*37.7)%16.4)-8.2;
        const y=isIndustrial?1.8+((i*17)%42)/10:2.8+((i*13)%48)/10;
        const travel=(i*19.4+seconds*speed*(isIndustrial ? .42 : .82))%82,z=-travel;
        const tint=isIndustrial?[.88,.53,.26]:[.46,.78,.95];
        drawMesh('box',x,y,z,isIndustrial ? .045 : .025,isIndustrial ? .045 : .025,isIndustrial ? .48 : 1.12,tint,.18,0,.10,isIndustrial ? .06 : .22);
      }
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
      part("box",0,1.15+sway,.338,.055,.42,.035,jacketLight,0,.16);
      part("box",0,.91+sway,.333,.30,.045,.035,[.77,.91,.98],0,.13);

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
    function drawCar(x,z,seed=0,direction=1,detail=true){
      const body=seed%2?[.82,.20,.20]:[.11,.48,.75];
      const glass=[.10,.22,.34],highlight=mixColor(body,[.98,.99,1],.20);
      drawMesh("sphere",x,.014,z,1.08,.028,1.82,[.018,.025,.038],0,0,0,.02);
      drawMesh("box",x,.68,z,.96,.78,1.65,body,0,0,0,.04);
      drawMesh("box",x,1.15,z-direction*.18,.78,.52,.78,[.13,.19,.28]);
      drawMesh("box",x,1.16,z+direction*.22,.68,.30,.055,glass,0,0,0,.05);
      drawMesh("box",x-.405,1.15,z-direction*.16,.055,.30,.58,[.08,.17,.27]);
      drawMesh("box",x+.405,1.15,z-direction*.16,.055,.30,.58,[.08,.17,.27]);
      drawMesh("box",x,.89,z+direction*.47,.72,.055,.34,highlight,0,0,0,.10);
      drawMesh("box",x,.42,z-direction*.83,.68,.12,.075,[.58,.08,.09],0,0,0,.16);
      drawMesh("box",x-.34,.72,z+direction*.82,.18,.16,.07,[1,.83,.34],0,0,0,.3);
      drawMesh("box",x+.34,.72,z+direction*.82,.18,.16,.07,[1,.83,.34],0,0,0,.3);
      if(detail)for(const side of [-1,1])for(const end of [-1,1]){
        drawMesh("sphere",x+side*.52,.17,z+end*.55,.26,.34,.34,[.025,.035,.05],0,0,Math.PI/2);
        drawMesh("sphere",x+side*.52,.17,z+end*.55,.115,.16,.16,[.32,.42,.53],0,0,Math.PI/2,.03);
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
        drawMesh("box",x+offset,.06,z,.47,.12,.47,[.93,.89,.76]);
      }
    }
    function drawObstacle(obj){
      if(obj.type==="car")drawCar(obj.laneX,obj.z,obj.seed||0);
      else if(obj.type==="barrier")drawBarrier(obj.laneX,obj.z);
      else drawConstruction(obj.laneX,obj.z);
      // Collision proximity is communicated by the lane HUD; no floating beacon is drawn above obstacles.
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
      const world=frame.world||"city";
      const district=frame.district||districtAt(frame.time||0);
      buildWorld(world,district);resize();
      gl.clearColor(activePalette.sky[0],activePalette.sky[1],activePalette.sky[2],1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const seconds=frame.time||0,aspect=width/Math.max(1,height);
      const projection=perspective(Math.PI/3.15,aspect,.1,135);
      const targetX=lanePosition(frame.lane)*.10;
      const cameraSway=Math.sin(seconds*.68)*.045;
      const view=lookAt([targetX+cameraSway,4.35,8.0],[targetX*.25+cameraSway*.3,1.2,-17],[0,1,0]);
      gl.uniformMatrix4fv(loc.view,false,view);gl.uniformMatrix4fv(loc.projection,false,projection);
      gl.uniform3fv(loc.fogColor,activePalette.sky);
      drawRoad(seconds,frame.speed||13);
      drawWorld(seconds,frame.speed||13);
      drawAmbientTraffic(seconds,frame.speed||13);
      drawWeather(seconds,frame.speed||13,district);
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

  window.DontStop3DRenderer={create,palettes,districts:DISTRICTS,districtSequence:DISTRICT_SEQUENCE,districtAt,laneIndex,lanePosition};
})();