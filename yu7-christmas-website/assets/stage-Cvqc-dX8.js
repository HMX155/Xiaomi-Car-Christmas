import{D as he,R as le,g as ce,E as ue,L as pe,h as gt,P as fe,C as Bt,S as Lt,N as Zt,i as Jt,j as q,k as P,l as de,f as xt,m as ge,B as N,b as M,A as H,n as j,o as Gt,p as Et,q as U,M as te,G as lt,r as dt,s as at,t as rt,u as mt,e as vt,d as Y,v as me,w as ve,W as we,x as ye,y as be,z as xe,H as Se,I as Rt,J as Me,c as Ut,V as Ae,K as Te}from"./three.module-DW7aDkK_.js";import{m as K,c as z,s as nt,e as _e,a as pt,l as it}from"./index-CM8NSwsk.js";function Pe(p){const s=new Float32Array(2097152),i=(h,n,l)=>Math.max(n,Math.min(l,h)),a=(h,n,l)=>{const m=i((l-h)/(n-h),0,1);return m*m*(3-2*m)},r=(h,n,l,m,f,v,d,g,w)=>{let y=n-m;for(;y>.5;)y-=1;for(;y<-.5;)y+=1;const b=l-f,C=Math.exp(-Math.pow(y/v,2)*2.2),x=Math.exp(-Math.pow(b/d,2)*2.2),T=C*x*g;h[0]+=w[0]*T,h[1]+=w[1]*T,h[2]+=w[2]*T};for(let h=0;h<512;h++){const n=h/511,l=(.5-n)*Math.PI;for(let m=0;m<1024;m++){const f=m/1023,v=(h*1024+m)*4,d=a(-.08,.22,l),g=Math.exp(-Math.pow(l/.2,2));let w=.012+d*.009+g*.022,y=.021+d*.016+g*.036,b=.038+d*.032+g*.045;const C=Math.exp(-Math.pow(((f-.28+.5)%1-.5)/.25,2)*2);b+=C*d*.1,y+=C*d*.055;const x=[w,y,b];if(r(x,f,n,.15,.43,.085,.035,8.8,[1,.77,.5]),r(x,f,n,.21,.4,.04,.02,3.2,[1,.88,.68]),r(x,f,n,.66,.44,.03,.13,6.4,[.48,.72,1]),r(x,f,n,.72,.42,.022,.09,2.6,[.75,.88,1]),r(x,f,n,.44,.1,.28,.035,2.3,[1,.87,.71]),r(x,f,n,.89,.49,.025,.035,1.4,[.95,.18,.19]),r(x,f,n,.4,.48,.028,.035,1,[.28,.85,.55]),r(x,f,n,.02,.46,.018,.03,1.25,[1,.72,.36]),l<0){const T=a(0,-.22,l);x[0]=w*(1-T*.55)+.025*T,x[1]=y*(1-T*.55)+.034*T,x[2]=b*(1-T*.55)+.042*T}s[v]=x[0],s[v+1]=x[1],s[v+2]=x[2],s[v+3]=1}}const o=new he(s,1024,512,le,ce);o.mapping=ue,o.colorSpace=pe,o.minFilter=gt,o.magFilter=gt,o.generateMipmaps=!1,o.needsUpdate=!0;const u=new fe(p);u.compileEquirectangularShader();const c=u.fromEquirectangular(o);return o.dispose(),u.dispose(),c.texture}function St(p){const e=document.createElement("canvas");return e.width=p,e.height=p,e}function Mt(p,{srgb:e=!0}={}){const t=new Bt(p);return t.colorSpace=e?Lt:Zt,t.minFilter=Jt,t.magFilter=gt,t.generateMipmaps=!0,t.needsUpdate=!0,t}function _t(p=128){const e=St(p),t=e.getContext("2d"),s=t.createRadialGradient(p/2,p/2,0,p/2,p/2,p/2);return s.addColorStop(0,"rgba(255,255,255,1)"),s.addColorStop(.18,"rgba(255,255,255,.92)"),s.addColorStop(.42,"rgba(255,255,255,.34)"),s.addColorStop(.7,"rgba(255,255,255,.08)"),s.addColorStop(1,"rgba(255,255,255,0)"),t.fillStyle=s,t.fillRect(0,0,p,p),Mt(e)}function Ce(p=256){const e=St(p),t=e.getContext("2d"),s=p/2,i=p/2;t.clearRect(0,0,p,p);const a=t.createRadialGradient(s,i,p*.02,s,i,p*.5);a.addColorStop(0,"rgba(255,229,166,.75)"),a.addColorStop(.22,"rgba(255,204,118,.25)"),a.addColorStop(.55,"rgba(255,186,80,.07)"),a.addColorStop(1,"rgba(255,186,80,0)"),t.fillStyle=a,t.fillRect(0,0,p,p);const r=p*.35,o=r*.43;t.beginPath();for(let c=0;c<10;c++){const h=c%2===0?r:o,n=-Math.PI/2+c*Math.PI/5,l=s+Math.cos(n)*h,m=i+Math.sin(n)*h;c===0?t.moveTo(l,m):t.lineTo(l,m)}t.closePath();const u=t.createLinearGradient(s-r,i-r,s+r,i+r);return u.addColorStop(0,"#fffdf0"),u.addColorStop(.45,"#ffe2a3"),u.addColorStop(1,"#f2b956"),t.shadowColor="rgba(255,205,112,.95)",t.shadowBlur=p*.09,t.fillStyle=u,t.fill(),t.shadowBlur=0,t.strokeStyle="rgba(255,247,224,.65)",t.lineWidth=Math.max(1,p*.008),t.stroke(),Mt(e)}function ze(p=256){const e=St(p),t=e.getContext("2d"),s=t.createRadialGradient(p/2,p/2,p*.06,p/2,p/2,p/2);return s.addColorStop(0,"rgba(0,0,0,.92)"),s.addColorStop(.45,"rgba(0,0,0,.68)"),s.addColorStop(.78,"rgba(0,0,0,.22)"),s.addColorStop(1,"rgba(0,0,0,0)"),t.fillStyle=s,t.fillRect(0,0,p,p),Mt(e,{srgb:!1})}function Re(p=256){const e=St(p),t=e.getContext("2d"),s=t.createRadialGradient(p/2,p/2,p*.22,p/2,p/2,p/2);return s.addColorStop(0,"rgba(255,255,255,0)"),s.addColorStop(.62,"rgba(255,255,255,.12)"),s.addColorStop(.77,"rgba(255,255,255,.55)"),s.addColorStop(.9,"rgba(255,255,255,.12)"),s.addColorStop(1,"rgba(255,255,255,0)"),t.fillStyle=s,t.fillRect(0,0,p,p),Mt(e)}function Fe(p=256){const e=St(p),t=e.getContext("2d"),s=t.createRadialGradient(p/2,p/2,p*.04,p/2,p/2,p/2);return s.addColorStop(0,"rgba(0,0,0,.86)"),s.addColorStop(.4,"rgba(0,0,0,.56)"),s.addColorStop(.72,"rgba(0,0,0,.2)"),s.addColorStop(1,"rgba(0,0,0,0)"),t.fillStyle=s,t.fillRect(0,0,p,p),Mt(e,{srgb:!1})}function ke(p){const e=new q({side:de,depthWrite:!1,fog:!1,uniforms:{uTime:{value:0},uTop:{value:new P("#010403")},uHorizon:{value:new P("#041b15")},uLow:{value:new P("#010705")},uNebulaA:{value:new P("#377e62")},uNebulaB:{value:new P("#b18a48")},uAccent:{value:new P("#77d8b3")}},vertexShader:`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      precision highp float;
      varying vec3 vDir;
      uniform float uTime;
      uniform vec3 uTop, uHorizon, uLow, uNebulaA, uNebulaB, uAccent;
      float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y); }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        float az = atan(d.z, d.x);
        // Deep-space blue instead of the old warm horizon.
        vec3 col = mix(uLow, uHorizon, smoothstep(-0.14, 0.10, h));
        col = mix(col, uTop, smoothstep(0.01, 0.70, h));

        // Milky-Way band: all azimuth terms use cos/sin (or period-2π sin)
        // so there is no colour seam when the camera orbits around ±π.
        vec2 q = vec2(cos(az), sin(az));
        float bandH = 0.30 + 0.14 * sin(az + 0.4) + 0.055 * sin(az * 2.0 - 0.8);
        float band = exp(-pow((h - bandH) / 0.20, 2.0));
        float n1 = noise(q * 2.5 + vec2(h * 2.2, 1.3) + uTime * 0.006);
        float n2 = noise(q * 5.3 + vec2(-h * 3.7, 4.1) + vec2(uTime * 0.004));
        float cloud = smoothstep(0.28, 0.82, n1 * 0.65 + n2 * 0.5);
        float wisps = smoothstep(0.45, 0.95, noise(q * 3.9 + vec2(h * 1.3, -2.0)));
        col += mix(uNebulaA, uNebulaB, n2) * band * (0.075 + cloud * 0.30);
        col += mix(uNebulaB, uNebulaA, n1) * band * wisps * 0.10;

        // A whisper of emerald / champagne airglow above the tree line.
        float glowBand = exp(-pow((h - 0.16) / 0.10, 2.0));
        col += vec3(0.035, 0.085, 0.05) * glowBand * 0.03 * (0.7 + 0.3 * sin(az * 3.0 + uTime * 0.05));
        col += vec3(0.10, 0.065, 0.025) * exp(-pow(h / 0.13, 2.0)) * 0.022 * (0.55 + 0.45 * sin(az * 2.0 + 0.5));

        // The chosen paint colour only tints the mist a little.
        col += uAccent * 0.018 * exp(-pow((h - 0.16) / 0.13, 2.0)) * (0.5 + 0.5 * cos(az + 0.9));
        // Micro-dithering hides 8-bit banding in the tall gradient.
        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.0009;
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),t=new xt(new ge(110,48,24),e);return t.name="sky-dome",t.renderOrder=-1e3,t.frustumCulled=!1,p.add(t),{mesh:t,material:e}}function Oe(p,{reduced:e=!1}={}){const t=K(122501),s=e?380:1100,i=new Float32Array(s*3),a=new Float32Array(s*3),r=new Float32Array(s),o=new Float32Array(s),u=new Float32Array(s),c=["#ffffff","#fff4c8","#ffe29c","#ffd6b0","#ffecc9","#e4f4ff"];for(let m=0;m<s;m++){const f=-.03+Math.pow(t(),.72)*1.42,v=t()*Math.PI*2,d=75+t()*22;i[m*3]=Math.cos(f)*Math.cos(v)*d,i[m*3+1]=Math.sin(f)*d,i[m*3+2]=Math.cos(f)*Math.sin(v)*d;const g=new P(c[Math.floor(t()*c.length)]);g.multiplyScalar(.45+t()*.7),a[m*3]=g.r,a[m*3+1]=g.g,a[m*3+2]=g.b,r[m]=1+Math.pow(t(),2.1)*4.2,o[m]=t()*20,u[m]=t()>.86?1:0}const h=new N;h.setAttribute("position",new M(i,3)),h.setAttribute("aColor",new M(a,3)),h.setAttribute("aSize",new M(r,1)),h.setAttribute("aPhase",new M(o,1)),h.setAttribute("aKind",new M(u,1));const n=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,uniforms:{uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,1.75)}},vertexShader:`
      attribute vec3 aColor; attribute float aSize; attribute float aPhase; attribute float aKind;
      uniform float uTime, uPixelRatio;
      varying vec3 vColor; varying float vAlpha; varying float vKind;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (0.7 + fract(aPhase) * 1.8) + aPhase * 7.0);
        gl_PointSize = aSize * uPixelRatio * (0.85 + tw * 0.35);
        vColor = aColor; vAlpha = (0.35 + 0.65 * tw); vKind = aKind;
      }
    `,fragmentShader:`
      precision highp float;
      varying vec3 vColor; varying float vAlpha; varying float vKind;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p) * 2.0;
        float dotShape = exp(-r * r * 6.0);
        float crossShape = exp(-abs(p.x) * 46.0 - p.y * p.y * 190.0) + exp(-abs(p.y) * 46.0 - p.x * p.x * 190.0);
        float shape = vKind > 0.5 ? crossShape * 1.5 + dotShape * 0.35 : dotShape;
        float a = clamp(shape, 0.0, 1.0) * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor * (1.0 + dotShape * 0.7), a);
        gl_FragColor.rgb *= 1.22;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),l=new j(h,n);return l.name="stars",l.frustumCulled=!1,l.renderOrder=-900,p.add(l),n.uniforms.uPixelRatio.value=1,{points:l,material:n}}function De(p){const e=new q({uniforms:{uTime:{value:0},uGlow:{value:0},uDeep:{value:new P("#071b18")},uFar:{value:new P("#132825")},uCenter:{value:new P("#0a231b")},uAccent:{value:new P("#8fd8bd")}},vertexShader:`
      varying vec2 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,fragmentShader:`
      precision highp float;
      varying vec2 vWorld;
      uniform float uTime, uGlow;
      uniform vec3 uDeep, uFar, uCenter, uAccent;
      float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y); }
      void main() {
        vec2 p = vWorld;
        // Light pool shaped around the car (its long axis is world X).
        float r = length(p * vec2(0.55, 0.92));
        float pool = exp(-r * r * 0.09);
        float poolWide = exp(-r * r * 0.022);
        vec3 col = uDeep + uCenter * poolWide * 0.75 + uCenter * pool * 0.35;
        col += uAccent * pool * 0.075 * uGlow;
        // A long, diffuse sheen under the car that reads like a wet-ice reflection.
        float refl = exp(-pow(p.x / 2.25, 2.0) - pow(p.y / 0.58, 2.0));
        col += uAccent * refl * 0.06 * uGlow;
        // Sparse sparkle crystals.
        vec2 g = p * 1.85;
        vec2 id = floor(g); vec2 f = fract(g) - 0.5;
        float h = hash21(id);
        float glint = step(0.962, h) * exp(-dot(f, f) * 42.0) * (0.55 + 0.45 * sin(uTime * (1.0 + h * 3.0) + h * 51.0));
        float near = 0.25 + 0.75 * poolWide;
        col += vec3(0.56, 0.72, 0.8) * glint * 0.42 * near * uGlow;
        // Slow frozen-lake ripples around the light pool.
        float wave = pow(0.5 + 0.5 * sin(r * 10.0 - uTime * 0.48), 8.0);
        col += uAccent * wave * 0.012 * poolWide * uGlow;
        // Snow drift grain.
        float grain = noise(p * 2.6 + vec2(uTime * 0.006, 0.0));
        col *= 0.86 + grain * 0.28;
        // Fade the far rim into midnight.
        float far = smoothstep(7.0, 25.0, length(vWorld));
        col = mix(col, uFar, far);
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),t=new xt(new Gt(100,100,1,1),e);return t.rotation.x=-Math.PI/2,t.position.y=0,t.name="frozen-snow-ground",t.frustumCulled=!1,p.add(t),{mesh:t,material:e}}function Ie(p,{reduced:e=!1}={}){const t=K(1225),s=e?420:1250,i=new Float32Array(s*3),a=new Float32Array(s),r=new Float32Array(s),o=new Float32Array(s);for(let n=0;n<s;n++)i[n*3]=(t()-.5)*30,i[n*3+1]=t()*18,i[n*3+2]=(t()-.5)*28,a[n]=.45+t()*1.15,r[n]=t()*Math.PI*2,o[n]=.006+Math.pow(t(),1.8)*.023;const u=new N;u.setAttribute("position",new M(i,3)),u.setAttribute("aSpeed",new M(a,1)),u.setAttribute("aPhase",new M(r,1)),u.setAttribute("aSize",new M(o,1));const c=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:Et,uniforms:{uTime:{value:0},uScale:{value:1e3},uPixelRatio:{value:1},uColor:{value:new P("#dfeaf7")},uOpacity:{value:.72}},vertexShader:`
      attribute float aSpeed, aPhase, aSize;
      uniform float uTime, uScale, uPixelRatio;
      varying float vAlpha;
      void main() {
        float y = mod(position.y - uTime * aSpeed * 0.75, 18.0) - 0.5;
        vec3 p = vec3(
          position.x + sin(uTime * 0.26 * aSpeed + aPhase) * 0.65 + sin(uTime * 0.07 + position.z * 0.2) * 0.55,
          y,
          position.z + cos(uTime * 0.22 * aSpeed + aPhase) * 0.45
        );
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / max(0.8, -mv.z), 0.8, 9.0);
        vAlpha = 0.42 + 0.4 * sin(aPhase * 2.0 + aSpeed * 9.0);
        vAlpha *= smoothstep(0.2, 1.3, y);
      }
    `,fragmentShader:`
      precision highp float;
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.15, r) * vAlpha * uOpacity;
        if (a < 0.008) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),h=new j(u,c);return h.name="snowfall",h.frustumCulled=!1,h.renderOrder=6,p.add(h),{points:h,material:c}}function Be(p,{reduced:e=!1}={}){const t=K(4112),s=e?12:32,i=new Float32Array(s*3),a=new Float32Array(s),r=new Float32Array(s),o=new Float32Array(s);for(let n=0;n<s;n++)i[n*3]=(t()-.5)*11,i[n*3+1]=(t()-.5)*8,i[n*3+2]=-4.5-t()*4.5,a[n]=.35+t()*.8,r[n]=t()*Math.PI*2,o[n]=.012+Math.pow(t(),1.5)*.035;const u=new N;u.setAttribute("position",new M(i,3)),u.setAttribute("aSpeed",new M(a,1)),u.setAttribute("aPhase",new M(r,1)),u.setAttribute("aSize",new M(o,1));const c=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:Et,uniforms:{uTime:{value:0},uScale:{value:1e3},uPixelRatio:{value:1},uColor:{value:new P("#e8f0fb")},uOpacity:{value:.26}},vertexShader:`
      attribute float aSpeed, aPhase, aSize;
      uniform float uTime, uScale, uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + 4.2 - uTime * aSpeed * 0.32, 8.4) - 4.2;
        p.x += sin(uTime * 0.18 + aPhase) * 0.55;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / max(0.7, -mv.z), 2.0, 44.0);
        vAlpha = 0.55 + 0.45 * sin(aPhase + uTime * 0.2);
      }
    `,fragmentShader:`
      precision highp float;
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float r = length(q) * 2.0;
        float disc = smoothstep(1.0, 0.68, r);
        float halo = exp(-r * r * 4.0) * 0.22;
        // Slightly flattened bokeh shape.
        disc *= smoothstep(0.02, 0.12, 0.5 - abs(gl_PointCoord.x - 0.5) * 0.2 - abs(gl_PointCoord.y - 0.5));
        float a = (disc + halo) * uOpacity * vAlpha * (0.55 + 0.25 * r);
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),h=new j(u,c);return h.name="foreground-snow",h.frustumCulled=!1,h.renderOrder=50,p.add(h),{points:h,material:c}}function Le(p,{reduced:e=!1}={}){const t=K(12525),s=e?48:110,i=new Float32Array(s*3),a=new Float32Array(s*3),r=new Float32Array(s),o=new Float32Array(s),u=["#ffe2a6","#ffcf88","#fff0d1","#ffd8b0","#fff3dc","#ffe8b8"];for(let l=0;l<s;l++){const m=t()*Math.PI*2,f=1.4+Math.pow(t(),.7)*5.2;i[l*3]=Math.cos(m)*f,i[l*3+1]=.22+t()*3.2,i[l*3+2]=Math.sin(m)*f*.8-.7;const v=new P(u[Math.floor(t()*u.length)]);v.multiplyScalar(.5+t()*.45),a[l*3]=v.r,a[l*3+1]=v.g,a[l*3+2]=v.b,r[l]=t()*Math.PI*2,o[l]=.015+Math.pow(t(),2.2)*.045}const c=new N;c.setAttribute("position",new M(i,3)),c.setAttribute("aColor",new M(a,3)),c.setAttribute("aPhase",new M(r,1)),c.setAttribute("aSize",new M(o,1));const h=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,uniforms:{uTime:{value:0},uOpacity:{value:0},uScale:{value:1e3},uPixelRatio:{value:1}},vertexShader:`
      attribute vec3 aColor; attribute float aPhase, aSize;
      uniform float uTime, uScale, uPixelRatio;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.55;
        p.y += sin(uTime * 0.36 + aPhase * 1.7) * 0.28 + 0.08 * sin(uTime * 0.11 + aPhase);
        p.z += cos(uTime * 0.24 + aPhase * 1.3) * 0.45;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.8 + fract(aPhase) * 1.3) + aPhase * 5.0), 2.0);
        gl_PointSize = clamp(aSize * uScale / max(1.0, -mv.z), 1.0, 22.0);
        vColor = aColor; vAlpha = tw;
      }
    `,fragmentShader:`
      precision highp float;
      uniform float uOpacity;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0;
        float core = exp(-r * r * 16.0);
        float halo = exp(-r * r * 4.0) * 0.35;
        float a = (core + halo) * vAlpha * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vColor * (1.0 + core * 1.2), a);
        gl_FragColor.rgb *= 1.2;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),n=new j(c,h);return n.name="ambient-motes",n.frustumCulled=!1,n.renderOrder=8,p.add(n),{points:n,material:h}}function Ge(p,{max:e=480}={}){const t=new Float32Array(e*3),s=new Float32Array(e*3),i=new Float32Array(e),a=new Float32Array(e),r=new Float32Array(e),o=new Float32Array(e),u=new N;u.setAttribute("position",new M(t,3).setUsage(U)),u.setAttribute("aColor",new M(s,3).setUsage(U)),u.setAttribute("aSize",new M(i,1).setUsage(U)),u.setAttribute("aLife",new M(a,1).setUsage(U)),u.setAttribute("aSeed",new M(r,1).setUsage(U)),u.setAttribute("aKind",new M(o,1).setUsage(U)),u.setDrawRange(0,0);const c=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,uniforms:{uTime:{value:0},uScale:{value:1e3},uPixelRatio:{value:1}},vertexShader:`
      attribute vec3 aColor; attribute float aSize, aLife, aSeed, aKind;
      uniform float uTime, uScale, uPixelRatio;
      varying vec3 vColor; varying float vAlpha, vKind, vTw;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float fade = pow(max(aLife, 0.0), 0.6);
        float tw = 0.55 + 0.45 * sin(uTime * 15.0 + aSeed * 30.0);
        float grow = 0.45 + 0.55 * aLife;
        gl_PointSize = clamp(aSize * grow * uScale / max(0.8, -mv.z), 0.0, 70.0);
        vColor = aColor; vAlpha = fade; vKind = aKind; vTw = tw;
      }
    `,fragmentShader:`
      precision highp float;
      varying vec3 vColor; varying float vAlpha, vKind, vTw;
      void main() {
        vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 18.0);
        float halo = exp(-r * r * 4.5) * 0.38;
        float a; vec3 c;
        if (vKind < 0.5) { a = (core + halo) * vAlpha; c = vColor * 1.35; }
        else if (vKind < 1.5) {
          float cross = exp(-abs(p.x) * 65.0 - p.y * p.y * 160.0) + exp(-abs(p.y) * 65.0 - p.x * p.x * 160.0);
          a = clamp(cross * 1.25 + core * 0.8 + halo * 0.4, 0.0, 1.0) * vAlpha * (0.65 + 0.35 * vTw); c = vColor * 1.7;
        } else {
          float rays = exp(-abs(p.x) * 35.0 - p.y * p.y * 70.0) + exp(-abs(p.y) * 35.0 - p.x * p.x * 70.0);
          a = clamp(rays * 1.2 + core + halo, 0.0, 1.0) * vAlpha; c = vColor * 1.6;
        }
        if (a < 0.006) discard;
        gl_FragColor = vec4(c, a);
        gl_FragColor.rgb *= 1.32;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),h=new j(u,c);h.name="world-sparks",h.frustumCulled=!1,h.renderOrder=12,p.add(h);const n=[],l=K(9090),m=new Map;return{points:h,material:c,emit({x:f,y:v,z:d,vx:g=0,vy:w=0,vz:y=0,color:b="#ffe0a0",size:C=.06,life:x=1,gravity:T=.4,drag:_=.7,kind:O=0}){n.length>=e&&n.shift();let k=b;b instanceof P||(k=m.get(b),k||(k=new P(b),m.set(b,k))),n.push({x:f,y:v,z:d,vx:g,vy:w,vz:y,r:k.r,g:k.g,b:k.b,size:C,life:x,maxLife:x,gravity:T,drag:_,kind:O,seed:l()})},burst({x:f,y:v,z:d,count:g=14,colors:w=["#ffe0a0","#ffc574"],speed:y=1.4,upBias:b=.8,life:C=.9,size:x=.05,gravity:T=.6,kind:_=1}){for(let O=0;O<g;O++){const k=l()*Math.PI*2,I=(l()-.3)*Math.PI,S=y*(.35+l()*.65);this.emit({x:f,y:v,z:d,vx:Math.cos(k)*Math.cos(I)*S,vy:Math.abs(Math.sin(I))*S+b*(.3+l()*.7),vz:Math.sin(k)*Math.cos(I)*S,color:w[Math.floor(l()*w.length)],size:x*(.6+l()*.8),life:C*(.6+l()*.6),gravity:T,drag:1.3,kind:_})}},update(f,v){c.uniforms.uTime.value=v;let d=0;for(let g=0;g<n.length;g++){const w=n[g];if(w.life-=f,w.life<=0)continue;const y=Math.exp(-w.drag*f);w.vx*=y,w.vz*=y,w.vy=w.vy*y-w.gravity*f,w.x+=w.vx*f,w.y+=w.vy*f,w.z+=w.vz*f,w.y<.01&&(w.y=.01,w.vy=Math.abs(w.vy)*.25),n[d++]=w}n.length=d;for(let g=0;g<d;g++){const w=n[g];t[g*3]=w.x,t[g*3+1]=w.y,t[g*3+2]=w.z,s[g*3]=w.r,s[g*3+1]=w.g,s[g*3+2]=w.b,i[g]=w.size,a[g]=w.life/w.maxLife,r[g]=w.seed,o[g]=w.kind}for(const[g,w]of Object.entries({position:u.attributes.position,aColor:u.attributes.aColor,aSize:u.attributes.aSize,aLife:u.attributes.aLife,aSeed:u.attributes.aSeed,aKind:u.attributes.aKind}))w.needsUpdate=!0;u.setDrawRange(0,d),u.attributes.position.updateRanges?.length&&u.attributes.position.clearUpdateRanges?.()},get count(){return n.length}}}function Ee(p){const e=ze(256),t=new te({map:e,transparent:!0,opacity:.82,depthWrite:!1,color:new P("#000000"),toneMapped:!1,fog:!1}),s=new xt(new Gt(6.15,2.65),t);return s.rotation.x=-Math.PI/2,s.position.set(-.08,.014,0),s.renderOrder=1,s.name="car-contact-shadow",p.add(s),s}const $=Math.PI*2,We=[{x:-2.93,z:-1.11,h:1.45,r:.64,delay:1.18,tone:2},{x:-.74,z:-4.58,h:3.25,r:1.06,delay:.24,tone:1},{x:1.83,z:-6.95,h:3.75,r:1.19,delay:0,tone:0},{x:4.1,z:-7.52,h:2.15,r:.82,delay:.62,tone:2},{x:6.47,z:-6.57,h:2.85,r:.96,delay:.34,tone:0},{x:6.72,z:-4.22,h:3.82,r:1.15,delay:.1,tone:1},{x:5.76,z:-1.66,h:1.9,r:.76,delay:.88,tone:2},{x:3.39,z:.91,h:3.05,r:.96,delay:.5,tone:0},{x:1.25,z:2.6,h:1.2,r:.58,delay:1.32,tone:1}].map(p=>({...p,x:-p.x})),Yt=[{foliage:["#9d702d","#b48535","#c99a44","#dcb05b","#7c5a25","#b09c57","#cfd08a"],fringe:["#fff1cc","#fff9e8","#ffe3ac","#fff7e0"],ribbon:["#fff5dc","#ffe2a6","#fffaf0","#ffd08a","#ffe8bb","#fff0cf"],ornament:["#ff6b5a","#ffd27a","#fff2d8","#ffb067","#ff8d61","#ffe7b2"],dust:["#ffe3a8","#fff4d7","#ffd0a2","#ffcf9c"],star:"#ffeeb8"},{foliage:["#946744","#ae7a4e","#c5905d","#dcab78","#7a5334","#c28d6e","#e2b590"],fringe:["#fff4e4","#ffe6d1","#fffaf3","#ffdcc2"],ribbon:["#fff7e9","#ffe3b7","#ffd2aa","#fffdf3","#ffd4b4","#ffe7c8"],ornament:["#ff6a62","#ffd58c","#fff3dc","#ff9e79","#ffb8a6","#ffbf8f"],dust:["#ffe6b5","#fff4da","#ffd1b0","#ffbcb4"],star:"#ffe9c0"},{foliage:["#7d6a32","#9c8538","#b89e47","#d4b961","#68561f","#8d9151","#b2c287"],fringe:["#fff2cf","#fff9e7","#ffe6ad","#f7f5dc"],ribbon:["#fff5df","#ffe4ac","#fffbf0","#ffda99","#ffebbe","#fff1d6"],ornament:["#ff6c55","#ffd582","#fff2df","#ffb06e","#ff9869","#ffe9b4"],dust:["#ffe4a9","#fff4d8","#ffd3a0","#ffe0bf"],star:"#ffedb7"}],Ue=`
  attribute vec3 aColor;
  attribute float aSize, aPhase, aThreshold, aKind;
  uniform float uTime, uProgress, uScale, uPixelRatio, uDim;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed;
  void main() {
    float t = clamp((uProgress - aThreshold) / 0.2, 0.0, 1.0);
    float grow = 1.0 - pow(1.0 - t, 3.0);
    vec3 p = position;
    p.xz *= mix(0.10, 1.0, grow);
    p.y *= mix(0.28, 1.0, grow);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float rate = aKind > 2.5 ? 1.35 : (aKind > 0.5 ? 2.0 : 0.85);
    float tw = 0.55 + 0.45 * sin(uTime * rate + aPhase);
    float growSize = mix(0.4, 1.0, grow);
    float twSize = aKind > 0.5 ? (0.78 + 0.3 * tw) : 1.0;
    float sz = aSize * growSize * twSize * uScale * uPixelRatio / max(0.9, -mv.z);
    gl_PointSize = t > 0.0001 ? clamp(sz, 0.0, 64.0) : 0.0;
    vColor = aColor; vKind = aKind; vSeed = fract(aPhase);
    vAlpha = t > 0.0001 ? grow * uDim : 0.0;
  }
`,Ye=`
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0 || vAlpha < 0.004) discard;
    float soft = smoothstep(1.0, 0.08, r);
    float core = exp(-r * r * 20.0);
    float halo = exp(-r * r * 4.2) * 0.4;
    vec3 c; float a;
    if (vKind < 0.5) {
      // Soft pine-needle bokeh.
      a = soft * 0.62 * vAlpha;
      c = vColor * (0.68 + 0.46 * core) * (0.82 + 0.3 * vSeed);
    } else if (vKind < 1.5) {
      // Warm bulbs & glass ornaments.
      a = clamp(core * 1.25 + halo * 0.85, 0.0, 1.0) * vAlpha * 0.95;
      c = vColor * (1.25 + 1.55 * core);
    } else if (vKind < 2.5) {
      // Four-point diamond glints.
      float cross = exp(-abs(p.x) * 65.0 - p.y * p.y * 140.0) + exp(-abs(p.y) * 65.0 - p.x * p.x * 140.0);
      a = clamp(cross * 1.35 + core * 0.55 + halo * 0.35, 0.0, 1.0) * vAlpha * 0.9;
      c = vColor * 1.6;
    } else {
      // Spiral garland: tight luminous ribbon dust.
      a = clamp(core * 1.15 + halo * 0.42, 0.0, 1.0) * vAlpha;
      c = vColor * (1.2 + 0.95 * core);
    }
    if (a < 0.006) discard;
    gl_FragColor = vec4(c, a);
    gl_FragColor.rgb *= 1.34;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;class Ke{constructor(e,{reduced:t=!1}={}){this.scene=e,this.reduced=t,this.group=new lt,this.group.name="christmas-forest",e.add(this.group),this.trees=[],this.materials=[],this.onTreeLit=null,this.rng=K(20251225),this.starTexture=Ce(256),this.glowTexture=_t(128),this.totalPoints=0,this._build(),this.reset()}_build(){const e=this.rng,t=this.reduced?.5:1;We.forEach((s,i)=>{const a=Yt[s.tone%Yt.length],r=a.foliage.map(R=>new P(R)),o=a.fringe.map(R=>new P(R)),u=a.ribbon.map(R=>new P(R)),c=a.ornament.map(R=>new P(R)),h=a.dust.map(R=>new P(R)),n=s.h,l=s.r,m=i*1.73,f={...s,h:n,r:l,index:i,group:null,points:null,material:null,star:null,starHalo:null,ground:null,prevRaw:0,lit:!1,starPhase:e()*$},v=new lt;v.position.set(s.x,0,s.z),v.name=`particle-tree-${i}`,this.group.add(v),f.group=v;const d=[],g=[],w=[],y=[],b=[],C=[],x=(R,B,E,L,J,et,st=1)=>{d.push(R,B,E),g.push(L.r*st,L.g*st,L.b*st),w.push(J),y.push(e()*$),C.push(et),b.push(z(B/n*.8,.02,.8))},T=z(Math.round(5.5+n*.7+i%3*.35),6,10),_=(R,B)=>{const E=Math.pow(Math.max(0,1-R),.9),L=R*T,et=.8+.2*(1-(L-Math.floor(L))),st=1+.045*Math.sin(B*5+R*20+m)+.025*Math.sin(B*3-R*11+m*.6);return l*E*et*st},O=Math.max(.14,Math.pow(n/3.2,1.45)*Math.sqrt(l/1.1)),k=R=>Math.max(1,Math.round(R*O*t)),I=R=>R[Math.floor(e()*R.length)],S=k(1750);for(let R=0;R<S;R+=1){const B=.035+Math.pow(e(),.78)*.9,E=e()*$,L=_(B,E)*(.16+.84*Math.sqrt(e()));x(Math.cos(E)*L,.02+B*n*.95+(e()-.5)*n*.012,Math.sin(E)*L,I(r),.017+e()*.021,0,.55+e()*.6)}const A=k(85);for(let R=0;R<A;R+=1){const B=.86+Math.pow(e(),.72)*.13,E=e()*$,L=_(B,E)*(.28+.72*Math.sqrt(e()));x(Math.cos(E)*L,.02+B*n*.95,Math.sin(E)*L,I(e()<.45?o:r),.014+e()*.022,e()<.12?2:0,.72+e()*.35)}const F=k(1420);for(let R=0;R<F;R+=1){const B=Math.floor(e()*T),E=Math.pow(e(),1.9)*.27,L=z((B+E)/T,.02,.93),J=e()*$,et=_(L,J)*(.945+e()*.085),st=e()<.13;x(Math.cos(J)*et,.02+L*n*.95+(e()-.5)*n*.014,Math.sin(J)*et,I(st?u:o),st?.034+e()*.03:.015+e()*.025,st?2:0,.82+e()*.42)}const D=Math.max(8,Math.round(k(1950)/4));for(let R=0;R<4;R+=1)for(let B=0;B<D;B+=1){const L=.07+z((B+e())/D,0,1)*.86,J=R*$/4+L*$*1.16+i*.57+.05*Math.sin(L*22+m)+(e()-.5)*.045,et=_(L,J)*(1.018+(e()-.5)*.05);x(Math.cos(J)*et,.02+L*n*.95+(e()-.5)*n*.017,Math.sin(J)*et,I(u),.017+e()*.031,3,.86+e()*.34)}const W=k(88)+Math.round(12*t);for(let R=0;R<W;R+=1){const B=.07+Math.pow(e(),.82)*.79,E=e()*$,L=_(B,E)*(.83+e()*.14);x(Math.cos(E)*L,.02+B*n*.95,Math.sin(E)*L,I(c),.033+e()*.042,1,.72+e()*.3)}const G=k(290);for(let R=0;R<G;R+=1){const B=.045+Math.pow(e(),.9)*.86,E=e()*$,L=_(B,E)*(.88+e()*.16);x(Math.cos(E)*L,.02+B*n*.95,Math.sin(E)*L,I(e()<.35?o:u),.03+e()*.052,2,.8+e()*.35)}const V=k(210);for(let R=0;R<V;R+=1){const B=e()*$,E=e()*.075,L=_(E,B)*(.82+e()*.48);x(Math.cos(B)*L,.012+e()*.08,Math.sin(B)*L,I(o),.013+e()*.024,e()<.1?2:0,.7+e()*.4)}const Q=k(125);for(let R=0;R<Q;R+=1){const B=e()*$,E=l*(.95+e()*1.35);x(Math.cos(B)*E,.16+e()*(n*1.04),Math.sin(B)*E,I(h),.024+e()*.04,e()<.2?2:0,.62+e()*.35)}const Z=new N;Z.setAttribute("position",new dt(d,3)),Z.setAttribute("aColor",new dt(g,3)),Z.setAttribute("aSize",new dt(w,1)),Z.setAttribute("aPhase",new dt(y,1)),Z.setAttribute("aThreshold",new dt(b,1)),Z.setAttribute("aKind",new dt(C,1));const zt=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,vertexShader:Ue,fragmentShader:Ye,uniforms:{uTime:{value:0},uProgress:{value:0},uScale:{value:1e3},uPixelRatio:{value:1},uDim:{value:1}}}),wt=new j(Z,zt);wt.frustumCulled=!1,wt.renderOrder=5,wt.name=`particle-tree-canopy-${i}`,v.add(wt),f.points=wt,f.material=zt,this.materials.push(zt),this.totalPoints+=d.length/3;const re=new at({map:this.starTexture,transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,color:new P(a.star),opacity:0}),ct=new rt(re),At=.24+l*.17;ct.scale.setScalar(At),ct.position.set(0,n*.985+.1,0),ct.renderOrder=10,ct.userData.baseScale=At,v.add(ct),f.star=ct;const oe=new at({map:this.glowTexture,transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,color:new P(a.star),opacity:0}),yt=new rt(oe);yt.position.copy(ct.position),yt.scale.setScalar(At*3),yt.renderOrder=9,v.add(yt),f.starHalo=yt,f.starHaloBase=At*3;const ne=new te({map:this.glowTexture,transparent:!0,depthWrite:!1,blending:H,color:new P("#ffbe6f"),opacity:0,fog:!1,toneMapped:!0}),ft=new xt(new Gt(1,1),ne);ft.rotation.x=-Math.PI/2,ft.scale.set(l*4.8,l*4.8,1),ft.position.y=.022,ft.renderOrder=2,v.add(ft),f.ground=ft,this.trees.push(f)})}reset(){for(const e of this.trees)e.prevRaw=0,e.lit=!1,e.material.uniforms.uProgress.value=0,e.material.uniforms.uTime.value=0,e.star.material.opacity=0,e.star.scale.setScalar(e.star.userData.baseScale),e.starHalo.material.opacity=0,e.starHalo.scale.setScalar(e.starHaloBase),e.ground.material.opacity=0,e.group.rotation.y=0}update(e,t,s,i=1){for(const a of this.trees){a.material.uniforms.uTime.value=e;const r=z((e-t-a.delay*i)/Math.max(s,.001),0,1),o=_e(r);a.material.uniforms.uProgress.value=o,a.group.rotation.y=Math.sin(e*.21+a.starPhase)*.022+e*.017*(a.index%2?1:-1);const u=.82+.18*Math.sin(e*2+a.starPhase);a.star.material.opacity=nt(.7,1,r)*u*.95;const c=a.star.userData.baseScale*(.82+.18*o+.03*Math.sin(e*2.7+a.starPhase));a.star.scale.setScalar(c),a.starHalo.material.opacity=nt(.66,1,r)*(.2+.08*u),a.starHalo.scale.setScalar(a.starHaloBase*(.84+.16*o)),a.ground.material.opacity=.14*o,!a.lit&&r>=.86&&(a.lit=!0,this.onTreeLit?.(a)),a.prevRaw=r}}setTime(e){for(const t of this.materials)t.uniforms.uTime.value=e}setScale(e,t=1){for(const s of this.materials)s.uniforms.uScale.value=e,s.uniforms.uPixelRatio.value=t}setDim(e){for(const t of this.materials)t.uniforms.uDim.value=e}isFullyGrown(e,t,s,i=1){const a=this.trees.reduce((r,o)=>Math.max(r,o.delay),0);return e>=t+a*i+s}}const ht=.638,ut=72,He=[[0,0],[.36,0],[.45,0],[.5,.0036],[.541,.0064],[.575,.0128],[.614,.0255],[.657,.051],[.679,.0765],[.692,.102],[.702,.128],[.705,.14],[.708,.153],[.714,.179],[.716,.204],[.718,.23],[.719,.255],[.72,.281],[.72,ht],[.565,ht],[.565,.256],[.561,.23],[.555,.204],[.544,.179],[.518,.153],[.484,.14],[.45,.132],[.155,.132],[.155,ht],[0,ht]];function ee(p,e,t,s,i,a=5){const r=Math.min(i,t/2,s/2),o=[[p+t-r,e+r,-Math.PI/2,0],[p+t-r,e+s-r,0,Math.PI/2],[p+r,e+s-r,Math.PI/2,Math.PI],[p+r,e+r,Math.PI,Math.PI*1.5]],u=[];for(const[c,h,n,l]of o)for(let m=0;m<=a;m++){const f=n+(l-n)*m/a;u.push([c+Math.cos(f)*r,h+Math.sin(f)*r])}return u}const Xe=ee(.279,.246,.162,ht-.246,.014),qe=ee(.845,0,.155,ht,.014),Ne=[He,Xe,qe];function Ve(p,e){for(const t of Ne){let s=!1;for(let i=0,a=t.length-1;i<t.length;a=i++){const r=t[i][0],o=t[i][1],u=t[a][0],c=t[a][1];o>e!=c>e&&p<(u-r)*(e-o)/(c-o)+r&&(s=!s)}if(s)return!0}return!1}function je(p,e){return{x:p-.5,y:ht/2-e}}function se({reduced:p=!1}={}){const e=Math.ceil(ut*ht),t=[],s=[],i=(h,n)=>h>=0&&n>=0&&h<ut&&n<e&&Ve((h+.5)/ut,(n+.5)/ut);for(let h=0;h<e;h++)for(let n=0;n<ut;n++){if(!i(n,h))continue;let l=!1;for(let m=-1;m<=1&&!l;m++)for(let f=-1;f<=1;f++)if((f||m)&&!i(n+f,h+m)){l=!0;break}l?t.push([n,h]):s.push([n,h])}const a=K(19785),r=()=>(a()-.5)*.64,o=(h,n)=>je((h+.5+r())/ut,(n+.5+r())/ut),u=t.filter(([h,n])=>!p||(h+n&1)===0).map(([h,n])=>o(h,n));for(let h=s.length-1;h>0;h--){const n=Math.floor(a()*(h+1));[s[h],s[n]]=[s[n],s[h]]}const c=s.slice(0,p?36:120).map(([h,n])=>o(h,n));return{edge:u,fill:c}}const Qe=se({reduced:!1}),$e=se({reduced:!0}),Kt=Object.freeze({full:Qe,reduced:$e}),tt=10,Ft=[["#ffd37a","#ff5d67","#fff3d8","#ffb24e"],["#9af0ba","#ffda85","#fff5de","#5bdd9a"],["#c3b4ff","#ffe2aa","#fff4e8","#8ad9ff"],["#ff9fba","#ffe1a5","#fff1e9","#d8b7ff"],["#d5e8ff","#fff4de","#ffd38a","#afc8ff"],["#ff5663","#ffd782","#fff3dc","#ff8d88"]],bt=["peony","willow","ring","star","ringPeony","mi","willow"],Ze=["#ff6618","#ffb24e","#fff5df","#ffd18a"],Ht=.285,Xt=.56,Wt=.78,Je=.27,Pt=2.7,It=(1-Wt)*Pt/(1-Math.exp(-Pt*Je)),ts=Wt+It/Pt,es=`
  attribute vec3 aColor;
  attribute float aSize, aLife, aSeed, aKind;
  uniform float uTime, uScale;
  varying vec3 vColor; varying float vAlpha, vKind, vTw;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float grow = 0.42 + 0.58 * aLife;
    float tw = 0.58 + 0.42 * sin(uTime * (9.0 + fract(aSeed) * 11.0) + aSeed * 37.0);
    float twSize = aKind > 0.5 ? (0.74 + 0.34 * tw) : 1.0;
    gl_PointSize = clamp(aSize * grow * twSize * uScale / max(0.9, -mv.z), 0.0, 96.0);
    vColor = aColor; vAlpha = pow(max(aLife, 0.0), 0.62); vKind = aKind; vTw = tw;
  }
`,ss=`
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vKind, vTw;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float core = exp(-r * r * 21.0);
    float halo = exp(-r * r * 4.1) * 0.43;
    vec3 c; float a;
    if (vKind < 0.5) {
      a = (core + halo * 0.85) * vAlpha;
      c = vColor * 1.35;
    } else if (vKind < 1.5) {
      // four-point diamond spark with a hot core
      float cross = exp(-abs(p.x) * 72.0 - p.y * p.y * 185.0) + exp(-abs(p.y) * 72.0 - p.x * p.x * 185.0);
      a = clamp(cross * 1.25 + core * 0.8 + halo * 0.38, 0.0, 1.0) * vAlpha * (0.66 + 0.34 * vTw);
      c = vColor * 1.65;
    } else {
      // large bloom flash / ember
      float rays = exp(-abs(p.x) * 22.0 - p.y * p.y * 48.0) + exp(-abs(p.y) * 22.0 - p.x * p.x * 48.0);
      a = clamp(rays * 0.72 + core * 1.15 + halo * 0.75, 0.0, 1.0) * vAlpha;
      c = vColor * 1.6;
    }
    if (a < 0.006) discard;
    gl_FragColor = vec4(c, a);
    gl_FragColor.rgb *= 1.32;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function qt(){return new q({transparent:!0,depthWrite:!1,depthTest:!1,fog:!1,blending:H,uniforms:{uTime:{value:0},uScale:{value:1e3}},vertexShader:es,fragmentShader:ss})}class is{constructor(e,t){this.max=e,this.material=t,this.count=0,this.FIELDS=16,this.data=new Float64Array(e*this.FIELDS),this.pos=new Float32Array(e*3),this.col=new Float32Array(e*3),this.size=new Float32Array(e),this.life=new Float32Array(e),this.seed=new Float32Array(e),this.kind=new Float32Array(e),this.geo=new N,this.geo.setAttribute("position",new M(this.pos,3).setUsage(U)),this.geo.setAttribute("aColor",new M(this.col,3).setUsage(U)),this.geo.setAttribute("aSize",new M(this.size,1).setUsage(U)),this.geo.setAttribute("aLife",new M(this.life,1).setUsage(U)),this.geo.setAttribute("aSeed",new M(this.seed,1).setUsage(U)),this.geo.setAttribute("aKind",new M(this.kind,1).setUsage(U)),this.geo.setDrawRange(0,0),this.points=new j(this.geo,t),this.points.frustumCulled=!1,this.points.renderOrder=30,this.rng=K(987654)}spark(e,t,s,i,a,r,o,u,c,h,n,l,m,f){if(this.count>=this.max)return;const d=this.count++*this.FIELDS,g=this.data;g[d]=e,g[d+1]=t,g[d+2]=s,g[d+3]=i,g[d+4]=a,g[d+5]=r,g[d+6]=o,g[d+7]=u,g[d+8]=c,g[d+9]=h,g[d+10]=n,g[d+11]=n,g[d+12]=l,g[d+13]=m,g[d+14]=f,g[d+15]=this.rng()}update(e,t){const s=this.data,i=this.FIELDS;let a=0;for(let r=0;r<this.count;r++){const o=r*i;let u=s[o+10]-e;if(u<=0)continue;const c=Math.exp(-s[o+13]*e);let h=s[o+3]*c,n=s[o+4]*c-s[o+12]*e,l=s[o+5]*c;const m=s[o]+h*e,f=s[o+1]+n*e,v=s[o+2]+l*e;if(s[o]=m,s[o+1]=f,s[o+2]=v,s[o+3]=h,s[o+4]=n,s[o+5]=l,s[o+10]=u,a!==r){const d=a*i;for(let g=0;g<i;g++)s[d+g]=s[o+g]}a++}this.count=a;for(let r=0;r<a;r++){const o=r*i;this.pos[r*3]=s[o],this.pos[r*3+1]=s[o+1],this.pos[r*3+2]=s[o+2],this.col[r*3]=s[o+6],this.col[r*3+1]=s[o+7],this.col[r*3+2]=s[o+8],this.size[r]=s[o+9],this.life[r]=s[o+10]/s[o+11],this.seed[r]=s[o+15],this.kind[r]=s[o+14]}for(const r of[this.geo.attributes.position,this.geo.attributes.aColor,this.geo.attributes.aSize,this.geo.attributes.aLife,this.geo.attributes.aSeed,this.geo.attributes.aKind])r.needsUpdate=!0;this.geo.setDrawRange(0,a),this.material.uniforms.uTime.value=t}}class as{constructor({camera:e,reducedMotion:t=!1,onBurst:s=null,onWhoosh:i=null}={}){this.camera=e,this.reduced=t,this.onBurst=s,this.onWhoosh=i,this.group=new lt,this.group.name="fireworks-camera-rig",e.add(this.group),this.rng=K(12250725),this.colorCache=new Map,this.material=qt(),this.pool=new is(t?1800:3600,this.material),this.group.add(this.pool.points),this.rockets=[],this.stats={launched:0,bursts:0,sparks:0,userLaunches:0,lastUserPattern:null},this.maxRockets=5,this.time=0,this.rocketMax=8,this.rPos=new Float32Array(this.rocketMax*3),this.rCol=new Float32Array(this.rocketMax*3),this.rSize=new Float32Array(this.rocketMax),this.rLife=new Float32Array(this.rocketMax),this.rSeed=new Float32Array(this.rocketMax),this.rKind=new Float32Array(this.rocketMax),this.rocketGeo=new N,this.rocketGeo.setAttribute("position",new M(this.rPos,3).setUsage(U)),this.rocketGeo.setAttribute("aColor",new M(this.rCol,3).setUsage(U)),this.rocketGeo.setAttribute("aSize",new M(this.rSize,1).setUsage(U)),this.rocketGeo.setAttribute("aLife",new M(this.rLife,1).setUsage(U)),this.rocketGeo.setAttribute("aSeed",new M(this.rSeed,1).setUsage(U)),this.rocketGeo.setAttribute("aKind",new M(this.rKind,1).setUsage(U)),this.rocketGeo.setDrawRange(0,0),this.rocketMat=qt(),this.rocketPoints=new j(this.rocketGeo,this.rocketMat),this.rocketPoints.frustumCulled=!1,this.rocketPoints.renderOrder=31,this.group.add(this.rocketPoints),this.shadeTexture=Fe(256),this.halos=Array.from({length:5},()=>{const a=new at({map:this.shadeTexture,color:new P("#000000"),transparent:!0,opacity:0,depthTest:!1,depthWrite:!1,blending:Et,fog:!1}),r=new rt(a);return r.position.z=-tt-.12,r.visible=!1,r.renderOrder=28,this.group.add(r),{sprite:r,active:!1,life:0,maxLife:1.25,baseScale:3}})}_burstHalo(e,t,s=null){const i=this.halos.find(a=>!a.active)||this.halos[0];i.active=!0,i.life=0,i.maxLife=1.25,i.baseScale=s??2.65*t,i.sprite.position.set(e.tx,e.ty,-tt-.12),i.sprite.scale.setScalar(i.baseScale*.6),i.sprite.visible=!0,i.sprite.material.opacity=0}rgb(e){let t=this.colorCache.get(e);if(!t){const s=new P(e);t=[s.r,s.g,s.b],this.colorCache.set(e,t)}return t}metrics(){const e=2*Math.tan(mt.degToRad(this.camera.fov/2))*tt;return{h:e,w:e*this.camera.aspect}}setScale(e){this.material.uniforms.uScale.value=e,this.rocketMat.uniforms.uScale.value=e}launchAtNdcX(e,{auto:t=!1,targetNdcY:s=null,paletteIndex:i=null,pattern:a=null}={}){if(this.rockets.length>=this.maxRockets)return!1;const r=this.rng,{h:o,w:u}=this.metrics(),c=this.camera.aspect<.75,h=z(e,-.96,.96)*u*.5,n=c?.6:.9;let l=z(e+(r()-.5)*.11,-n,n)*u*.5;Math.abs(e)>n&&(l=Math.sign(e)*u*.5*n);const m=s??(c?-.08+r()*.3:.34+r()*.27),f=z(m,-.35,.55)*o*.5,v=Number.isInteger(i)?z(i,0,Ft.length-1):Math.floor(r()*Ft.length);let d=Ft[v],g=a||bt[Math.floor(r()*bt.length)];bt.includes(g)||(g=bt[Math.floor(r()*bt.length)]),this.reduced&&g!=="mi"&&(g="peony");const w=g==="mi";w&&(d=Ze);const y=d.map(x=>{const T=this.rgb(x);return[T[0],T[1],T[2]]});let b=0;if(w){b=Math.min(o*Ht,u*Xt);const x=Math.max(.12,.96-b/u*ts);l=z(l/(u*.5),-x,x)*u*.5}const C={x0:h,y0:-o*.58,tx:l,ty:f,t:0,dur:.86+r()*.38,ndcX:z(e,-1,1),auto:t,pattern:g,palette:d,paletteBright:y,scale:(.68+r()*.17)*(g==="willow"?1.08:1)*(c?.84:1),trailAcc:0,seed:r(),wobble:(r()-.5)*.14,skyTilt:(r()-.5)*.9,miWidth:b};return this.rockets.push(C),this.stats.launched+=1,t||(this.stats.userLaunches+=1,this.stats.lastUserPattern=g),this.onWhoosh?.({pan:C.ndcX,auto:t}),!0}_spawnBurst(e){const t=this.rng,s=e.paletteBright;e.palette;const{h:i}=this.metrics(),a=i/4.8*e.scale,r=this.reduced;if(e.pattern==="mi"){this._spawnMi(e),this._burstHalo(e,e.scale,e.miWidth*1.35),this.stats.bursts+=1,this.onBurst?.({pan:e.ndcX,scale:e.scale,pattern:e.pattern});return}const o=(l,m,f,v,d,g,w,y=.52,b=1.95,C=1)=>{const x=t(),T=d==="white"?2:d==="mix"?x<.6?0:x<.82?1:3:d,_=s[T%s.length],O=g*(.72+t()*.56)*(.9+a*.1)*1.48;this.pool.spark(e.tx+(t()-.5)*.035,e.ty+(t()-.5)*.035,-tt+(t()-.5)*.22,l*v*a,m*v*a,f*v*a,_[0],_[1],_[2],O,w*(.76+t()*.5),y,b,C)},u=(l=.42)=>t()<l?1:0;if(e.pattern==="peony"||e.pattern==="ringPeony"){const l=r?70:185;for(let f=0;f<l;f++){const v=t()*2-1,d=t()*Math.PI*2,g=Math.sqrt(Math.max(0,1-v*v));o(g*Math.cos(d),v,g*Math.sin(d),1.55+t()*.75,"mix",.045+t()*.034,1.1+t()*.65,.56,1.95,u())}const m=r?26:60;for(let f=0;f<m;f++){const v=t()*2-1,d=t()*Math.PI*2,g=Math.sqrt(Math.max(0,1-v*v));o(g*Math.cos(d),v,g*Math.sin(d),.78+t()*.45,"white",.034+t()*.03,.95+t()*.5,.45,2.15,1)}}if(e.pattern==="willow"){const l=r?82:210;for(let f=0;f<l;f++){const v=t()*2-1,d=t()*Math.PI*2,g=Math.sqrt(Math.max(0,1-v*v)),w=v*.55+.4;o(g*Math.cos(d),w,g*Math.sin(d),1.2+t()*.85,t()<.5?0:1,.044+t()*.028,1.65+t()*.85,.75,1.38,t()<.35?1:0)}const m=r?20:48;for(let f=0;f<m;f++){const v=t()*6.283,d=(t()-.3)*1.6;o(Math.cos(v)*Math.cos(d),Math.sin(d),Math.sin(v)*Math.cos(d),.6+t()*.5,"white",.032+t()*.03,1.2+t()*.6,.55,1.8,1)}}if(e.pattern==="ring"||e.pattern==="ringPeony"){const l=r?70:150;t()*6.283;const m=(t()-.5)*1.15,f=t()*6.283;for(let v=0;v<l;v++){const d=v/l*Math.PI*2+t()*.04,g=Math.cos(d),w=Math.sin(d)*Math.cos(m)+Math.sin(d)*.06,y=Math.sin(d)*Math.sin(m),b=g*Math.cos(f)-w*Math.sin(f),C=g*Math.sin(f)+w*Math.cos(f);o(b,C,y,1.95+t()*.35,v%2===0?0:1,.048+t()*.028,1.2+t()*.55,.42,1.82,1),!r&&v%5===0&&o(b,C,y,1.1+t()*.4,"white",.03,1.5,.32,1.65,1)}if(e.pattern==="ring"&&!r)for(let v=0;v<34;v++){const d=t()*2-1,g=t()*6.283,w=Math.sqrt(Math.max(0,1-d*d));o(w*Math.cos(g),d,w*Math.sin(g),.55+t()*.35,"mix",.032+t()*.02,.85+t()*.35,.38,2.1,0)}}if((e.pattern==="star"||e.pattern==="ringPeony")&&e.pattern==="star"){const l=r?78:240,m=t()*6.283;for(let f=0;f<l;f++){const v=f/l*Math.PI*2,d=.38+.62*Math.pow(Math.abs(Math.cos(2.5*v)),1.7),g=Math.cos(v+m)*d,w=Math.sin(v+m)*d;o(g,w,(t()-.5)*.1,2.15+t()*.28,f%7===0?3:f%2===0?0:2,.045+t()*.03,1.25+t()*.5,.36,1.9,1)}for(let f=0;f<(r?16:42);f++){const v=t()*6.283,d=Math.sqrt(t())*.55;o(Math.cos(v)*d,Math.sin(v)*d,(t()-.5)*.35,.55+t()*.4,t()<.5?0:1,.026+t()*.02,.9+t()*.4,.45,2,0)}}const c=r?24:76;for(let l=0;l<c;l++){const m=t()*2-1,f=t()*6.283,v=Math.sqrt(Math.max(0,1-m*m)),d=.75+t()*.9;o(v*Math.cos(f),m,v*Math.sin(f),d,t()<.35?2:"mix",.026+t()*.026,1.65+t()*.8,.28,1.55,t()<.7?1:0)}const h=this.rgb("#fff8e8");this.pool.spark(e.tx,e.ty,-tt,0,0,0,h[0],h[1],h[2],.85*a,.26,0,3,2);const n=r?10:26;for(let l=0;l<n;l++){const m=t()*6.283,f=(.12+t()*.4)*a;o(Math.cos(m),-t()*.45,Math.sin(m),f,t()<.4?0:3,.036+t()*.02,1.2+t()*.7,.42,1.6,1)}this._burstHalo(e,e.scale),this.stats.bursts+=1,this.onBurst?.({pan:e.ndcX,scale:e.scale,pattern:e.pattern})}_spawnMi(e){const t=this.rng,s=e.paletteBright,i=this.reduced,{h:a,w:r}=this.metrics(),o=Math.min(a*Ht,r*Xt),u=i?Kt.reduced:Kt.full,c=this.rgb("#fff8e8"),h=(l,m)=>{const f=l.x*o,v=l.y*o,d=t();let g,w,y,b,C,x=Wt;m==="edge"?(g=d<.82?2:d<.92?1:3,w=.035+t()*.016,y=1.55+t()*.5,b=.22+t()*.06,C=t()<.35?1:0):m==="fill"&&(g=d<.58?2:d<.82?1:0,w=.027+t()*.014,y=1.4+t()*.5,b=.24+t()*.06,C=t()<.1?1:0);const T=s[g];this.pool.spark(e.tx+f*x+(t()-.5)*.016,e.ty+v*x+(t()-.5)*.016,-tt+(t()-.5)*.18,f*It,v*It,(t()-.5)*.18,T[0],T[1],T[2],w*1.48,y,b,Pt,C)};for(const l of u.edge)h(l,"edge");for(const l of u.fill)h(l,"fill");const n=i?14:28;for(let l=0;l<n;l++){const m=t()*Math.PI*2,f=o*(.55+t()*.35),v=Math.cos(m),d=Math.sin(m),g=s[t()<.45?0:t()<.75?1:2],w=(.018+t()*.018)*1.48;this.pool.spark(e.tx+v*f*.7,e.ty+d*f*.7,-tt+(t()-.5)*.35,v*f*1.15,d*f*1.15-.08,(t()-.5)*.3,g[0],g[1],g[2],w,1.15+t()*.7,.22,1.85,t()<.45?1:0)}this.pool.spark(e.tx,e.ty,-tt,0,0,0,c[0],c[1],c[2],.64,.26,0,3,2)}update(e,t){this.time=t;const{h:s}=this.metrics();let i=0;for(let r=0;r<this.rockets.length;r++){const o=this.rockets[r];o.t+=e;const u=z(o.t/o.dur,0,1),c=1-Math.pow(1-u,2.2),h=o.x0+(o.tx-o.x0)*c+Math.sin(u*Math.PI)*o.wobble*.18,n=o.y0+(o.ty-o.y0)*c;for(o.x=h,o.y=n,o.trailAcc+=e;o.trailAcc>.02;){o.trailAcc-=.02;const l=o.paletteBright[Math.floor(this.rng()*2)],m=this.rng();this.pool.spark(h+(m-.5)*.04,n+(this.rng()-.5)*.04,-tt+(this.rng()-.5)*.05,(this.rng()-.5)*.22,-(.2+this.rng()*.55)*(s/4.8),(this.rng()-.5)*.08,l[0],l[1],l[2],.022+this.rng()*.026,.3+this.rng()*.35,.06,1.7,this.rng()<.4?1:0)}if(u>=1){this._spawnBurst(o);continue}this.rockets[i++]=o}this.rockets.length=i;let a=0;for(const r of this.rockets){const o=r.paletteBright[0];this.rPos[a*3]=r.x,this.rPos[a*3+1]=r.y,this.rPos[a*3+2]=-tt,this.rCol[a*3]=Math.min(1.4,o[0]*1.25+.2),this.rCol[a*3+1]=Math.min(1.4,o[1]*1.25+.2),this.rCol[a*3+2]=Math.min(1.4,o[2]*1.25+.2),this.rSize[a]=.19,this.rLife[a]=1,this.rSeed[a]=r.seed,this.rKind[a]=2,a++}for(const r of[this.rocketGeo.attributes.position,this.rocketGeo.attributes.aColor,this.rocketGeo.attributes.aSize,this.rocketGeo.attributes.aLife,this.rocketGeo.attributes.aSeed,this.rocketGeo.attributes.aKind])r.needsUpdate=!0;this.rocketGeo.setDrawRange(0,a),this.rocketMat.uniforms.uTime.value=t;for(const r of this.halos){if(!r.active)continue;r.life+=e;const o=z(r.life/r.maxLife,0,1);if(o>=1){r.active=!1,r.sprite.visible=!1,r.sprite.material.opacity=0;continue}r.sprite.scale.setScalar(r.baseScale*(.62+.62*(1-Math.pow(1-o,2)))),r.sprite.material.opacity=Math.max(0,Math.sin(Math.PI*Math.min(1,o*1.25)))*.56*Math.pow(1-o,.32)}this.pool.update(e,t),this.stats.sparks=this.pool.count}get activeRockets(){return this.rockets.length}get sparkCount(){return this.pool.count}}const X=Math.PI*2,Nt=5.4,rs=1.8,Vt=["#a36a21","#c58a30","#dba33e","#edbd61","#825a20","#b98646","#c7b261"].map(p=>new P(p)),Tt=["#ffe4a1","#fff4d4","#ffda84","#ffedc0"].map(p=>new P(p)),kt=["#fff0b9","#ffdc90","#fff7dc","#ffc966","#ffe7ab","#ffeec4"].map(p=>new P(p)),os=["#ff7361","#ffc65e","#fff0c8","#ff9d5a","#ff8d61","#ffdd94"].map(p=>new P(p)),jt=["#ffe0a0","#ffedc6","#ffc68a","#ffd491"].map(p=>new P(p)),ns=new P("#ffe6a0"),Ot=["#fff1d0","#ffe2a8","#fffaf0","#ffd6a6","#ffdb92"].map(p=>new P(p)),Ct=["#fff6dd","#ffe6ad","#ffd688","#fffdf6","#ffd2b0","#ffe9b3"].map(p=>new P(p)),ie=`
  attribute vec3 aColor;
  attribute float aSize, aPhase, aKind;
  uniform float uTime, uScale, uPixelRatio, uOpacity, uSizeMul, uSway;
  uniform vec3 uPulseOrigin;
  uniform float uPulseAge, uPulseStrength;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed, vPulse;
  void main() {
    vec3 p = position;
    if (uSway > 0.00001) {
      p.x += sin(uTime * 0.9 + p.y * 1.6 + p.z * 0.3) * uSway;
      p.z += cos(uTime * 0.8 + p.y * 1.3 + p.x * 0.3) * uSway;
      p.y += sin(uTime * 1.15 + p.x * 1.7) * uSway * 0.35;
    }
    // V9 click pulse: a warm 3D wave travels out from where the tower was
    // tapped while the whole particle cloud gives a small elastic bounce.
    float clickWave = 0.0;
    if (uPulseStrength > 0.0001) {
      vec3 pd = p - uPulseOrigin;
      float pdLen = max(length(pd), 0.0001);
      float band = exp(-pow((pdLen - uPulseAge * 3.3) * 2.0, 2.0));
      float wave = band * exp(-uPulseAge * 1.35) * uPulseStrength;
      p += pd / pdLen * wave * 0.16;
      float jump = exp(-uPulseAge * 2.2) * sin(uPulseAge * 17.0) * uPulseStrength;
      p.y += jump * 0.085;
      p.xz *= 1.0 - jump * 0.045;
      clickWave = wave * 1.35 + max(jump, 0.0) * 0.45;
      vPulse = clickWave;
    } else {
      vPulse = 0.0;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float rate = aKind > 2.5 ? 1.35 : (aKind > 0.5 ? 2.0 : 0.85);
    float tw = 0.55 + 0.45 * sin(uTime * rate + aPhase);
    float twSize = aKind > 0.5 ? (0.78 + 0.3 * tw) : 1.0;
    float sz = aSize * twSize * uSizeMul * uScale * uPixelRatio / max(0.9, -mv.z);
    gl_PointSize = clamp(sz, 0.0, 64.0);
    vColor = aColor; vKind = aKind; vSeed = fract(aPhase);
    vAlpha = (0.68 + 0.32 * tw) * uOpacity;
  }
`,ae=`
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed, vPulse;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0 || vAlpha < 0.004) discard;
    float soft = smoothstep(1.0, 0.08, r);
    float core = exp(-r * r * 20.0);
    float halo = exp(-r * r * 4.2) * 0.4;
    vec3 c; float a;
    if (vKind < 0.5) {
      a = soft * 0.62 * vAlpha;
      c = vColor * (0.68 + 0.46 * core) * (0.82 + 0.3 * vSeed);
    } else if (vKind < 1.5) {
      a = clamp(core * 1.25 + halo * 0.85, 0.0, 1.0) * vAlpha * 0.95;
      c = vColor * (1.25 + 1.55 * core);
    } else if (vKind < 2.5) {
      float cross = exp(-abs(p.x) * 65.0 - p.y * p.y * 140.0) + exp(-abs(p.y) * 65.0 - p.x * p.x * 140.0);
      a = clamp(cross * 1.35 + core * 0.55 + halo * 0.35, 0.0, 1.0) * vAlpha * 0.9;
      c = vColor * 1.6;
    } else {
      a = clamp(core * 1.15 + halo * 0.42, 0.0, 1.0) * vAlpha;
      c = vColor * (1.2 + 0.95 * core);
    }
    if (a < 0.006) discard;
    // Make the ripple read as warm light, not another cold/white glow.
    c *= 1.0 + vPulse * 1.15;
    c += vec3(0.42, 0.25, 0.1) * vPulse;
    gl_FragColor = vec4(c, a);
    gl_FragColor.rgb *= 1.34;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function hs(p,e,t=1.2){const s=[],i=l=>{if(l.visible){l.isMesh&&s.push(l);for(const m of l.children)i(m)}};i(p.children.length?{visible:!0,children:p.children}:p);const a=[];let r=0;for(const l of s){const m=l.geometry,f=m?.attributes?.position,v=m?.index;if(!f||!v)continue;const d=f.array,g=v.array,w=Math.floor(g.length/3),y=new Float64Array(w);let b=0;for(let C=0;C<w;C+=1){const x=g[C*3]*3,T=g[C*3+1]*3,_=g[C*3+2]*3,O=d[T]-d[x],k=d[T+1]-d[x+1],I=d[T+2]-d[x+2],S=d[_]-d[x],A=d[_+1]-d[x+1],F=d[_+2]-d[x+2],D=k*F-I*A,W=I*S-O*F,G=O*A-k*S;b+=Math.sqrt(D*D+W*W+G*G)*.5,y[C]=b}b>0&&(a.push({mesh:l,pos:d,idx:g,cum:y,area:b}),r+=b)}if(!a.length||r<=0)return new Float32Array(e*3);const o=new Float64Array(a.length);let u=0;for(let l=0;l<a.length;l+=1)u+=a[l].area,o[l]=u;const c=K(20261225),h=new Float32Array(e*3),n=new Y;for(let l=0;l<e;l+=1){const m=c()*r;let f=0,v=o.length-1;for(;f<v;){const A=f+v>>1;o[A]<m?f=A+1:v=A}const d=a[f],g=c()*d.area;let w=0,y=d.cum.length-1;for(;w<y;){const A=w+y>>1;d.cum[A]<g?w=A+1:y=A}const b=d.idx[w*3]*3,C=d.idx[w*3+1]*3,x=d.idx[w*3+2]*3,T=Math.sqrt(c()),_=c(),O=1-T,k=T*(1-_),I=T*_;n.set(d.pos[b]*O+d.pos[C]*k+d.pos[x]*I,d.pos[b+1]*O+d.pos[C+1]*k+d.pos[x+1]*I,d.pos[b+2]*O+d.pos[C+2]*k+d.pos[x+2]*I).applyMatrix4(d.mesh.matrixWorld);const S=l*3;h[S]=n.x,h[S+1]=n.y-t,h[S+2]=n.z}return h}class ls{constructor(e,{count:t=15e3,reduced:s=!1,originY:i=1.2}={}){this.count=t,this.reduced=s,this.originY=i,this.rng=K(12251225),this._glyphCache=null,this.billboard=null,this.active=!1,this.progress=0,this.elapsed=0,this.duration=1,this.burstMul=1,this.hold=0,this.swirl=0,this.helix=0,this.grow=!1,this.targetName="car",this.hasTree=!1,this.textReady=!1,this.group=new lt,this.group.name="yu7-particle-morph",this.group.position.set(0,i,0),this.group.visible=!1,e.add(this.group);const a=t;this.pos=new Float32Array(a*3),this.col=new Float32Array(a*3),this.from=new Float32Array(a*3),this.fromCol=new Float32Array(a*3),this.car=new Float32Array(a*3),this.carCol=new Float32Array(a*3),this.tree=new Float32Array(a*3),this.treeCol=new Float32Array(a*3),this.text=new Float32Array(a*3),this.textCol=new Float32Array(a*3),this.size=new Float32Array(a),this.phase=new Float32Array(a),this.kind=new Float32Array(a),this.delay=new Float32Array(a),this.burstDir=new Float32Array(a*3),this.burstAmp=new Float32Array(a),this.geometry=new N,this.positionAttr=new M(this.pos,3).setUsage(U),this.colorAttr=new M(this.col,3).setUsage(U),this.geometry.setAttribute("position",this.positionAttr),this.geometry.setAttribute("aColor",this.colorAttr),this.geometry.setAttribute("aSize",new M(this.size,1)),this.geometry.setAttribute("aPhase",new M(this.phase,1)),this.geometry.setAttribute("aKind",new M(this.kind,1)),this.geometry.boundingSphere=new vt(new Y(0,0,0),30),this.material=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,vertexShader:ie,fragmentShader:ae,uniforms:{uTime:{value:0},uScale:{value:2e3},uPixelRatio:{value:1},uOpacity:{value:1},uSizeMul:{value:1},uSway:{value:0},uPulseOrigin:{value:new Y},uPulseAge:{value:10},uPulseStrength:{value:0}}}),this.points=new j(this.geometry,this.material),this.points.frustumCulled=!1,this.points.renderOrder=8,this.points.name="yu7-morph-particles",this.group.add(this.points);const r=K(97991225);for(let o=0;o<a;o+=1){this.delay[o]=r();const u=r()*2-1,c=r()*X,h=Math.sqrt(Math.max(0,1-u*u)),n=o*3;this.burstDir[n]=h*Math.cos(c),this.burstDir[n+1]=u*.55+.28,this.burstDir[n+2]=h*Math.sin(c),this.burstAmp[o]=.5+r()*1.35}}setScale(e,t=1){this.material.uniforms.uScale.value=e,this.material.uniforms.uPixelRatio.value=t}setOpacity(e){this.material.uniforms.uOpacity.value=e}setSizeMul(e){this.material.uniforms.uSizeMul.value=e}triggerPulse(e){const t=this.material.uniforms;t.uPulseOrigin.value.copy(e),this.group.worldToLocal(t.uPulseOrigin.value),t.uPulseAge.value=0,t.uPulseStrength.value=1}cancelPulse(){this.material.uniforms.uPulseAge.value=10,this.material.uniforms.uPulseStrength.value=0}setCarTargets(e,t=null){if(!e||e.length!==this.car.length)return;this.car.set(e);const s=K(777333);for(let i=0;i<this.count;i+=1){const a=s();let r=Ot[Math.floor(s()*Ot.length)];a>.91&&(r=t||Ot[0]);const o=.72+s()*.5,u=i*3;this.carCol[u]=r.r*o,this.carCol[u+1]=r.g*o,this.carCol[u+2]=r.b*o}}buildTree(){if(this.hasTree)return;this.hasTree=!0;const e=this.count,t=K(11712025),s=Nt,i=rs,a=8,r=-this.originY,o=this.tree,u=this.treeCol;let c=0;const h=S=>S[Math.floor(t()*S.length)],n=(S,A,F,D,W,G,V=1)=>{if(c>=e)return;const Q=c*3;o[Q]=S,o[Q+1]=r+A,o[Q+2]=F,u[Q]=D.r*V,u[Q+1]=D.g*V,u[Q+2]=D.b*V,this.size[c]=W,this.kind[c]=G,this.phase[c]=t()*X,c+=1},l=(S,A)=>{const F=Math.pow(Math.max(0,1-S),.9),D=S*a,G=.8+.2*(1-(D-Math.floor(D))),V=1+.045*Math.sin(A*5+S*20)+.025*Math.sin(A*3-S*11);return i*F*G*V},m=Math.round(e*.4);for(;c<m;){const S=.035+Math.pow(t(),.78)*.9,A=t()*X,F=l(S,A)*(.16+.84*Math.sqrt(t()));n(Math.cos(A)*F,.02+S*s*.95+(t()-.5)*s*.012,Math.sin(A)*F,h(Vt),.016+t()*.022,0,.55+t()*.55)}const f=Math.min(e,m+Math.round(e*.2));for(;c<f;){const S=Math.floor(t()*a),A=Math.pow(t(),1.9)*.27,F=z((S+A)/a,.02,.93),D=t()*X,W=l(F,D)*(.945+t()*.085),G=t()<.13;n(Math.cos(D)*W,.02+F*s*.95+(t()-.5)*s*.014,Math.sin(D)*W,h(G?kt:Tt),G?.032+t()*.03:.014+t()*.024,G?2:0,.82+t()*.42)}const v=Math.min(e,f+Math.round(e*.19)),d=v-c,g=Math.max(1,Math.ceil(d/4));for(let S=0;S<4&&c<v;S+=1)for(let A=0;A<g&&c<v;A+=1){const D=.07+z((A+t())/g,0,1)*.86,W=S*X/4+D*X*1.16+.05*Math.sin(D*22)+(t()-.5)*.045,G=l(D,W)*(1.018+(t()-.5)*.05);n(Math.cos(W)*G,.02+D*s*.95+(t()-.5)*s*.017,Math.sin(W)*G,h(kt),.016+t()*.03,3,.86+t()*.34)}const w=Math.min(e,v+Math.round(e*.035));for(;c<w;){const S=.07+Math.pow(t(),.82)*.79,A=t()*X,F=l(S,A)*(.83+t()*.14);n(Math.cos(A)*F,.02+S*s*.95,Math.sin(A)*F,h(os),.032+t()*.04,1,.72+t()*.3)}const y=Math.min(e,w+Math.round(e*.04));for(;c<y;){const S=.045+Math.pow(t(),.9)*.86,A=t()*X,F=l(S,A)*(.88+t()*.16);n(Math.cos(A)*F,.02+S*s*.95,Math.sin(A)*F,h(t()<.35?Tt:kt),.028+t()*.048,2,.8+t()*.35)}const b=Math.min(e,y+Math.round(e*.02));for(;c<b;){const S=t()*X,A=l(t()*.075,S)*(.82+t()*.48);n(Math.cos(S)*A,.012+t()*.08,Math.sin(S)*A,h(Tt),.013+t()*.023,t()<.1?2:0,.7+t()*.4)}const C=Math.min(e,b+Math.round(e*.025));for(;c<C;){const S=.86+Math.pow(t(),.72)*.13,A=t()*X,F=l(S,A)*(.28+.72*Math.sqrt(t()));n(Math.cos(A)*F,.02+S*s*.95,Math.sin(A)*F,h(t()<.45?Tt:Vt),.014+t()*.022,t()<.12?2:0,.72+t()*.35)}const x=Math.min(e-c,Math.round(e*.03)),T=[];for(let S=0;S<10;S+=1){const A=-Math.PI/2+S*Math.PI/5,F=S%2===0?.24:.102;T.push([Math.cos(A)*F,Math.sin(A)*F])}const _=(S,A)=>{let F=!1;for(let D=0,W=T.length-1;D<T.length;W=D,D+=1){const[G,V]=T[D],[Q,Z]=T[W];V>A!=Z>A&&S<(Q-G)*(A-V)/(Z-V||1e-9)+G&&(F=!F)}return F};let O=0,k=0;for(;O<x&&k<x*80;){k+=1;const S=(t()*2-1)*.24,A=(t()*2-1)*.24;_(S,A)&&(n(S,s+.17+A,(t()-.5)*.035,ns,.016+t()*.024,t()<.3?2:1,1+t()*.4),O+=1)}const I=Math.round(e*.055);for(let S=0;S<I&&c<e;S+=1){const A=t()*X,F=i*(1+t()*1.25);n(Math.cos(A)*F,.16+t()*s*1.04,Math.sin(A)*F,h(jt),.024+t()*.04,t()<.2?2:0,.62+t()*.35)}for(;c<e;){const S=t()*X,A=i*(.9+t()*1.15);n(Math.cos(S)*A,.16+t()*s*1.04,Math.sin(S)*A,h(jt),.022+t()*.036,t()<.2?2:0,.62+t()*.35)}}_ensureGlyphs(){if(this._glyphCache)return this._glyphCache;const e=document.createElement("canvas");e.width=1500,e.height=520;const t=e.getContext("2d",{willReadFrequently:!0});t.clearRect(0,0,e.width,e.height),t.font='400 250px "Ma Shan Zheng", "Noto Serif SC", "Songti SC", serif',t.textAlign="center",t.textBaseline="middle",t.fillStyle="#ffffff",t.fillText("圣诞快乐",e.width/2,e.height/2);const s=t.getImageData(0,0,e.width,e.height).data,i=[],a=[];let r=e.width,o=e.height,u=0,c=0;for(let h=0;h<e.height;h+=2)for(let n=0;n<e.width;n+=2)s[(h*e.width+n)*4+3]>80&&(i.push(n),a.push(h),n<r&&(r=n),n>u&&(u=n),h<o&&(o=h),h>c&&(c=h));return this._glyphCache={xs:Float32Array.from(i),ys:Float32Array.from(a),minX:r,minY:o,maxX:u,maxY:c,width:u-r+2,height:c-o+2},this._glyphCache}buildText(e){const t=this._ensureGlyphs(),s=this.count,i=K(991225),a=e.position.distanceTo(this.group.position),r=2*Math.tan(mt.degToRad(e.fov/2))*a,o=e.aspect||1,h=r*o*(o<.8?.84:.7)/t.width,n=(t.minX+t.maxX)/2,l=(t.minY+t.maxY)/2,m=-.14;for(let f=0;f<s;f+=1){const v=Math.floor(i()*t.xs.length),d=(i()-.5)*1.8,g=(i()-.5)*1.8,w=f*3;this.text[w]=(t.xs[v]+d-n)*h,this.text[w+1]=(l-(t.ys[v]+g))*h+m,this.text[w+2]=(i()-.5)*.03;const y=Ct[Math.floor(i()*Ct.length)],b=.85+i()*.45;this.textCol[w]=y.r*b,this.textCol[w+1]=y.g*b,this.textCol[w+2]=y.b*b}this.textReady=!0}snapToCar(){this.pos.set(this.car),this.col.set(this.carCol),this.positionAttr.needsUpdate=!0,this.colorAttr.needsUpdate=!0,this.active=!1,this.progress=0,this.elapsed=0,this.targetName="car",this.billboard=null,this.group.quaternion.identity(),this.group.visible=!0}bakeOrientation(){const e=this.group.quaternion;if(Math.abs(Math.abs(e.w)-1)<1e-6){this.group.quaternion.identity();return}const t=e.clone(),s=new Y;for(let i=0;i<this.count;i+=1){const a=i*3;s.fromArray(this.pos,a).applyQuaternion(t).toArray(this.pos,a)}this.group.quaternion.identity(),this.positionAttr.needsUpdate=!0}resetOrientation(){if(!this.billboard)return;const e=this.group.quaternion.clone(),t=new Y;for(let s=0;s<this.count;s+=1){const i=s*3;t.fromArray(this.pos,i).applyQuaternion(e).toArray(this.pos,i)}this.group.quaternion.identity(),this.billboard=null,this.positionAttr.needsUpdate=!0}begin(e,{duration:t=1.5,burst:s=1,billboardCamera:i=null,hold:a=0,swirl:r=0,helix:o=0,grow:u=!1}={}){this.targetName=e,this.from.set(this.pos),this.fromCol.set(this.col),this.target=e==="car"?this.car:e==="tree"?this.tree:this.text,this.targetCol=e==="car"?this.carCol:e==="tree"?this.treeCol:this.textCol,this.duration=t,this.elapsed=0,this.progress=0,this.burstMul=s,this.hold=a,this.swirl=r,this.helix=o,this.grow=u,this.active=!0,this.billboard=i,i&&this.group.quaternion.copy(i.quaternion),this.group.visible=!0}hide(){this.group.visible=!1}update(e,t,s){const i=this.material.uniforms;if(i.uPulseStrength.value>1e-4&&(i.uPulseAge.value+=e,i.uPulseAge.value>2.8&&(i.uPulseStrength.value=0)),i.uTime.value=t,this.billboard&&s&&this.group.quaternion.copy(s.quaternion),!this.active)return!1;this.elapsed+=e;const a=z(this.elapsed/Math.max(.01,this.duration),0,1),r=z((a-this.hold)/Math.max(.001,1-this.hold),0,1),o=this.count,u=this.target,c=this.targetCol,h=this.from,n=this.fromCol,l=this.pos,m=this.col,f=this.burstDir,v=this.burstAmp,d=this.delay,g=this.grow&&this.targetName==="tree";for(let w=0;w<o;w+=1){const y=w*3,b=g?z((u[y+1]+this.originY)/Nt,0,1):0;let C;if(g){const _=b*.5+d[w]*.04,O=.62+b*.38;C=z((r-_)/Math.max(.001,O-_),0,1)}else{const _=d[w]*.26;C=z((r-_)/Math.max(.001,1-_),0,1)}const x=pt(C),T=Math.sin(Math.PI*C)*v[w]*this.burstMul;if(g&&this.helix>0){const _=h[y],O=h[y+2],k=u[y],I=u[y+2],S=Math.hypot(_,O),A=Math.hypot(k,I),F=Math.atan2(O,_);let W=Math.atan2(I,k)-F;W=Math.atan2(Math.sin(W),Math.cos(W));const G=(.34+.82*b)*this.helix,V=F+(W+G*X)*x,Q=S+(A-S)*x;l[y]=Math.cos(V)*Q+f[y]*T,l[y+1]=h[y+1]+(u[y+1]-h[y+1])*x+f[y+1]*T+Math.sin(Math.PI*C)*(.16+.1*b)*this.helix,l[y+2]=Math.sin(V)*Q+f[y+2]*T}else l[y]=h[y]+(u[y]-h[y])*x+f[y]*T,l[y+1]=h[y+1]+(u[y+1]-h[y+1])*x+f[y+1]*T,l[y+2]=h[y+2]+(u[y+2]-h[y+2])*x+f[y+2]*T;if(!g&&this.swirl){const _=Math.sin(Math.PI*C)*this.swirl,O=Math.cos(_),k=Math.sin(_),I=l[y],S=l[y+2];l[y]=I*O-S*k,l[y+2]=I*k+S*O}m[y]=n[y]+(c[y]-n[y])*x,m[y+1]=n[y+1]+(c[y+1]-n[y+1])*x,m[y+2]=n[y+2]+(c[y+2]-n[y+2])*x}return this.positionAttr.needsUpdate=!0,this.colorAttr.needsUpdate=!0,this.progress=a,a>=1?(l.set(u),m.set(c),this.positionAttr.needsUpdate=!0,this.colorAttr.needsUpdate=!0,this.active=!1,this.elapsed=this.duration,!0):!1}}class cs{constructor(e,{count:t=9e3}={}){this.count=t,this.group=new lt,this.group.name="christmas-wish-text",e.add(this.group);const s=t;this.pos=new Float32Array(s*3),this.col=new Float32Array(s*3),this.from=new Float32Array(s*3),this.fromCol=new Float32Array(s*3),this.target=new Float32Array(s*3),this.targetCol=new Float32Array(s*3),this.carWorld=new Float32Array(s*3),this.carWorldCol=new Float32Array(s*3),this.size=new Float32Array(s),this.phase=new Float32Array(s),this.kind=new Float32Array(s),this.delay=new Float32Array(s),this.burstDir=new Float32Array(s*3),this.burstAmp=new Float32Array(s),this.geometry=new N,this.positionAttr=new M(this.pos,3).setUsage(U),this.colorAttr=new M(this.col,3).setUsage(U),this.geometry.setAttribute("position",this.positionAttr),this.geometry.setAttribute("aColor",this.colorAttr),this.geometry.setAttribute("aSize",new M(this.size,1)),this.geometry.setAttribute("aPhase",new M(this.phase,1)),this.geometry.setAttribute("aKind",new M(this.kind,1)),this.geometry.boundingSphere=new vt(new Y(0,2.5,0),30),this.material=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,vertexShader:ie,fragmentShader:ae,uniforms:{uTime:{value:0},uScale:{value:2e3},uPixelRatio:{value:1},uOpacity:{value:1},uSizeMul:{value:1.14},uSway:{value:0},uPulseOrigin:{value:new Y},uPulseAge:{value:10},uPulseStrength:{value:0}}}),this.points=new j(this.geometry,this.material),this.points.frustumCulled=!1,this.points.renderOrder=9,this.points.name="christmas-wish-particles",this.points.visible=!1,this.group.add(this.points),this.active=!1,this.progress=0,this.elapsed=0,this.duration=1,this.burstMul=1,this._glyphCache=null;const i=K(55331125);for(let a=0;a<s;a+=1){const r=i();r<.2?(this.kind[a]=2,this.size[a]=.026+i()*.03):r<.62?(this.kind[a]=1,this.size[a]=.025+i()*.03):(this.kind[a]=0,this.size[a]=.022+i()*.026),this.phase[a]=i()*X,this.delay[a]=i();const o=i()*2-1,u=i()*X,c=Math.sqrt(Math.max(0,1-o*o)),h=a*3;this.burstDir[h]=c*Math.cos(u),this.burstDir[h+1]=o*.5+.25,this.burstDir[h+2]=c*Math.sin(u),this.burstAmp[a]=.22+i()*.62}}setScale(e,t=1){this.material.uniforms.uScale.value=e,this.material.uniforms.uPixelRatio.value=t}triggerPulse(e){const t=this.material.uniforms;t.uPulseOrigin.value.copy(e),t.uPulseAge.value=0,t.uPulseStrength.value=1}cancelPulse(){this.material.uniforms.uPulseAge.value=10,this.material.uniforms.uPulseStrength.value=0}hide(){this.active=!1,this.points.visible=!1}_ensureGlyphs(){if(this._glyphCache)return this._glyphCache;const e=document.createElement("canvas");e.width=1500,e.height=520;const t=e.getContext("2d",{willReadFrequently:!0});t.clearRect(0,0,e.width,e.height),t.font='400 250px "Ma Shan Zheng", "Noto Serif SC", "Songti SC", serif',t.textAlign="center",t.textBaseline="middle",t.fillStyle="#ffffff",t.fillText("圣诞快乐",e.width/2,e.height/2);const s=t.getImageData(0,0,e.width,e.height).data,i=[],a=[];let r=e.width,o=e.height,u=0,c=0;for(let h=0;h<e.height;h+=2)for(let n=0;n<e.width;n+=2)s[(h*e.width+n)*4+3]>80&&(i.push(n),a.push(h),n<r&&(r=n),n>u&&(u=n),h<o&&(o=h),h>c&&(c=h));return this._glyphCache={xs:Float32Array.from(i),ys:Float32Array.from(a),minX:r,minY:o,maxX:u,maxY:c,width:u-r+2,height:c-o+2},this._glyphCache}startFromTree({camera:e,tree:t,treeCol:s,originY:i,duration:a=1.55,burst:r=.9}){const o=this._ensureGlyphs(),u=this.count,c=K(981225),h=e.quaternion,n=new Y(0,2.55,0),l=new Y(0,0,1).applyQuaternion(h);n.addScaledVector(l,.42);const m=e.position.distanceTo(n),g=2*Math.tan(mt.degToRad(e.fov/2))*m*(e.aspect||1)*((e.aspect||1)<.8?.56:.44)/o.width,w=(o.minX+o.maxX)/2,y=(o.minY+o.maxY)/2,b=t.length/3,C=[];for(let T=0;T<b;T+=1){const _=t[T*3+1]+i;_>1.35&&_<3.9&&C.push(T)}C.length||C.push(0);const x=new Y;for(let T=0;T<u;T+=1){const _=T*3,O=Math.floor(c()*o.xs.length),k=(c()-.5)*1.7,I=(c()-.5)*1.7,S=(o.xs[O]+k-w)*g,A=(y-(o.ys[O]+I))*g,F=(c()-.5)*.26+.045*Math.sin(S*1.7+A*2.2);x.set(S,A,F).applyQuaternion(h).add(n),this.target[_]=x.x,this.target[_+1]=x.y,this.target[_+2]=x.z;const D=Ct[Math.floor(c()*Ct.length)],W=.9+c()*.55;this.targetCol[_]=D.r*W,this.targetCol[_+1]=D.g*W,this.targetCol[_+2]=D.b*W;const G=C[Math.floor(c()*C.length)];this.pos[_]=t[G*3],this.pos[_+1]=t[G*3+1]+i,this.pos[_+2]=t[G*3+2],this.col[_]=s[G*3],this.col[_+1]=s[G*3+1],this.col[_+2]=s[G*3+2]}this.from.set(this.pos),this.fromCol.set(this.col),this.active=!0,this.elapsed=0,this.duration=a,this.burstMul=r,this.progress=0,this.points.visible=!0,this.positionAttr.needsUpdate=!0,this.colorAttr.needsUpdate=!0}beginToCar({car:e,carCol:t,originY:s,duration:i=2.4,burst:a=.5}){const r=this.count,o=e.length/3,u=K(749925);for(let c=0;c<r;c+=1){const h=Math.floor(u()*o),n=c*3,l=h*3;this.carWorld[n]=e[l],this.carWorld[n+1]=e[l+1]+s,this.carWorld[n+2]=e[l+2],this.carWorldCol[n]=t[l],this.carWorldCol[n+1]=t[l+1],this.carWorldCol[n+2]=t[l+2]}this.from.set(this.pos),this.fromCol.set(this.col),this.target=this.carWorld,this.targetCol=this.carWorldCol,this.active=!0,this.elapsed=0,this.duration=i,this.burstMul=a,this.progress=0,this.points.visible=!0,this.positionAttr.needsUpdate=!0,this.colorAttr.needsUpdate=!0}update(e,t){const s=this.material.uniforms;if(s.uPulseStrength.value>1e-4&&(s.uPulseAge.value+=e,s.uPulseAge.value>2.8&&(s.uPulseStrength.value=0)),s.uTime.value=t,!this.active)return!1;this.elapsed+=e;const i=z(this.elapsed/Math.max(.01,this.duration),0,1),a=this.count,r=this.pos,o=this.col,u=this.from,c=this.fromCol,h=this.target,n=this.targetCol,l=this.burstDir,m=this.burstAmp,f=this.delay;for(let v=0;v<a;v+=1){const d=f[v]*.28,g=z((i-d)/Math.max(.001,1-d),0,1),w=pt(g),y=Math.sin(Math.PI*g)*m[v]*this.burstMul,b=v*3;r[b]=u[b]+(h[b]-u[b])*w+l[b]*y,r[b+1]=u[b+1]+(h[b+1]-u[b+1])*w+l[b+1]*y,r[b+2]=u[b+2]+(h[b+2]-u[b+2])*w+l[b+2]*y,o[b]=c[b]+(n[b]-c[b])*w,o[b+1]=c[b+1]+(n[b+1]-c[b+1])*w,o[b+2]=c[b+2]+(n[b+2]-c[b+2])*w}return this.positionAttr.needsUpdate=!0,this.colorAttr.needsUpdate=!0,this.progress=i,i>=1?(r.set(h),o.set(n),this.positionAttr.needsUpdate=!0,this.colorAttr.needsUpdate=!0,this.active=!1,this.elapsed=this.duration,!0):!1}}const ot=Math.PI*2;function us(){const p=document.createElement("canvas");p.width=512,p.height=96;const e=p.getContext("2d");e.clearRect(0,0,p.width,p.height);const t=p.height/2,s=e.createLinearGradient(18,t,448,t);s.addColorStop(0,"rgba(200,225,255,0)"),s.addColorStop(.28,"rgba(205,228,255,0.08)"),s.addColorStop(.68,"rgba(246,244,232,0.55)"),s.addColorStop(.92,"rgba(255,250,234,0.96)"),s.addColorStop(1,"rgba(255,255,255,1)"),e.strokeStyle=s,e.lineWidth=7,e.lineCap="round",e.beginPath(),e.moveTo(20,t),e.lineTo(430,t),e.stroke(),e.lineWidth=2.2,e.strokeStyle="rgba(255,246,218,0.92)",e.beginPath(),e.moveTo(150,t),e.lineTo(462,t),e.stroke();const i=e.createRadialGradient(460,t,0,460,t,42);i.addColorStop(0,"rgba(255,255,247,1)"),i.addColorStop(.2,"rgba(255,242,203,0.86)"),i.addColorStop(.55,"rgba(214,231,255,0.25)"),i.addColorStop(1,"rgba(190,220,255,0)"),e.fillStyle=i,e.beginPath(),e.arc(460,t,42,0,ot),e.fill();for(let r=0;r<12;r+=1){const o=120+Math.random()*285,u=t+(Math.random()-.5)*(6+(o-120)*.05);e.fillStyle=`rgba(255,241,207,${.2+Math.random()*.45})`,e.beginPath(),e.arc(o,u,.6+Math.random()*1.3,0,ot),e.fill()}const a=new Bt(p);return a.colorSpace=Lt,a.minFilter=gt,a.magFilter=gt,a.needsUpdate=!0,a}class ps{constructor(e,{reduced:t=!1}={}){this.enabled=!t,this.group=new lt,this.group.name="shooting-stars",this.group.position.set(0,0,-44),this.group.renderOrder=-12,e.add(this.group),this.rng=K(251225),this.slots=[],this.nextSpawn=2.4+this.rng()*2.2;const s=us();for(let i=0;i<4;i+=1){const a=new at({map:s,transparent:!0,opacity:0,depthWrite:!1,depthTest:!0,blending:H,fog:!1,color:new P(1.65,1.58,1.36)}),r=new rt(a);r.visible=!1,r.renderOrder=-11,this.group.add(r),this.slots.push({sprite:r,active:!1,t:0,dur:1,x0:0,y0:0,dx:0,dy:0,len:1})}}_spawn(e){const t=this.slots.find(h=>!h.active);if(!t)return!1;const s=this.rng,i=Math.tan(mt.degToRad(e.fov/2))*44,a=i*(e.aspect||1),r=s()<.68,o=.18+s()*.3,u=(r?1:-1)*Math.cos(o),c=-Math.sin(o);return t.x0=(s()*1.25-.72)*a,t.y0=(.32+s()*.48)*i,t.dx=u,t.dy=c,t.t=0,t.dur=.85+s()*.55,t.len=a*(.36+s()*.26),t.travel=a*(.9+s()*.62),t.active=!0,t.sprite.visible=!0,t.sprite.scale.set(t.len,t.len*.22,1),t.sprite.material.rotation=Math.atan2(c,u),t.sprite.material.opacity=0,!0}update(e,t,s){if(this.enabled){for(const i of this.slots){if(!i.active)continue;i.t+=e;const a=z(i.t/i.dur,0,1),r=a*a*(3-2*a);i.sprite.position.set(i.x0+i.dx*i.travel*r,i.y0+i.dy*i.travel*r,0);const o=Math.pow(Math.sin(Math.PI*a),.8);i.sprite.material.opacity=o*1,a>=1&&(i.active=!1,i.sprite.visible=!1)}t>=this.nextSpawn&&(this._spawn(s)?this.nextSpawn=t+2.6+this.rng()*3.8:this.nextSpawn=t+.5)}}}const fs=`
  attribute float aSize, aAlpha, aPhase;
  attribute vec3 aColor;
  uniform float uScale, uPixelRatio;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.8, -mv.z), 0.0, 80.0);
    vColor = aColor; vAlpha = aAlpha; vPhase = aPhase;
  }
`,ds=`
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float spokes = pow(abs(cos(a * 3.0 + vPhase)), 8.0);
    float core = exp(-r * r * 9.0);
    float flake = clamp(core * 0.7 + spokes * (1.0 - r) * 0.85, 0.0, 1.0);
    flake *= smoothstep(1.0, 0.84, r);
    float alpha = flake * vAlpha;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(vColor * (1.0 + core * 0.45), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;class gs{constructor(e,{reduced:t=!1}={}){this.reduced=t,this.count=t?260:900,this.pos=new Float32Array(this.count*3),this.vel=new Float32Array(this.count*3),this.size=new Float32Array(this.count),this.alpha=new Float32Array(this.count),this.baseAlpha=new Float32Array(this.count),this.phase=new Float32Array(this.count),this.life=new Float32Array(this.count),this.rng=K(88991125),this.geometry=new N,this.positionAttr=new M(this.pos,3).setUsage(U),this.alphaAttr=new M(this.alpha,1).setUsage(U);const s=new Float32Array(this.count*3),i=["#f5fbff","#e4f7ff","#fff4d9","#d7ecff","#fffdf4"].map(a=>new P(a));for(let a=0;a<this.count;a+=1){const r=i[a%i.length];s[a*3]=r.r,s[a*3+1]=r.g,s[a*3+2]=r.b,this.phase[a]=this.rng()*ot,this.size[a]=.022+Math.pow(this.rng(),1.4)*.06}this.geometry.setAttribute("position",this.positionAttr),this.geometry.setAttribute("aAlpha",this.alphaAttr),this.geometry.setAttribute("aSize",new M(this.size,1)),this.geometry.setAttribute("aPhase",new M(this.phase,1)),this.geometry.setAttribute("aColor",new M(s,3)),this.geometry.boundingSphere=new vt(new Y(0,2.5,0),30),this.material=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,vertexShader:fs,fragmentShader:ds,uniforms:{uScale:{value:2e3},uPixelRatio:{value:1}}}),this.points=new j(this.geometry,this.material),this.points.name="christmas-snow-burst",this.points.frustumCulled=!1,this.points.renderOrder=10,this.points.visible=!1,e.add(this.points),this.active=!1,this.age=0,this.maxLife=0,this.fade=0}setScale(e,t=1){this.material.uniforms.uScale.value=e,this.material.uniforms.uPixelRatio.value=t}burst(e=new Y(0,2.55,0)){const t=this.rng,s=this.count;for(let i=0;i<s;i+=1){const a=t()*2-1,r=t()*ot,o=Math.sqrt(Math.max(0,1-a*a)),u=o*Math.cos(r),c=a,h=o*Math.sin(r),n=i*3,l=.15+Math.pow(t(),1.5)*1.3;this.pos[n]=e.x+u*l*1.15,this.pos[n+1]=e.y+c*l*1.25,this.pos[n+2]=e.z+h*l*.8;const m=.45+t()*2.2;this.vel[n]=u*m*.67,this.vel[n+1]=.35+t()*2+Math.max(0,c)*.6,this.vel[n+2]=h*m*.55,this.baseAlpha[i]=.5+t()*.48,this.alpha[i]=0,this.life[i]=2.7+t()*2.8}this.age=0,this.maxLife=5.6,this.fade=0,this.active=!0,this.points.visible=!0,this.positionAttr.needsUpdate=!0,this.alphaAttr.needsUpdate=!0}fadeOut(e=.45){this.active&&(this.fade=e)}update(e,t){if(!this.active)return;if(this.age+=e,this.fade>0&&(this.fade-=e,this.fade<=0)){this.active=!1,this.points.visible=!1;return}const s=this.count,i=this.pos,a=this.vel,r=Math.exp(-e*1.15);for(let o=0;o<s;o+=1){const u=o*3;a[u]*=r,a[u+2]*=r,a[u+1]=Math.max(-1.15,a[u+1]-.9*e);const c=Math.sin(this.age*1.1+this.phase[o])*.35;i[u]+=(a[u]+c*.42)*e,i[u+1]+=a[u+1]*e,i[u+2]+=(a[u+2]+Math.cos(this.age*.9+this.phase[o])*.2)*e;const h=this.baseAlpha[o]*z(this.age/.12,0,1)*z((this.life[o]-this.age)/1,0,1)*(this.fade>0?z(this.fade/.45,0,1):1);this.alpha[o]=Math.max(0,h*(.72+.28*Math.sin(t*1.7+this.phase[o])))}this.positionAttr.needsUpdate=!0,this.alphaAttr.needsUpdate=!0,this.age>this.maxLife&&(this.active=!1,this.points.visible=!1)}}const ms=`
  attribute vec3 aColor;
  attribute float aSize, aPhase, aAlpha;
  uniform float uScale, uPixelRatio, uTime;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.9, -mv.z), 0.0, 96.0);
    vColor = aColor; vAlpha = aAlpha; vPhase = aPhase + uTime * 4.2;
  }
`,vs=`
  precision highp float;
  uniform float uOpacity;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    // A hot little head sits low in the sprite with a soft trail behind it.
    float head = exp(-(p.x * p.x * 70.0 + (p.y + 0.29) * (p.y + 0.29) * 120.0));
    float tail = exp(-p.x * p.x * 95.0) * exp(-max(p.y + 0.28, 0.0) * 4.3)
      * smoothstep(-0.2, -0.05, p.y);
    float tw = 0.78 + 0.22 * sin(vPhase);
    float shape = head + tail * 0.58;
    float a = clamp(shape, 0.0, 1.0) * vAlpha * uOpacity * tw;
    if (a < 0.006) discard;
    vec3 c = vColor * (0.92 + head * 1.65 + tail * 0.44) + vec3(0.12, 0.07, 0.025) * head;
    gl_FragColor = vec4(c, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;class ws{constructor(e,{reduced:t=!1}={}){this.reduced=t,this.count=t?130:420;const s=this.count;this.rng=K(12182025),this.pos=new Float32Array(s*3),this.vel=new Float32Array(s*3),this.col=new Float32Array(s*3),this.size=new Float32Array(s),this.phase=new Float32Array(s),this.alpha=new Float32Array(s),this.baseAlpha=new Float32Array(s),this.delay=new Float32Array(s),this.life=new Float32Array(s),this.geometry=new N,this.positionAttr=new M(this.pos,3).setUsage(U),this.alphaAttr=new M(this.alpha,1).setUsage(U),this.geometry.setAttribute("position",this.positionAttr),this.geometry.setAttribute("aColor",new M(this.col,3)),this.geometry.setAttribute("aSize",new M(this.size,1)),this.geometry.setAttribute("aPhase",new M(this.phase,1)),this.geometry.setAttribute("aAlpha",this.alphaAttr),this.geometry.boundingSphere=new vt(new Y(0,2.5,0),30),this.material=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,vertexShader:ms,fragmentShader:vs,uniforms:{uScale:{value:2e3},uPixelRatio:{value:1},uTime:{value:0},uOpacity:{value:1}}}),this.points=new j(this.geometry,this.material),this.points.name="wish-star-shower",this.points.renderOrder=11,this.points.frustumCulled=!1,this.points.visible=!1,e.add(this.points),this.active=!1,this.age=0,this.maxLife=6.2,this.fade=0}setScale(e,t=1){this.material.uniforms.uScale.value=e,this.material.uniforms.uPixelRatio.value=t}burst(e=new Y(0,2.55,0)){const t=this.rng,s=["#fff2cc","#ffe0a4","#ffc96b","#ffb36b","#ffe9d0"].map(i=>new P(i));for(let i=0;i<this.count;i+=1){const a=t()*2-1,r=t()*ot,o=Math.sqrt(Math.max(0,1-a*a)),u=o*Math.cos(r),c=a,h=o*Math.sin(r),n=i*3,l=.12+Math.pow(t(),1.6)*1.1;this.pos[n]=e.x+u*l*1.15,this.pos[n+1]=e.y+c*l*.55,this.pos[n+2]=e.z+h*l*.8;const m=2+t()*4.4;this.vel[n]=u*m*.85,this.vel[n+1]=Math.abs(c)*m*.55+1.5+t()*1.3,this.vel[n+2]=h*m*.55;const f=s[Math.floor(t()*s.length)],v=.85+t()*.5;this.col[n]=f.r*v,this.col[n+1]=f.g*v,this.col[n+2]=f.b*v,this.size[i]=.055+Math.pow(t(),1.4)*.16,this.phase[i]=t()*ot,this.baseAlpha[i]=.62+t()*.38,this.alpha[i]=0,this.delay[i]=t()*.32,this.life[i]=3.2+t()*2.6}this.age=0,this.maxLife=6.2,this.fade=0,this.active=!0,this.points.visible=!0,this.positionAttr.needsUpdate=!0,this.alphaAttr.needsUpdate=!0,this.geometry.attributes.aColor.needsUpdate=!0,this.geometry.attributes.aSize.needsUpdate=!0}fadeOut(e=.35){this.active&&(this.fade=e)}update(e,t){if(!this.active)return;if(this.material.uniforms.uTime.value=t,this.age+=e,this.fade>0&&(this.fade-=e,this.fade<=0)){this.active=!1,this.points.visible=!1;return}const s=Math.exp(-e*.62),i=this.count,a=this.pos,r=this.vel;for(let o=0;o<i;o+=1){const u=this.age-this.delay[o];if(u<0){this.alpha[o]=0;continue}const c=o*3;u<=this.life[o]&&a[c+1]>.12?(r[c]*=s,r[c+2]*=s,r[c+1]=Math.max(-3.6,r[c+1]-2.8*e),a[c]+=r[c]*e,a[c+1]+=r[c+1]*e,a[c+2]+=r[c+2]*e,this.alpha[o]=this.baseAlpha[o]*z(u/.08,0,1)*z((this.life[o]-u)/.7,0,1)*z((a[c+1]-.1)/.35,0,1)*(this.fade>0?z(this.fade/.35,0,1):1)):this.alpha[o]=0}this.positionAttr.needsUpdate=!0,this.alphaAttr.needsUpdate=!0,this.age>this.maxLife&&(this.active=!1,this.points.visible=!1)}}const ys=`
  attribute vec3 aColor;
  attribute float aSize, aPhase, aKind, aSpeed;
  uniform float uTime, uScale, uPixelRatio, uOpacity;
  varying vec3 vColor; varying float vAlpha, vKind;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.28 + aPhase * 1.7 + p.y * 0.55) * 0.20;
    p.y += sin(uTime * 0.42 + aPhase) * 0.10;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.8, -mv.z), 1.0, 48.0);
    float tw = 0.58 + 0.42 * sin(uTime * (0.7 + fract(aPhase) * 1.5) + aPhase * 6.3);
    vColor = aColor; vAlpha = tw; vKind = aKind;
  }
`,bs=`
  precision highp float;
  uniform float uOpacity;
  varying vec3 vColor; varying float vAlpha, vKind;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float dotShape = exp(-r * r * 7.0);
    float cross = exp(-abs(p.x) * 36.0 - p.y * p.y * 160.0)
      + exp(-abs(p.y) * 36.0 - p.x * p.x * 160.0);
    float shape = vKind > 0.5 ? cross * 1.15 + dotShape * 0.3 : dotShape;
    float a = clamp(shape, 0.0, 1.0) * vAlpha * uOpacity;
    if (a < 0.008) discard;
    gl_FragColor = vec4(vColor * (1.0 + dotShape * 0.35), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;class xs{constructor(e,{reduced:t=!1}={}){this.count=t?900:2800;const s=this.count,i=K(311225),a=new Float32Array(s*3),r=new Float32Array(s*3),o=new Float32Array(s),u=new Float32Array(s),c=new Float32Array(s),h=new Float32Array(s),n=["#ffe3a0","#ffd07c","#fff4d8","#ffe0b7","#ffc2b8","#b8ecd0","#fff8e6"].map(l=>new P(l));for(let l=0;l<s;l+=1){const m=i()*ot,f=l<s*.58;let v,d;f?(v=1.4+Math.sqrt(i())*9.5,d=.06+Math.pow(i(),2.4)*.8):(v=2+Math.sqrt(i())*14,d=.45+Math.pow(i(),1.05)*5.2),a[l*3]=Math.cos(m)*v,a[l*3+1]=d,a[l*3+2]=Math.sin(m)*v*.72-.8;const g=n[Math.floor(i()*n.length)],w=.82+i()*.6;r[l*3]=g.r*w,r[l*3+1]=g.g*w,r[l*3+2]=g.b*w;const y=i()<.09;o[l]=y?.055+i()*.085:.01+i()*.026,u[l]=i()*ot,c[l]=i()<.22?1:0,h[l]=.4+i()*1.4}this.geometry=new N,this.geometry.setAttribute("position",new M(a,3)),this.geometry.setAttribute("aColor",new M(r,3)),this.geometry.setAttribute("aSize",new M(o,1)),this.geometry.setAttribute("aPhase",new M(u,1)),this.geometry.setAttribute("aKind",new M(c,1)),this.geometry.setAttribute("aSpeed",new M(h,1)),this.geometry.boundingSphere=new vt(new Y(0,2.5,0),30),this.material=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,vertexShader:ys,fragmentShader:bs,uniforms:{uTime:{value:0},uScale:{value:1e3},uPixelRatio:{value:1},uOpacity:{value:1}}}),this.points=new j(this.geometry,this.material),this.points.name="festive-stardust",this.points.frustumCulled=!1,this.points.renderOrder=7,e.add(this.points)}setScale(e,t=1){this.material.uniforms.uScale.value=e,this.material.uniforms.uPixelRatio.value=t}}const Ss=`
  attribute float aSize, aPhase, aSpeed;
  uniform float uTime, uScale, uPixelRatio, uOpacity;
  varying float vAlpha, vPhase;
  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * aSpeed, 9.0);
    p.x += sin(uTime * 0.34 + aPhase) * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.8, -mv.z), 1.5, 70.0);
    vAlpha = uOpacity * (0.58 + 0.42 * sin(uTime * 0.7 + aPhase));
    vPhase = aPhase + uTime * 0.14;
  }
`,Ms=`
  precision highp float;
  uniform float uOpacity;
  varying float vAlpha, vPhase;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float spokes = pow(abs(cos(a * 3.0 + vPhase)), 8.0);
    float core = exp(-r * r * 9.0);
    float flake = clamp(core * 0.62 + spokes * (1.0 - r) * 0.95, 0.0, 1.0);
    flake *= smoothstep(1.0, 0.84, r);
    float alpha = flake * vAlpha;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(vec3(0.88, 0.95, 1.0) * (1.0 + core * 0.35), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;class As{constructor(e,{reduced:t=!1}={}){this.count=t?22:58;const s=this.count,i=K(250726),a=new Float32Array(s*3),r=new Float32Array(s),o=new Float32Array(s),u=new Float32Array(s);for(let c=0;c<s;c+=1)a[c*3]=(i()-.5)*25,a[c*3+1]=i()*9,a[c*3+2]=(i()-.5)*17-1,r[c]=.06+Math.pow(i(),1.6)*.11,o[c]=i()*ot,u[c]=.3+i()*.5;this.geometry=new N,this.geometry.setAttribute("position",new M(a,3)),this.geometry.setAttribute("aSize",new M(r,1)),this.geometry.setAttribute("aPhase",new M(o,1)),this.geometry.setAttribute("aSpeed",new M(u,1)),this.geometry.boundingSphere=new vt(new Y(0,4,0),30),this.material=new q({transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,vertexShader:Ss,fragmentShader:Ms,uniforms:{uTime:{value:0},uScale:{value:1e3},uPixelRatio:{value:1},uOpacity:{value:.9}}}),this.points=new j(this.geometry,this.material),this.points.name="ambient-snowflakes",this.points.frustumCulled=!1,this.points.renderOrder=12,e.add(this.points)}setScale(e,t=1){this.material.uniforms.uScale.value=e,this.material.uniforms.uPixelRatio.value=t}}let Dt=null;function Ts(){if(Dt)return Dt;const p=document.createElement("canvas");p.width=1024,p.height=256;const e=p.getContext("2d");e.clearRect(0,0,p.width,p.height),e.fillStyle="#ffffff",e.textAlign="center",e.textBaseline="middle",e.font='700 74px Manrope, "Helvetica Neue", Arial, sans-serif',"letterSpacing"in e&&(e.letterSpacing="3px");for(let s=0;s<2;s+=1)e.fillText("XIAOMI EV",256+s*512,86);e.font='600 34px Manrope, "Helvetica Neue", Arial, sans-serif',"letterSpacing"in e&&(e.letterSpacing="6px");for(let s=0;s<4;s+=1)e.fillText("YU7 GT",128+s*256,182);"letterSpacing"in e&&(e.letterSpacing="0px");for(let s=0;s<16;s+=1){const i=s*64+32;e.save(),e.translate(i,226),e.rotate(Math.PI/4),e.fillRect(-2.5,-2.5,5,5),e.restore()}const t=new Bt(p);return t.name="tire-sidewall-lettering",t.wrapS=me,t.wrapT=ve,t.minFilter=Jt,t.magFilter=gt,t.generateMipmaps=!0,t.anisotropy=4,t.colorSpace=Zt,t.needsUpdate=!0,Dt=t,t}const _s=`
  uniform sampler2D uTireLabel;
  varying vec3 vTirePos;

  float tireRadiusNorm(vec3 p) {
    return clamp((length(p.xy) - 0.258) / 0.105, 0.0, 1.0);
  }

  float tireSideMask(vec3 p) {
    return smoothstep(0.095, 0.113, abs(p.z));
  }

  // 0 = raised rubber, 1 = a cut groove. Everything is periodic in the wheel
  // angle (integer sin/cos harmonics), so there is no seam when the wheel spins.
  float tireGroove(vec3 p) {
    float zs = p.z / 0.1;
    float as = abs(zs);
    float a = atan(p.y, p.x);
    float s = clamp(zs, -1.0, 1.0);
    float g = 0.0;
    // two circumferential rain channels on each side of the centre rib
    g = max(g, 1.0 - smoothstep(0.020, 0.062, abs(as - 0.28)));
    g = max(g, 1.0 - smoothstep(0.020, 0.062, abs(as - 0.63)));
    // staggered diagonal drainage slots on the intermediate ribs
    float lateral = 0.5 + 0.5 * sin(a * 38.0 + s * 4.6 + 0.35 * sin(a * 8.0));
    float lane = smoothstep(0.32, 0.40, as) * (1.0 - smoothstep(0.86, 0.95, as));
    g = max(g, smoothstep(0.84, 0.985, lateral) * lane);
    // fine zig-zag sipes in the centre rib
    float centre = 1.0 - smoothstep(0.16, 0.23, as);
    float zz = 0.5 + 0.5 * sin(a * 52.0 + s * 16.0 + 0.35 * sin(a * 7.0));
    g = max(g, smoothstep(0.82, 0.975, zz) * centre * 0.75);
    // short shoulder sipes
    float shoulder = smoothstep(0.66, 0.74, as) * (1.0 - smoothstep(1.0, 1.06, as));
    float shz = 0.5 + 0.5 * sin(a * 26.0 + s * 2.0);
    g = max(g, smoothstep(0.88, 0.99, shz) * shoulder * 0.85);
    return clamp(g * (1.0 - smoothstep(0.86, 1.02, as)), 0.0, 1.0);
  }

  float tireLabel(vec3 p) {
    float rn = tireRadiusNorm(p);
    float side = tireSideMask(p);
    if (side < 0.001) return 0.0;
    float au = atan(p.y, p.x) / 6.2831853 + 0.5;
    if (p.z < 0.0) au = 1.0 - au;
    float v = rn;
    float m = texture2D(uTireLabel, vec2(au, clamp(v, 0.0, 1.0))).r;
    m *= smoothstep(0.17, 0.26, rn) * (1.0 - smoothstep(0.72, 0.83, rn));
    return m * side;
  }

  float tireHeight(vec3 p) {
    float rn = tireRadiusNorm(p);
    float side = tireSideMask(p);
    float g = tireGroove(p);
    float label = tireLabel(p);
    float h = -0.012 * g;
    // raised rim-protection bead just inside the shoulder
    h += 0.0045 * side * (1.0 - smoothstep(0.0, 0.055, abs(rn - 0.86)));
    // two subtle concentric moulded rings on the sidewall
    float rings = (1.0 - smoothstep(0.0, 0.03, abs(rn - 0.24)))
      + (1.0 - smoothstep(0.0, 0.028, abs(rn - 0.56)));
    h += 0.0028 * side * min(rings, 1.0) * (1.0 - smoothstep(0.75, 0.86, rn));
    // embossed sidewall lettering
    h += 0.0030 * label;
    // very fine radial moulding ribs + micro rubber grain
    h += 0.0007 * side * sin(atan(p.y, p.x) * 84.0) * (1.0 - smoothstep(0.4, 0.8, rn));
    h += 0.00016 * sin(p.x * 391.0 + p.y * 257.0) * sin(p.y * 347.0 - p.z * 163.0);
    return h;
  }

  vec3 tirePerturbNormal(vec3 surfPos, vec3 surfNorm, vec2 dHdxy) {
    vec3 sx = dFdx(surfPos);
    vec3 sy = dFdy(surfPos);
    vec3 r1 = cross(sy, surfNorm);
    vec3 r2 = cross(surfNorm, sx);
    float det = dot(sx, r1);
    vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
    return normalize(abs(det) * surfNorm - grad);
  }
`;function Ps(p){if(p.userData?.tireEnhanced)return;p.userData.tireEnhanced=!0,p.color.set("#2f3231"),p.metalness=0,p.roughness=.68,p.envMapIntensity=.9,p.specularIntensity=.75,p.clearcoat=.045,p.clearcoatRoughness=.82,p.sheen=.07,p.sheenColor.set("#7f837d"),p.sheenRoughness=.82,p.needsUpdate=!0;const e=Ts();p.onBeforeCompile=t=>{t.uniforms.uTireLabel={value:e},t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vTirePos;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vTirePos = position;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
${_s}`).replace("#include <color_fragment>",`#include <color_fragment>
        {
          float tireG = tireGroove(vTirePos);
          float tireL = tireLabel(vTirePos);
          diffuseColor.rgb *= mix(1.0, 0.46, tireG);
          diffuseColor.rgb += vec3(0.024, 0.026, 0.025) * tireL;
          // faint cold sheen on the outer shoulder
          float tireShoulder = smoothstep(0.07, 0.12, abs(vTirePos.z));
          diffuseColor.rgb *= 1.0 + 0.10 * tireShoulder;
        }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        {
          float tireG = tireGroove(vTirePos);
          float tireL = tireLabel(vTirePos);
          roughnessFactor = mix(roughnessFactor, 0.95, tireG * 0.92);
          roughnessFactor -= 0.13 * tireL;
          roughnessFactor += 0.04 * sin(vTirePos.x * 213.0 + vTirePos.y * 171.0)
            * sin(vTirePos.y * 151.0 - vTirePos.z * 167.0);
          roughnessFactor = clamp(roughnessFactor, 0.45, 1.0);
        }`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        {
          float tireH = tireHeight(vTirePos);
          normal = tirePerturbNormal(-vViewPosition, normal, vec2(dFdx(tireH), dFdy(tireH)));
        }`)},p.customProgramCacheKey=()=>"yu7-tire-rubber-v1"}function Cs(p){for(const e of p)/^轮胎/.test(e.name||"")&&Ps(e)}const zs=Math.PI*2,Qt=.0032,$t=.0024;class ks{constructor({canvas:e,reducedMotion:t=!1,callbacks:s={}}){this.canvas=e,this.reduced=t,this.callbacks=s,this.started=!1,this.entering=!1,this.arrived=!1,this.inputReady=!1,this.allGrown=!1,this.autoTourEnabled=!t&&!(typeof window<"u"&&window.__YU7_DISABLE_AUTO),this._arrivalOrbit=null,this.audioReady=!1,this.time=0,this.entryDur=t?.32:3.3,this.treeStart=Math.max(0,this.entryDur-.05),this.growDur=t?.35:1.65,this.delayScale=t?.22:.86,this.rng=K(1251225),this.azVel=0,this.dragging=!1,this.pointers=new Map,this.dragState=null,this.pinchStart=null,this._raf=0,this._lastTs=0,this.fps=60,this._fpsTime=0,this._fpsFrames=0,this.autoQueue=[],this._nextAutoAt=1/0,this.userFireworks=0,this.autoFireworks=0,this.trailAcc=0,this.renderer=new we({canvas:e,antialias:!0,powerPreference:"high-performance",alpha:!1,stencil:!1,depth:!0}),this.maxDpr=1.25,this.dpr=1,this.quality=2,this.renderer.outputColorSpace=Lt,this.renderer.toneMapping=ye,this.renderer.toneMappingExposure=1.05,this.renderer.setClearColor("#020a08",1),this.scene=new be,this.scene.background=new P("#020a08"),this.scene.environment=Pe(this.renderer),this.camera=new xe(27,1,.1,260),this.scene.add(this.camera),this.scene.add(new Se(new P("#bcd4ff"),new P("#07160f"),.3));const i=new Rt(new P("#ffe4bf"),2.15);i.position.set(-4,6.5,5),this.scene.add(i);const a=new Rt(new P("#9cc9ff"),2.35);a.position.set(5,4.5,-6),this.scene.add(a);const r=new Rt(new P("#ffd59b"),.55);r.position.set(-2.5,2.2,4.5),this.scene.add(r),this.studioLights=[i,a,r],this.sky=ke(this.scene),this.stars=Oe(this.scene,{reduced:t}),this.ground=De(this.scene),this.snow=Ie(this.scene,{reduced:t}),this.fgSnow=Be(this.camera,{reduced:t}),this.motes=Le(this.scene,{reduced:t}),this.sparks=Ge(this.scene,{max:t?180:380}),this.forest=new Ke(this.scene,{reduced:t}),this.forest.onTreeLit=n=>this._celebrateTree(n);const o=t?8e3:window.innerWidth<700?22e3:42e3;this.morph=new ls(this.scene,{count:o,reduced:t,originY:1.2});const u=t?2500:window.innerWidth<700?5e3:1e4;this.textMorph=new cs(this.scene,{count:u}),this.morphState="car",this.morphClock=0,this._morphReady=!1,this._forestDim=1,this._forestDimTarget=1,this._morphRigSaved=null,this._raycaster=new Me,this._carBox=new Ut,this._tmpNdc=new Ae,this._tmpVec=new Y,this._pulsePlane=new Te,this._pulseCenter=new Y,this._pulseDir=new Y,this._pulsePoint=new Y,this.morphStar=new rt(new at({map:this.forest.starTexture,transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,color:new P("#fff1c8"),opacity:0})),this.morphStar.renderOrder=11,this.morphStar.visible=!1,this.morphStarOpacity=0,this.morphStar.position.set(0,5.58,0),this.morphStar.scale.setScalar(.95),this.scene.add(this.morphStar),this.heroGlow=new rt(new at({map:_t(128),transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:H,color:new P("#ffb45c"),opacity:0})),this.heroGlow.position.set(0,2.55,.05),this.heroGlow.scale.set(7,8.4,1),this.heroGlow.renderOrder=7,this.heroGlow.visible=!1,this.heroGlowOpacity=0,this.scene.add(this.heroGlow),this._camShot=null,this.viewTargetY=1.16,this.meteors=new ps(this.camera,{reduced:t}),this.snowBurst=new gs(this.scene,{reduced:t}),this.starShower=new ws(this.scene,{reduced:t}),this.festiveDust=new xs(this.scene,{reduced:t}),this.ambientFlakes=new As(this.scene,{reduced:t}),this._snowLevel=1,this._textBurstAge=-1;const c=new at({map:Re(128),color:new P("#ffe2a4"),transparent:!0,opacity:0,depthWrite:!1,blending:H,fog:!1});this.textBurstRing=new rt(c),this.textBurstRing.visible=!1,this.textBurstRing.renderOrder=12,this.scene.add(this.textBurstRing);const h=new at({map:_t(128),color:new P("#fff3d2"),transparent:!0,opacity:0,depthWrite:!1,blending:H,fog:!1});this.textBurstFlash=new rt(h),this.textBurstFlash.visible=!1,this.textBurstFlash.renderOrder=12,this.scene.add(this.textBurstFlash),this.firework=new as({camera:this.camera,reducedMotion:t,onBurst:({pan:n,scale:l,pattern:m})=>this.callbacks.onBurst?.({pan:n,scale:l,pattern:m}),onWhoosh:({pan:n,auto:l})=>this.callbacks.onWhoosh?.({pan:n,auto:l})}),this.scene.add(this.camera),this.carRig=new lt,this.carRig.name="yu7-car-rig",this.scene.add(this.carRig),this.carRig.rotation.y=Math.PI,this.startX=-8.1,this.carBaseY=.012,this.carRig.position.set(this.startX,this.carBaseY,0),this.carRig.visible=!1,this.hero={az:.78,el:.16,radius:10.12,fov:27,targetY:1.16,targetZ:0},this.intro=this._makeIntro(this.hero),this.rig={az:this.hero.az,el:this.hero.el,radius:this.hero.radius,azTarget:this.hero.az,elTarget:this.hero.el,radiusTarget:this.hero.radius},this.model=null,this.paintMaterials=[],this.paintFrom=new P("#9ea2a7"),this.paintTo=new P("#9ea2a7"),this.paintMix=1,this.paintMixDur=.72,this.accentFrom=new P("#dfe7ff"),this.accentTo=new P("#dfe7ff"),this.accent=new P("#dfe7ff"),this.headSprites=[],this.wheelGlowSprites=[],this.wheelPivots=[],this.wheelAngle=0,this.wheelRadius=.363,this._lastCarX=this.startX,this._onResize=this._onResize.bind(this),this._frame=this._frame.bind(this),this._bindPointer(),window.addEventListener("resize",this._onResize),window.addEventListener("orientationchange",this._onResize),document.addEventListener("visibilitychange",this._onVisibility),window.visualViewport&&window.visualViewport.addEventListener("resize",this._onResize),this._refreshSize(!0),this._applyCamera(0,!0),this._disposeListenersBound=!1}_makeIntro(e){return{...e,az:e.az-.32,el:e.el+.07,radius:e.radius*1.55,fov:e.fov-2.6}}_refreshSize(e=!1){const t=Math.max(320,this.canvas.clientWidth||window.innerWidth),s=Math.max(480,this.canvas.clientHeight||window.innerHeight),i=t/s;this.cssW=t,this.cssH=s,this.camera.aspect=i,i<.72?this.hero={az:.98,el:.18,radius:15.9,fov:37,targetY:1.62,targetZ:0}:i<1.12?this.hero={az:.88,el:.17,radius:12.4,fov:31,targetY:1.3,targetZ:0}:this.hero={az:.78,el:.16,radius:10.12,fov:27,targetY:1.16,targetZ:0},this.intro=this._makeIntro(this.hero),this.camera.fov=this.hero.fov,this.camera.updateProjectionMatrix(),this.maxDpr=Math.min(window.devicePixelRatio||1,i<.82?1:1.25),e?(this.dpr=Math.min(this.maxDpr,this.reduced?.85:this.maxDpr),this.quality=2):this.dpr=Math.min(this.dpr,this.maxDpr),e||!this.started?(this.rig={az:this.hero.az,el:this.hero.el,radius:this.hero.radius,azTarget:this.hero.az,elTarget:this.hero.el,radiusTarget:this.hero.radius},this.viewTargetY=this.hero.targetY):!this.entering&&this.morphState==="car"&&(this.rig.az=this.hero.az,this.rig.el=this.hero.el,this.rig.radius=this.hero.radius,this.rig.azTarget=this.hero.az,this.rig.elTarget=this.hero.el,this.rig.radiusTarget=this.hero.radius,this.azVel=0,this.viewTargetY=this.hero.targetY),this._applyRendererSize()}_applyRendererSize(){this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(this.cssW,this.cssH,!1),this._updatePointScales()}_updatePointScales(){const t=this.cssH*this.dpr/(2*Math.tan(mt.degToRad(this.camera.fov/2)));this.pointScale=t;for(const s of["snow","fgSnow","motes"]){const i=this[s]?.material;i&&(i.uniforms.uScale.value=t)}this.sparks.material.uniforms.uScale.value=t,this.forest.setScale(t,1),this.morph?.setScale(t,1),this.textMorph?.setScale(t,1),this.snowBurst?.setScale(t,1),this.starShower?.setScale(t,1),this.festiveDust?.setScale(t,1),this.ambientFlakes?.setScale(t,1),this.firework.setScale(t),this.stars.material.uniforms.uPixelRatio.value=this.dpr;for(const s of["snow","fgSnow","motes","sky","ground"]){const i=this[s]?.material;i?.uniforms?.uTime&&(i.uniforms.uTime.value=this.time)}}setModel(e){if(this.model=e,e.modelId==="su7"){const t=new P(.7,.7,.7);for(const s of this.studioLights)s.color.lerp(t,.5)}this.carRig.name=`${e.modelId}-car-rig`,this.paintMaterials=e.paintMaterials||[],this.carRig.add(e.root),this.hiddenInterior=0,this.visibleTris=0;for(const t of e.meshes){t.castShadow=!1,t.receiveShadow=!1;const s=t.geometry.index?t.geometry.index.count/3:0;/^内饰/.test(t.name)?(t.visible=!1,this.hiddenInterior+=s):this.visibleTris+=s}for(const t of e.materials)t.userData?.isPaint&&(t.lightMapIntensity=.35,t.specularIntensity=1.1,t.needsUpdate=!0),t.name==="前后车灯"&&t.isMeshBasicMaterial&&(t.userData.isHeadlight=!0);this.carShadow=Ee(this.carRig),this._addCarGlow(),Cs(e.materials),this._setupWheels(e),this._initMorph(),this.carRig.visible=!1}_setupWheels(e){const t=e.meshes.filter(c=>/轮胎|轮辋|刹车盘/.test(c.name));if(!t.length)return;const s=["F-","F+","R-","R+"],i=new Map(s.map(c=>[c,new Map])),a=new Map;for(const c of t){const h=c.geometry,n=h.attributes.position.array,l=h.index.array,m=/^轮胎/.test(c.name);for(let f=0;f<l.length;f+=3){const v=l[f],d=l[f+1],g=l[f+2],w=(n[v*3]+n[d*3]+n[g*3])/3,y=(n[v*3+2]+n[d*3+2]+n[g*3+2])/3,b=(w<0?"F":"R")+(y<0?"-":"+");let C=i.get(b).get(c);if(C||(C=[],i.get(b).set(c,C)),C.push(v,d,g),m){let x=a.get(b);x||(x={min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]},a.set(b,x));for(const T of[v,d,g])for(let _=0;_<3;_+=1){const O=n[T*3+_];O<x.min[_]&&(x.min[_]=O),O>x.max[_]&&(x.max[_]=O)}}}}const r={};let o=0;for(const c of s){const h=a.get(c);!h||!Number.isFinite(h.min[0])||(r[c]=new Y((h.min[0]+h.max[0])/2,(h.min[1]+h.max[1])/2,(h.min[2]+h.max[2])/2),o=Math.max(o,(h.max[1]-h.min[1])/2))}o>0&&(this.wheelRadius=o);const u=[];for(const c of s){const h=r[c];if(!h)continue;const n=new lt;n.name=`wheel-pivot-${c}`,n.position.copy(h);for(const[l,m]of i.get(c)){const f=new N;f.setAttribute("normal",l.geometry.attributes.normal),f.setAttribute("uv",l.geometry.attributes.uv),f.setIndex(new M(new Uint32Array(m),1));let v=l.geometry.attributes.position,d=h.clone().multiplyScalar(-1);if(/^轮胎/.test(l.name)){const w=l.geometry.attributes.position.array,y=new Float32Array(w.length);for(let b=0;b<w.length;b+=3)y[b]=w[b]-h.x,y[b+1]=w[b+1]-h.y,y[b+2]=w[b+2]-h.z;v=new M(y,3),d=new Y,f.boundingSphere=null}else f.boundingSphere=l.geometry.boundingSphere?.clone()||null;f.setAttribute("position",v);const g=new xt(f,l.material);g.name=`${l.name} · ${c}`,g.userData.wheel=c,g.castShadow=!1,g.receiveShadow=!1,g.position.copy(d),n.add(g)}e.group.add(n),u.push(n)}for(const c of t)c.visible=!1;this.wheelPivots=u}_initMorph(){if(!this.morph||this._morphReady)return;const e=this.carRig.position.clone(),t=this.carRig.rotation.clone();this.carRig.position.set(0,this.carBaseY,0),this.carRig.rotation.set(0,Math.PI,0),this.carRig.updateMatrixWorld(!0);let s=null;try{s=hs(this.model.root,this.morph.count,this.morph.originY)}finally{this.carRig.position.copy(e),this.carRig.rotation.copy(t),this.carRig.updateMatrixWorld(!0)}this.morph.setCarTargets(s,this.accent);const i=new Ut;for(let r=0;r<s.length;r+=3)i.expandByPoint(this._tmpVec.set(s[r],s[r+1]+this.morph.originY,s[r+2]));i.expandByScalar(.08),this._carBox.copy(i);const a=[];this.model.root.traverse(r=>{r.isMesh&&r.visible&&a.push(r)}),this._carHitMeshes=a,this.morph.buildTree(),this.morph.snapToCar(),this.morph.hide(),this._morphReady=!0}_beginCameraShot(e,t){this._camShot={t:0,dur:Math.max(.05,t),from:{az:this.rig.az,el:this.rig.el,radius:this.rig.radius,targetY:this.viewTargetY},to:{az:e.az,el:e.el,radius:e.radius,targetY:e.targetY}},this.azVel=0,this.rig.azTarget=this.rig.az,this.rig.elTarget=this.rig.el,this.rig.radiusTarget=this.rig.radius}_startArrivalOrbit(){this.autoTourEnabled&&(this._arrivalOrbit={t:0,dur:3,sweep:.26,applied:0})}_updateArrivalOrbit(e){const t=this._arrivalOrbit;if(!t)return;t.t+=e;const s=z(t.t/t.dur,0,1),i=pt(s),a=t.sweep*i,r=a-t.applied;t.applied=a,r!==0&&(this.rig.az+=r,this.rig.azTarget+=r),s>=1&&(this._arrivalOrbit=null,this.morphState==="car"&&this.arrived&&this.inputReady&&this.startMorphToTree())}_updateCameraShot(e){const t=this._camShot;if(!t)return;t.t=Math.min(1,t.t+e/t.dur);const s=pt(t.t);this.rig.az=it(t.from.az,t.to.az,s),this.rig.el=it(t.from.el,t.to.el,s),this.rig.radius=it(t.from.radius,t.to.radius,s),this.viewTargetY=it(t.from.targetY,t.to.targetY,s),this.rig.azTarget=this.rig.az,this.rig.elTarget=this.rig.el,this.rig.radiusTarget=this.rig.radius,t.t>=1&&(this._camShot=null)}startMorphToTree(){if(!this._morphReady||!this.inputReady||!this.arrived||this.entering||this.morphState!=="car")return!1;this._arrivalOrbit=null;const e=this.reduced?.8:2.8;this.morph.snapToCar(),this.morph.setOpacity(0),this.morph.setSizeMul(1),this.morphState="toTree",this.morphClock=0,this.morph.begin("tree",{duration:e,burst:this.reduced?.25:1.25,hold:this.reduced?.05:.085,grow:!0,helix:this.reduced?.55:1}),this._morphRigSaved={az:this.rig.az,el:this.rig.el,radius:this.rig.radius,targetY:this.viewTargetY};const t=3.45/Math.tan(mt.degToRad(this.hero.fov/2));return this._beginCameraShot({az:this.rig.az+(this.reduced?.18:.62),el:Math.min(.62,this.rig.el+(this.reduced?.05:.24)),radius:Math.max(this.rig.radius,t),targetY:2.75},e),this.textMorph.hide(),this.textMorph.material.uniforms.uOpacity.value=1,this.morphStarOpacity=0,this.morphStar.visible=!1,this.heroGlowOpacity=0,this.heroGlow.visible=!1,this.heroGlow.material.opacity=0,this._forestDimTarget=.26,this.autoQueue.length=0,this._nextAutoAt=1/0,this.callbacks.onMorphState?.("toTree"),!0}_startMorphToText(){if(this.morphState!=="tree"&&this.morphState!=="toTree")return!1;const e=new Y(0,2.55,0).addScaledVector(new Y(0,0,1).applyQuaternion(this.camera.quaternion),.42);return this.textMorph.startFromTree({camera:this.camera,tree:this.morph.tree,treeCol:this.morph.treeCol,originY:this.morph.originY,duration:this.reduced?.5:1.55,burst:this.reduced?.35:2.2}),this.textMorph.material.uniforms.uSizeMul.value=this.reduced?1.05:1.14,this.textBurstFlash.position.copy(e),this.textBurstFlash.scale.setScalar(.6),this.textBurstFlash.material.opacity=.85,this.textBurstRing.visible=!1,this.textBurstFlash.visible=!0,this._textBurstAge=0,this.starShower.burst(e),this.snowBurst.burst(e),this.morphState="toText",this.morphClock=0,this.callbacks.onMorphState?.("toText"),!0}_startMorphToCar(){if(this.morphState!=="tree"&&this.morphState!=="text")return!1;this.morph.cancelPulse(),this.textMorph.cancelPulse();const e=this.reduced?.7:2.4;return this.morph.bakeOrientation(),this.snowBurst.fadeOut(.45),this.starShower.fadeOut(.3),this._textBurstAge=-1,this.textBurstRing.visible=!1,this.textBurstFlash.visible=!1,this._beginCameraShot({az:this.hero.az,el:this.hero.el,radius:this.hero.radius,targetY:this.hero.targetY},e),this._morphRigSaved=null,this.morph.setOpacity(1),this.morph.setSizeMul(1),this.morph.begin("car",{duration:e,burst:this.reduced?.25:.8,swirl:this.reduced?.12:.5}),this.morphState==="text"?this.textMorph.beginToCar({car:this.morph.car,carCol:this.morph.carCol,originY:this.morph.originY,duration:e,burst:this.reduced?.2:.6}):this.textMorph.hide(),this.morphState="toCar",this.morphClock=0,this._forestDimTarget=1,this.callbacks.onMorphState?.("toCar"),!0}toggleMorph(){return this.morphState==="car"?this.startMorphToTree():this.morphState==="tree"||this.morphState==="text"?this._startMorphToCar():!1}_updateMorph(e){const t=this.morph;if(!t||!this._morphReady)return;const s=this.textMorph.update(e,this.time),i=t.update(e,this.time,this.camera);if(this.morphState==="toTree"){const m=nt(0,.085,t.progress);t.setOpacity(m),t.progress>=.085&&this.carRig.visible&&(this.carRig.visible=!1),i&&(this.morphState="tree",this.morphClock=0,t.setOpacity(1),this.carRig.visible=!1,this.callbacks.onMorphState?.("tree"))}else if(this.morphState==="tree")this.morphClock+=e,this.morphClock>(this.reduced?.1:.25)&&this._startMorphToText();else if(this.morphState==="toText"){const m=1-nt(0,.45,this.textMorph.progress)*.38;t.setOpacity(m),s&&(this.morphState="text",this.morphClock=0,this.callbacks.onMorphState?.("text"))}else if(this.morphState==="toCar"){const m=t.progress;if(m>.9){const f=1-nt(.9,1,m);t.setOpacity(f),this.textMorph.material.uniforms.uOpacity.value=f,this.carRig.visible=!0}i&&(this.morphState="car",this.morphClock=0,t.hide(),this.textMorph.hide(),t.setOpacity(1),this.textMorph.material.uniforms.uOpacity.value=1,this.carRig.visible=!0,this.callbacks.onMorphState?.("car"))}Math.abs(this._forestDim-this._forestDimTarget)>.002&&(this._forestDim+=(this._forestDimTarget-this._forestDim)*Math.min(1,e*2.2),this.forest.setDim(this._forestDim));const a=this.morphState==="tree"||this.morphState==="toText"||this.morphState==="text"||this.morphState==="toTree"&&t.progress>.8?1:0;this.morphStarOpacity+=(a-this.morphStarOpacity)*Math.min(1,e*6),this.morphStarOpacity>.01?(this.morphStar.visible=!0,this.morphStar.material.opacity=this.morphStarOpacity,this.morphStar.scale.setScalar(.92+.1*Math.sin(this.time*2.7)+.12*this.morphStarOpacity)):this.morphStar.visible=!1;const r=this.morphState==="tree"||this.morphState==="toText"||this.morphState==="text"||this.morphState==="toTree"&&t.progress>.8,o=this.morphState==="text"||this.morphState==="toText"?.115:.17;this.heroGlowOpacity+=((r?o:0)-this.heroGlowOpacity)*Math.min(1,e*2.5),this.heroGlowOpacity>.004?(this.heroGlow.visible=!0,this.heroGlow.material.opacity=this.heroGlowOpacity*(.93+.07*Math.sin(this.time*1.6))):this.heroGlow.visible=!1;const u=this.morphState==="tree"||this.morphState==="toText"||this.morphState==="text";!this.reduced&&u&&(this.morph.group.rotation.y+=e*.16);const c=u?.034:this.morphState==="toTree"&&t.progress>.55?.02:0,h=t.material.uniforms.uSway;h&&(h.value+=(c-h.value)*Math.min(1,e*2.6));const n=this.textMorph.material.uniforms.uSway;if(n){const m=this.morphState==="text"||this.morphState==="toText"?.008:0;n.value+=(m-n.value)*Math.min(1,e*2.6)}const l=u||this.morphState==="toTree"?1.35:1;if(this._snowLevel+=(l-this._snowLevel)*Math.min(1,e*2),this.snow.material.uniforms.uOpacity.value=.72*this._snowLevel,this.fgSnow.material.uniforms.uOpacity.value=.26*this._snowLevel,this.meteors.update(e,this.time,this.camera),this.snowBurst.update(e,this.time),this.starShower.update(e,this.time),this._textBurstAge>=0){this._textBurstAge+=e;const m=Math.min(1,this._textBurstAge/.28),f=1-m;this.textBurstFlash.scale.setScalar(.6+m*1.3),this.textBurstFlash.material.opacity=Math.pow(f,2.4)*.85,m>=1&&(this._textBurstAge=-1,this.textBurstRing.visible=!1,this.textBurstFlash.visible=!1)}}_addCarGlow(){const e=_t(128);this._glowTex=e;const t=(a,r,o,u,c,h)=>{const n=new at({map:e,color:new P(u),transparent:!0,opacity:h,depthWrite:!1,depthTest:!0,blending:H,fog:!1}),l=new rt(n);return l.position.set(a,r,o),l.scale.setScalar(c),l.renderOrder=20,l.userData.baseOpacity=h,l.material.opacity=0,this.carRig.add(l),l},s=([a,r,o],...u)=>[1,-1].map(c=>t(a,r,o*c,...u)),i=this.model.meta.lights;this.headSprites=s(i?.front??[-2.48,.82,.64],"#ffdcae",.15,.38),this.tailSprites=s(i?.rear??[2.42,.93,.56],"#ff3547",.17,.52)}setPaint(e,t=!1){if(!e)return;const s=new P(e.body),i=new P(e.glow);if(!this.paintMaterials.length||t){this.paintTo.copy(s),this.paintFrom.copy(s),this.paintMix=1,this.accentTo.copy(i),this.accentFrom.copy(i),this.accent.copy(i);for(const a of this.paintMaterials)a.color.copy(s);this._applyAccent();return}this.paintFrom.copy(this.paintMaterials[0].color),this.paintTo.copy(s),this.accentFrom.copy(this.accent),this.accentTo.copy(i),this.paintMix=0}async warmUp(e=null){if(this._warmed)return;this._warmed=!0,e&&this.setPaint(e,!0);const t=this.carRig.visible,s=this.carRig.position.x;this.carRig.position.x=0,this.carRig.visible=!0;try{await this.renderer.compileAsync(this.scene,this.camera),this.renderer.render(this.scene,this.camera);const i=[],a=r=>{r&&r.visible===!1&&(i.push(r),r.visible=!0)};try{a(this.morph?.group),a(this.textMorph?.points),a(this.morphStar),a(this.heroGlow),a(this.snowBurst?.points),a(this.starShower?.points),a(this.textBurstRing),a(this.textBurstFlash);for(const r of this.meteors?.slots||[])a(r.sprite);for(const r of this.firework?.halos||[])a(r.sprite);this.renderer.render(this.scene,this.camera)}finally{for(const r of i)r.visible=!1}}finally{this.carRig.visible=t,this.carRig.position.x=s,this.renderer.clear()}}_applyAccent(){this.ground.material.uniforms.uAccent.value.copy(this.accent),this.sky.material.uniforms.uAccent.value.copy(this.accent)}enter({paint:e,delay:t=0}={}){e&&this.setPaint(e,!0),this.time=-t,this.started=!0,this.entering=!0,this.arrived=!1,this.inputReady=!1,this.allGrown=!1,this.autoQueue=[],this._nextAutoAt=1/0,this.userFireworks=0,this.autoFireworks=0,this.azVel=0,this.dragging=!1,this.pointers.clear(),this.dragState=null,this.trailAcc=0;const s=this.cssW/this.cssH;this.startX=this.reduced?-2:s<.75?-7.4:s<1.12?-7.8:-8.1,this.carRig.visible=t<=0,this.carRig.position.set(this.startX,this.carBaseY,0),this.carRig.rotation.set(0,Math.PI,0),this.wheelAngle=0,this._lastCarX=this.startX;for(const i of this.wheelPivots)i.rotation.z=0;this.forest.reset(),this.morphState="car",this.morphClock=0,this._forestDim=1,this._forestDimTarget=1,this._morphRigSaved=null,this._arrivalOrbit=null,this.morph.cancelPulse(),this.textMorph.cancelPulse(),this.morph&&(this.morph.snapToCar(),this.morph.hide()),this.morph?.setOpacity(1),this.textMorph?.hide(),this.textMorph&&(this.textMorph.material.uniforms.uOpacity.value=1),this.morphStarOpacity=0,this.morphStar.visible=!1,this.morphStar.material.opacity=0,this.heroGlowOpacity=0,this.heroGlow.visible=!1,this.heroGlow.material.opacity=0,this._camShot=null,this.viewTargetY=this.hero.targetY,this._snowLevel=1,this.snow.material.uniforms.uOpacity.value=.72,this.fgSnow.material.uniforms.uOpacity.value=.26,this.snowBurst.active=!1,this.snowBurst.points.visible=!1,this.starShower.active=!1,this.starShower.points.visible=!1,this._textBurstAge=-1,this.textBurstRing.visible=!1,this.textBurstFlash.visible=!1,this.meteors.nextSpawn=2.4,this.rig.az=this.intro.az,this.rig.el=this.intro.el,this.rig.radius=this.intro.radius,this.rig.azTarget=this.hero.az,this.rig.elTarget=this.hero.el,this.rig.radiusTarget=this.hero.radius,this.camera.fov=this.intro.fov,this.camera.updateProjectionMatrix(),this._updatePointScales(),this.ground.material.uniforms.uGlow.value=0,this.motes.material.uniforms.uOpacity.value=0;for(const i of[...this.headSprites,...this.tailSprites])i.material.opacity=0;this._lastTs=0,this._loop()}_celebrateTree(e){const t=e.h*1.04+.15,s=["#ffe4ad","#ffc675","#fff2d8"];for(let i=0;i<(this.reduced?6:18);i++){const a=this.rng()*zs,r=(this.rng()-.25)*Math.PI*.9,o=.5+this.rng()*1.1;this.sparks.emit({x:e.x+Math.cos(a)*.1,y:t,z:e.z+Math.sin(a)*.1,vx:Math.cos(a)*Math.cos(r)*o,vy:Math.abs(Math.sin(r))*o+.6,vz:Math.sin(a)*Math.cos(r)*o,color:s[i%3],size:.04+this.rng()*.035,life:.8+this.rng()*.6,gravity:.65,drag:1.1,kind:i%2})}this.callbacks.onTreeLit?.({index:e.index})}_loop(){this._raf||(this._lastTs=0,this._raf=requestAnimationFrame(this._frame))}pause(){this._raf&&cancelAnimationFrame(this._raf),this._raf=0}resume(){this.started&&(this._lastTs=0,this._loop())}_onVisibility=()=>{document.hidden?this.pause():this.started&&this.resume()};_frame(e){if(this._raf=0,!this.started)return;const t=this._lastTs?(e-this._lastTs)/1e3:1/60;this._lastTs=e;const s=z(t,1e-4,.05);this.update(s),this.renderer.render(this.scene,this.camera),this._firstFrame||(this._firstFrame=!0,this.callbacks.onFirstFrame?.()),this._fpsTime+=t,this._fpsFrames+=1,this._fpsTime>1.8&&(this.fps=this._fpsFrames/this._fpsTime,this._fpsTime=0,this._fpsFrames=0,this.fps<45&&this.quality>0&&this.time>this.entryDur+.45&&(this.quality-=1,this.quality===1?(this.dpr=Math.min(this.dpr,.95),this._applyRendererSize()):(this.dpr=Math.min(this.dpr,.8),this._applyRendererSize(),this.snow.points.visible=!1,this.fgSnow.points.visible=!1))),this._raf=requestAnimationFrame(this._frame)}update(e){this.time,this.time+=e;const t=this.time;if(t<0){this._applyCamera(t),this._renderAtmosphere(t);return}if(this.entering&&(this.carRig.visible=!0),this.entering){const i=pt(z(t/this.entryDur,0,1));this.rig.az=it(this.intro.az,this.hero.az,i),this.rig.el=it(this.intro.el,this.hero.el,i),this.rig.radius=it(this.intro.radius,this.hero.radius,i);const a=it(this.intro.fov,this.hero.fov,i);Math.abs(this.camera.fov-a)>.001&&(this.camera.fov=a,this.camera.updateProjectionMatrix(),this._updatePointScales());const r=pt(z((t-.16)/(this.entryDur*.9),0,1));this.carRig.position.x=it(this.startX,0,r);const o=z((t-this.entryDur*.9)/.55,0,1);this.carRig.rotation.z=this.reduced?0:-.01*Math.sin(o*Math.PI)*(1-o*.3),this.carRig.position.y=this.carBaseY+(this.reduced?0:.018*Math.sin(z(t/this.entryDur,0,1)*Math.PI));const u=nt(.22,.82,r);for(const c of this.headSprites)c.material.opacity=c.userData.baseOpacity*u;for(const c of this.tailSprites)c.material.opacity=c.userData.baseOpacity*u;this.ground.material.uniforms.uGlow.value=nt(this.entryDur*.58,this.entryDur+.75,t)*.95,this.motes.material.uniforms.uOpacity.value=nt(this.entryDur*.72,this.entryDur+1.8,t)*.95,!this.reduced&&t<this.entryDur&&this._emitEntryTrail(e,r),t>=this.entryDur*.97&&(this.arrived=!0,this.entering=!1,this.rig.az=z(this.rig.az,-Math.PI,Math.PI),this.camera.fov=this.hero.fov,this.camera.updateProjectionMatrix(),this._updatePointScales(),this.rig.azTarget=this.rig.az,this.rig.elTarget=this.rig.el,this.rig.radiusTarget=this.rig.radius,this._fpsTime=0,this._fpsFrames=0,this._startArrivalOrbit(),this.callbacks.onArrive?.()),!this.inputReady&&t>=this.entryDur*.92&&(this.inputReady=!0,this.callbacks.onInputReady?.())}else{if(this.dragging)this.rig.az=this.rig.azTarget,this.rig.el=this.rig.elTarget,this.rig.radius=this.rig.radiusTarget;else{if(Math.abs(this.azVel)>.004){const a=this.azVel*e;this.rig.az+=a,this.rig.azTarget+=a,this.azVel*=Math.exp(-e*3.8)}const i=1-Math.exp(-e*12);this.rig.az+=(this.rig.azTarget-this.rig.az)*i,this.rig.el+=(this.rig.elTarget-this.rig.el)*i,this.rig.radius+=(this.rig.radiusTarget-this.rig.radius)*i}if(this.reduced)this.carRig.rotation.z=0,this.carRig.position.y=this.carBaseY;else{const i=z((t-this.entryDur*.9)/.55,0,1);this.carRig.rotation.z=-.01*Math.sin(i*Math.PI)*(1-i*.3),this.carRig.position.y=this.carBaseY+.018*Math.sin(z(t/this.entryDur,0,1)*Math.PI)}this.ground.material.uniforms.uGlow.value=.95,this.motes.material.uniforms.uOpacity.value=.95;for(const i of this.headSprites)i.material.opacity=i.userData.baseOpacity;for(const i of this.tailSprites)i.material.opacity=i.userData.baseOpacity}const s=this.carRig.position.x-this._lastCarX;if(Math.abs(s)>1e-6){this.wheelAngle+=s/this.wheelRadius;for(const i of this.wheelPivots)i.rotation.z=this.wheelAngle}if(this._lastCarX=this.carRig.position.x,!this.inputReady&&t>=this.entryDur*.92&&(this.inputReady=!0,this.callbacks.onInputReady?.()),this.paintMix<1){this.paintMix=Math.min(1,this.paintMix+e/this.paintMixDur);const i=pt(this.paintMix);for(const a of this.paintMaterials)a.color.copy(this.paintFrom).lerp(this.paintTo,i);this.accent.copy(this.accentFrom).lerp(this.accentTo,i),this._applyAccent()}if(this._updateCameraShot(e),this._updateArrivalOrbit(e),this._applyCamera(t),this._renderAtmosphere(t),this.forest.update(t,this.treeStart,this.growDur,this.delayScale),!this.allGrown&&this.forest.isFullyGrown(t,this.treeStart,this.growDur,this.delayScale)&&(this.allGrown=!0,this.callbacks.onAllGrown?.()),this._updateMorph(e),!this.reduced&&this.allGrown&&this.morphState==="car"){if(!this.autoQueue.length&&this._nextAutoAt===1/0){const i=t,a=this.cssW/this.cssH<.75;this.autoQueue.push({at:i+.35,ndcX:a?-.25:.3},{at:i+.9,ndcX:a?.28:.58}),this._nextAutoAt=i+3.8+this.rng()*1.8}for(;this.autoQueue.length&&t>=this.autoQueue[0].at;){const i=this.autoQueue.shift();this.firework.launchAtNdcX(i.ndcX,{auto:!0})&&(this.autoFireworks+=1)}if(t>=this._nextAutoAt){const i=this.cssW/this.cssH<.75,a=i?-.35+this.rng()*.7:.04+this.rng()*.62;if(this.firework.launchAtNdcX(a,{auto:!0})&&(this.autoFireworks+=1),this.rng()<.4){const r=i?-.35+this.rng()*.7:.04+this.rng()*.62;this.autoQueue.push({at:t+.32,ndcX:r})}this._nextAutoAt=t+2.4+this.rng()*1.6}}this.sparks.update(e,t),this.firework.update(e,t)}_renderAtmosphere(e){this.sky.material.uniforms.uTime.value=e,this.stars.material.uniforms.uTime.value=e,this.stars.points.rotation.y=e*.002,this.ground.material.uniforms.uTime.value=e,this.snow.material.uniforms.uTime.value=e,this.fgSnow.material.uniforms.uTime.value=e,this.motes.material.uniforms.uTime.value=e,this.festiveDust.material.uniforms.uTime.value=e,this.ambientFlakes.material.uniforms.uTime.value=e,!this.entering&&this.arrived&&(this.sky.material.uniforms.uTime.value=e)}_applyCamera(e,t=!1){this._cameraTarget||(this._cameraTarget=new Y);const s=this._cameraTarget.set(0,this.viewTargetY,this.hero.targetZ),i=!this.reduced&&!this.entering&&!t?Math.sin(e*.21)*.016+Math.sin(e*.11)*.007:0,a=!this.reduced&&!this.entering&&!t?Math.sin(e*.18+1.3)*.008:0,r=!this.reduced&&!this.entering&&!t?Math.sin(e*.16)*.045:0,o=this.rig.az+i,u=z(this.rig.el+a,.025,1.15),c=Math.max(2,this.rig.radius+r),h=Math.cos(u);this.camera.position.set(s.x+c*h*Math.sin(o),s.y+c*Math.sin(u),s.z+c*h*Math.cos(o)),this.camera.lookAt(s.x,s.y,s.z)}_emitEntryTrail(e,t){this.trailAcc+=e*(this.reduced?16:42);const s=this.carRig.position.x-2.25;for(;this.trailAcc>=1;){this.trailAcc-=1;const a=(this.rng()>.5?1:-1)*(.55+this.rng()*.42),r=["#ffe0a0","#ffd08a","#fff2d6","#a9e9c5"][Math.floor(this.rng()*4)];this.sparks.emit({x:s+(this.rng()-.5)*.3,y:.15+this.rng()*.95,z:a,vx:-.9-this.rng()*1.4,vy:.15+this.rng()*.75,vz:(this.rng()-.5)*.5,color:r,size:.032+this.rng()*.045,life:.5+this.rng()*.8,gravity:.3,drag:1.2,kind:this.rng()<.55?1:0})}}_bindPointer(){const e=this.canvas;e.addEventListener("pointerdown",t=>this._onPointerDown(t)),e.addEventListener("pointermove",t=>this._onPointerMove(t)),e.addEventListener("pointerup",t=>this._onPointerUp(t)),e.addEventListener("pointercancel",t=>this._onPointerUp(t,!0)),e.addEventListener("wheel",t=>{if(!this.arrived||(t.preventDefault(),this._camShot))return;const s=z(t.deltaY,-120,120);this.rig.radiusTarget=z(this.rig.radiusTarget+s*.0085,this.hero.radius*.68,this.hero.radius*1.5)},{passive:!1}),e.addEventListener("keydown",t=>this._onKeyDown(t)),e.addEventListener("contextmenu",t=>t.preventDefault()),e.addEventListener("dragstart",t=>t.preventDefault())}_onPointerDown(e){if(this.inputReady&&!this._camShot&&!(e.pointerType==="mouse"&&e.button!==0)){try{this.canvas.setPointerCapture(e.pointerId)}catch{}this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{this.canvas.focus({preventScroll:!0})}catch{}if(this.pointers.size===1)this.dragging=!0,this.rig.azTarget=this.rig.az,this.rig.elTarget=this.rig.el,this.rig.radiusTarget=this.rig.radius,this.dragState={id:e.pointerId,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,lastT:performance.now(),moved:!1,vx:0,vy:0},this.azVel=0,this.canvas.classList.add("is-grabbing");else if(this.pointers.size===2){const t=[...this.pointers.values()];this.rig.azTarget=this.rig.az,this.rig.elTarget=this.rig.el,this.rig.radiusTarget=this.rig.radius,this.pinchStart={dist:Math.hypot(t[0].x-t[1].x,t[0].y-t[1].y),radius:this.rig.radiusTarget},this.dragState&&(this.dragState.moved=!0)}}}_onPointerMove(e){if(!this.pointers.has(e.pointerId))return;const t=this.pointers.get(e.pointerId),s=e.clientX-t.x,i=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,this.pointers.size===1&&this.dragState&&this.dragState.id===e.pointerId){const a=this.dragState,r=Math.hypot(e.clientX-a.startX,e.clientY-a.startY);if(!a.moved&&r>3){a.moved=!0,this.rig.azTarget-=(e.clientX-a.startX)*Qt,this.rig.elTarget=z(this.rig.elTarget+(e.clientY-a.startY)*$t,.03,.95);const o=performance.now(),u=Math.max(.008,(o-a.lastT)/1e3);a.vx=(e.clientX-a.startX)/u,a.vy=(e.clientY-a.startY)/u,a.lastT=o}else if(a.moved){this.rig.azTarget-=s*Qt,this.rig.elTarget=z(this.rig.elTarget+i*$t,.03,.95);const o=performance.now(),u=Math.max(.008,(o-a.lastT)/1e3);a.vx=s/u,a.vy=i/u,a.lastT=o}a.lastX=e.clientX,a.lastY=e.clientY}else if(this.pointers.size===2&&this.pinchStart){const a=[...this.pointers.values()],r=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(this.pinchStart.dist>10){const o=this.pinchStart.dist/Math.max(10,r);this.rig.radiusTarget=z(this.pinchStart.radius*o,this.hero.radius*.68,this.hero.radius*1.5)}}}_onPointerUp(e,t=!1){if(!this.pointers.has(e.pointerId))return;this.pointers.delete(e.pointerId);try{this.canvas.hasPointerCapture?.(e.pointerId)&&this.canvas.releasePointerCapture(e.pointerId)}catch{}const s=this.dragState;if(s&&s.id===e.pointerId){if(!s.moved&&!t)this.tryMorphClick(e.clientX,e.clientY)||this.triggerFirework(e.clientX,e.clientY);else if(!t){const i=performance.now()-s.lastT;this.azVel=i<100?z(-s.vx*.0014,-1.5,1.5):0}this.dragState=null,this.dragging=!1,this.canvas.classList.remove("is-grabbing")}if(this.pointers.size<2&&(this.pinchStart=null),this.pointers.size===1){const[i,a]=[...this.pointers.entries()][0];this.dragState={id:i,startX:a.x,startY:a.y,lastX:a.x,lastY:a.y,lastT:performance.now(),moved:!0,vx:0,vy:0},this.dragging=!0}}_onKeyDown(e){if(!this.arrived)return;const t=e.key;["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," ","Enter","+","=","-","_","r","R","Home"].includes(t)&&e.preventDefault(),t==="ArrowLeft"?this.rotate(-.13,0):t==="ArrowRight"?this.rotate(.13,0):t==="ArrowUp"?this.rotate(0,.055):t==="ArrowDown"?this.rotate(0,-.055):t==="+"||t==="="?this.zoom(-.8):t==="-"||t==="_"?this.zoom(.8):t===" "||t==="Enter"?this.triggerFirework(this.cssW*(.38+this.rng()*.24),this.cssH*.4):(t==="r"||t==="R"||t==="Home")&&this.resetView()}rotate(e,t){!this.arrived||this._camShot||(this.rig.azTarget+=e,this.rig.elTarget=z(this.rig.elTarget+t,.03,.95))}zoom(e){!this.arrived||this._camShot||(this.rig.radiusTarget=z(this.rig.radiusTarget+e,this.hero.radius*.68,this.hero.radius*1.5))}resetView(){this._camShot=null,this.viewTargetY=this.hero.targetY,this.rig.azTarget=this.hero.az,this.rig.elTarget=this.hero.el,this.rig.radiusTarget=this.hero.radius,this.azVel=0,this.callbacks.onViewReset?.()}triggerFirework(e,t=null){if(!this.inputReady)return!1;const s=this.canvas.getBoundingClientRect(),i=z((e-s.left)/s.width*2-1,-.97,.97),a=this.firework.launchAtNdcX(i,{auto:!1});return a&&(this.userFireworks+=1,this.callbacks.onUserFirework?.({ndcX:i})),t!==null&&this.triggerTreePulse(e,t),a}triggerTreePulse(e,t){if(!this._morphReady||!this.arrived||this.entering||this.morphState!=="tree"&&this.morphState!=="toText"&&this.morphState!=="text")return!1;const s=this.canvas.getBoundingClientRect();this._tmpNdc.set((e-s.left)/s.width*2-1,-((t-s.top)/s.height)*2+1),this._raycaster.setFromCamera(this._tmpNdc,this.camera),this.camera.getWorldDirection(this._pulseDir),this._pulseCenter.set(0,2.55,0),this._pulsePlane.setFromNormalAndCoplanarPoint(this._pulseDir,this._pulseCenter);const i=this._raycaster.ray.intersectPlane(this._pulsePlane,this._pulsePoint);if(!i)return!1;i.y=z(i.y,.7,5.5);const a=Math.hypot(i.x,i.z);return a>2.6&&(i.x*=2.6/a,i.z*=2.6/a),this.morph.triggerPulse(i),this.textMorph.triggerPulse(i),this.sparks.burst({x:i.x,y:i.y,z:i.z,count:this.reduced?6:24,colors:["#ffe4ad","#ffc675","#fff2d8"],speed:1.5,upBias:.8,life:.85,size:.036,gravity:.35,kind:1}),!0}tryMorphClick(e,t){if(!this._morphReady||!this.inputReady||!this.arrived||this.entering||this.morphState!=="car")return!1;const s=this.canvas.getBoundingClientRect();return this._tmpNdc.set((e-s.left)/s.width*2-1,-((t-s.top)/s.height)*2+1),this._raycaster.setFromCamera(this._tmpNdc,this.camera),!this._raycaster.ray.intersectsBox(this._carBox)||!this._raycaster.intersectObjects(this._carHitMeshes,!1).length?!1:this.startMorphToTree()}_onResize=()=>{this._refreshSize(!1)};_resetSizeForTest(e,t){this.cssW=e,this.cssH=t}getDebugState(){return{started:this.started,entering:this.entering,arrived:this.arrived,inputReady:this.inputReady,allGrown:this.allGrown,time:this.time,entryDur:this.entryDur,fps:Math.round(this.fps),dpr:this.dpr,userFireworks:this.userFireworks,autoFireworks:this.autoFireworks,rockets:this.firework.activeRockets,sparks:this.firework.sparkCount,fireworks:{...this.firework.stats},bursts:this.firework.stats.bursts,rig:{az:this.rig.az,el:this.rig.el,radius:this.rig.radius,azTarget:this.rig.azTarget,elTarget:this.rig.elTarget,radiusTarget:this.rig.radiusTarget},trees:this.forest.trees.map(e=>({index:e.index,lit:e.lit,progress:e.material.uniforms.uProgress.value})),camera:{x:this.camera.position.x,y:this.camera.position.y,z:this.camera.position.z,fov:this.camera.fov},renderer:this.renderer.info.render,calls:this.renderer.info.render.calls,tris:this.renderer.info.render.triangles,canvas:{w:this.cssW,h:this.cssH},quality:this.quality,postprocessing:!1,visibleTris:this.visibleTris,hiddenInterior:this.hiddenInterior,wheelAngle:this.wheelAngle,wheels:this.wheelPivots.length,carX:this.carRig.position.x,startX:this.startX,carVisible:this.carRig.visible,autoTour:{enabled:this.autoTourEnabled,orbit:this._arrivalOrbit?{t:this._arrivalOrbit.t,dur:this._arrivalOrbit.dur,sweep:this._arrivalOrbit.sweep}:null},morph:{state:this.morphState,progress:this.morph?.progress||0,active:!!this.morph?.active,count:this.morph?.count||0,visible:!!this.morph?.group.visible,grow:!!this.morph?.grow,helix:this.morph?.helix||0,text:{active:!!this.textMorph?.active,visible:!!this.textMorph?.points.visible,progress:this.textMorph?.progress||0,count:this.textMorph?.count||0},camShot:!!this._camShot,targetY:this.viewTargetY,pulse:{age:this.morph?.material.uniforms.uPulseAge.value||0,strength:this.morph?.material.uniforms.uPulseStrength.value||0,textStrength:this.textMorph?.material.uniforms.uPulseStrength.value||0}},starShower:{active:!!this.starShower?.active,count:this.starShower?.count||0}}}}export{ks as ChristmasStage};
