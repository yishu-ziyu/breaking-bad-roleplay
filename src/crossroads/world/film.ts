import * as T from 'three'
import type { LightCue } from './direction.ts'

// SUNSET SKY. The distant ridge is evaluated on the sky dome so it follows
// camera parallax and the sodium glow remains behind buildings and power lines.
const grain=`
  float hash21(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise2(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash21(i), hash21(i+vec2(1.,0.)), f.x),
               mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
  }
  float cloud(vec2 p) {
    mat2 r=mat2(.781,.625,-.625,.781);
    float n=.52*noise2(p);
    p=r*p*2.11;
    n+=.245*noise2(p);
    p=r*p*2.14;
    n+=.135*noise2(p);
    p=r*p*2.15;
    n+=.062*noise2(p);
    return n;
  }
`
export function desertSky() {
  const uniforms={
    aspect:{value:1}, daylight:{value:1}, gold:{value:0}, elevation:{value:0},
    dim:{value:new T.Vector2(820,600)},hour:{value:0}, twist:{value:0},
  }
  const geo=new T.SphereGeometry(145,32,20)
  const mat=new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction = position;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float daylight, gold, elevation, hour, aspect,twist;
      uniform vec2 dim;
      varying vec3 direction;
      ${grain}
      void main() {
        vec3 ray=normalize(direction);
        vec2 st=gl_FragCoord.xy/dim;
        vec2 uv=(st-vec2(.5))*vec2(aspect,1.);
        vec2 sunXY=vec2(.1+twist,.19+.41*max(0.,elevation));
        float r=length(uv-sunXY);
        float angle=atan(ray.x,ray.z);
        // The sampled sky never spans the whole horizon. Unwrap opposite
        // the camera to avoid a visible line down the north-facing sky.
        vec3 forward=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
        float centerAngle=atan(forward.x,forward.z);
        angle = centerAngle+atan(sin(angle-centerAngle),cos(angle-centerAngle));
        float sunDisc=1.-smoothstep(.064,.066,r);
        float over=smoothstep(-.04,.49,ray.y);
        vec3 high=mix(vec3(.012,.019,.046),mix(vec3(.16,.48,.66),vec3(.28,.35,.41),gold),daylight);
        vec3 low=mix(vec3(.076,.055,.067),mix(vec3(1.25,1.10,.78),vec3(1.7,.71,.26),gold),daylight);
        vec3 rgb=mix(low,high,pow(over,.72));
        vec2 point=vec2(angle*4.4+hour*.006,ray.y*20.1);
        float n=cloud(point+cloud(point*.81)*.8);
        float mist=smoothstep(.491,.69,n)*smoothstep(.04,.21,ray.y);
        vec3 cloudCol=mix(vec3(.09,.065,.061),mix(vec3(1.09,.99,.88),vec3(1.,.63,.42),gold),daylight);
        rgb=mix(rgb,cloudCol,mist*.57);
        rgb+=daylight*(vec3(1.25,.59,.19)*(.04/(r+.012))+sunDisc*vec3(4.,3.7,2.53));
        float stars=smoothstep(.9986,.99995,hash21(floor(st*dim*.7)));
        rgb+=stars*(1.-daylight)*.62;
        for(int i=0;i<3;i++){
          float j=float(i);
          float d=angle*12.+j*37.;
          float ridges=(.174-.033*j)*(.3+.67*cloud(vec2(d*.61,j*33.)))+.017*noise2(vec2(d*5.,j*28.));
          ridges+=.010*noise2(vec2(d*12.,j*5.));
          float mask=1.-smoothstep(ridges-.003,ridges,ray.y);
          vec3 terra=mix(vec3(.016,.014,.021),mix(vec3(.41,.31,.27),vec3(.66,.30,.168),gold),daylight);
          rgb=mix(rgb,mix(low,terra,.34+.195*j), mask);
        }
        gl_FragColor=vec4(rgb,1.);
      }
    `,
  })
  const sky=new T.Mesh(geo,mat)
  sky.renderOrder=-9
  sky.frustumCulled=false
  function light(c:T.PerspectiveCamera,w:number,h:number,t:number,lum:LightCue,az:number){
    sky.position.copy(c.position)
    uniforms.dim.value.set(w,h)
    uniforms.aspect.value=w/h
    uniforms.hour.value=t
    uniforms.daylight.value=lum.daylight
    uniforms.gold.value=lum.gold
    uniforms.elevation.value=lum.sun
    uniforms.twist.value=az
  }
  return {sky,light,dispose(){geo.dispose();mat.dispose()}}
}

export function movieScreen(software:boolean) {
  const uniforms={
    worldTex:{value:null as T.Texture|null}, actorTex:{value:null as T.Texture|null},
    tick:{value:0}, aspect:{value:1}, softness:{value:0}, night:{value:0}, gold:{value:0},
    dissolve:{value:1},  
  }
  const mat=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main() {gl_Position=vec4(position.xy,0.,1.); st=uv;}
    `,
    fragmentShader:`
      uniform sampler2D worldTex,actorTex;
      uniform float tick,aspect,softness,night,gold,dissolve;
      varying vec2 st;
      ${grain}
      vec3 compress(vec3 c){
        // Shoulder: preserve skin midtones, roll bright desert highlights toward cream.
        c=max(c,vec3(0.));
        vec3 d=max(c-.50,vec3(0.));
        return min(c,vec3(.50))+d/(1.+d*1.78);
      }
      const int samples=${software?7:20};
      void main(){
        vec2 v=(st-.5)*vec2(aspect,1.);
        vec2 axis=vec2(1./aspect,1.);
        vec3 total=vec3(0.);
        vec3 weights=vec3(0.);
        float noise=hash21(gl_FragCoord.xy+floor(tick*18.)*.271);
        float r=softness*(1.+.42*length(st-.5));
        // Golden-angle aperture samples. The skyline is at a finite focus
        // distance. Specular lights form small lens-shaped highlights.
        vec2 u=vec2(1.,0.);
        const mat2 spin=mat2(-.73737,-.67549,.67549,-.73737);
        for(int i=0;i<samples;i++){
          u=spin*u;
          vec3 color=texture2D(worldTex,st+axis*u*r*sqrt(float(i)/float(samples))).rgb;
          vec3 k=vec3(.76)+color*color*.58;
          total+=color*k;
          weights+=k;
        }
        vec3 bg=total/max(weights,vec3(.001));
        bg=bg*(.86-.22*night);
        vec4 fg=texture2D(actorTex,st);
        vec3 rgb=bg*(1.-fg.a*dissolve)+fg.rgb*dissolve;
        // Keep a separate pool of cool detail in the deepest shadows.
        float l=dot(rgb,vec3(.26,.61,.13));
        vec3 black=mix(vec3(.008,.009,.008),vec3(.004,.011,.015),night);
        rgb=mix(vec3(l),rgb,1.035);
        rgb*=mix(vec3(1.025,.998,.919),vec3(.89,.94,1.08),night);
        rgb+=gold*vec3(1.,.43,.117)*.065*exp(-6.*length(v-vec2(.01,.31)))*(1.-fg.a*.52);
        float corners=dot(st-.5,st-.5);
        rgb*=1.-.83*corners;
        rgb*=mix(.47,1.,smoothstep(.0,.72,st.y));
        rgb=compress(rgb*1.035);
        rgb=pow(max(vec3(0.),rgb),vec3(1.077))+black*.83;
        rgb+=((noise-.5)*.052)*(sqrt(rgb)+.105);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const geo=new T.PlaneGeometry(2,2)
  const frame=new T.Scene()
  frame.add(new T.Mesh(geo,mat))
  return {
    uniforms,
    show(renderer:T.WebGLRenderer,location:T.WebGLRenderTarget,actors:T.WebGLRenderTarget,light:LightCue,seconds:number,alpha:number,blur:number) {
      uniforms.worldTex.value=location.texture
      uniforms.actorTex.value=actors.texture
      uniforms.tick.value=seconds
      uniforms.aspect.value=actors.width/actors.height
      uniforms.softness.value=blur
      uniforms.night.value=light.night
      uniforms.gold.value=light.gold
      uniforms.dissolve.value=alpha
      renderer.setRenderTarget(null)
      renderer.render(frame,camera)
    },
    dispose(){geo.dispose();mat.dispose()},
  }
}
