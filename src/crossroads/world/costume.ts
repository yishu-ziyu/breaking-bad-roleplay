import * as T from 'three'
import { mouthLine } from './gesturesFace.ts'
import type { Group } from './rig.ts'

const cloth = [
  '#ab3321',
  '#304c66',
  '#24685c',
  '#dfd6bf',
  '#d39031',
  '#355e78',
  '#b78959',
  '#44434a',
  '#943629',
  '#556147',
  '#274456',
  '#363540',
]
const tone = [
  '#ffede6',
  '#ecc6b2',
  '#fff6f2',
  '#fff1e2',
  '#fff5ec',
  '#fff5ec',
  '#fce7da',
  '#ffece2',
  '#e9d1bf',
  '#ead5c4',
  '#f8e6d7',
  '#eddbc7',
]
const hair = [
  '#231515',
  '#2b211e',
  '#2e201d',
  '#362217',
  '#201716',
  '#231918',
  '#68391f',
  '#8e877a',
  '#623222',
  '#42312d',
  '#8c8479',
  '#24191b',
]

const common = `
  varying vec3 outfitPos;
  uniform vec3 weave, locks, pupil;
  uniform float look;
  uniform vec2 seam;
  float fleck(vec2 st) {
    vec3 p3=fract(st.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float mask(float d,float r,float a) {return 1.-smoothstep(r-a,r+a,d);}
  float stripe(float x,float w){return mask(abs(fract(x)-.5),w,fwidth(x)*.55+.002);}
`
const outfit = `
  float h=outfitPos.y/pupil.y;
  float top=smoothstep(.563,.567,h);
  vec3 q=outfitPos/pupil.y;
  vec2 sew=vec2(q.x+.085*q.z,q.y+.04*q.z);
  float field=fleck(floor(sew*915.));
  float soil=mask(h,.60,.14);
  float thread=stripe((sew.x+sew.y)*171.,.19);
  float dying=.935+.08*field+.06*thread;
  float lum=dot(diffuseColor.rgb, vec3(.24,.65,.11));
  vec3 woven=weave*min(2.3,(lum+.020)*4.1);
  if(look==5.) {top=0.; diffuseColor.rgb*=.88;}
  if(look==7. || look==11.) top*=.07;
  if(look==11.) {
    // The two formal coats share a UV sheet. Re-dye only this tie panel
    // and add a fine pick-stitch to its twill.
    float tie=mask(abs(vMapUv.x-.389),.034,.003)*mask(abs(vMapUv.y-.883),.068,.004);
    tie*=mask(abs(q.x),.016,.003)*mask(h,.882,.005)*mask(lum,.29,.14)*smoothstep(.016,.03,q.z);
    float silk=(.64+lum)*.38;
    float pattern=stripe(vMapUv.x*62.+vMapUv.y*92.,.112);
    vec3 shade=mix(vec3(.42,.055,.031),vec3(.84,.39,.18),pattern*.73);
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.77,.83,.91),shade*silk,tie);
  }
  if(look==2. || look==4. || look==8. || look==3.) {
    float angle=look==4.?1.:-1.;
    float rail=1.-smoothstep(.106,.111,abs(sew.x));
    woven=weave*(.85+field*.12+.035*sin(q.x*129.+q.z*97.));
    woven*=1.-.18*smoothstep(.84,.88,h);
    if(look==4.) {
      float r=mask(abs(h-.796),.016,.001);
      float trim=mask(abs(h-.796),.009,.001);
      woven=mix(woven,vec3(.24,.063,.024),r*.88);
      woven=mix(woven,vec3(.97,.73,.35),trim*.81);
    } else if(look==2.) {
      float printInk=stripe((sew.x+.048)*9.7+angle*sew.y*16.,.11)*stripe(sew.y*47.,.18);
      woven=mix(woven,vec3(.37,.61,.5),printInk*.4);
    } else if(look==8.) {
      float band=mask(abs(h-.817),.003,.00025)+mask(abs(h-.804),.002,.0004);
      woven=mix(woven,vec3(.83,.58,.27),band*(1.-rail)*.88);
    }
    float crease=abs(h-.703-.051*sin(q.x*21.)-.12*q.z);
    woven*=1.-.13*mask(crease,.014,.015);
    float stitch=mask(abs(abs(sew.x)-.084),.003,.001)*smoothstep(.836,.864,h);
    woven*=1.-.14*stitch;
    if(look==3.) {
      // A slightly worn, two-ink shirt print carried over from the cap.
      vec2 label=(q.xy-vec2(.056,.794))*vec2(1.,1.12);
      float ink=step(.13,field)*smoothstep(.009,.036,q.z);
      float disc=mask(length(label),.022,.0008);
      float arch=mask(length(label),.019,.0006);
      float paint=mask(abs(label.y+.005),.007,.00055);
      float rays=mask(abs(fract((label.x+.27*label.y)*139.)-.5),.21,.035);
      woven=mix(woven,vec3(.033,.107,.091),disc*ink);
      woven=mix(woven,vec3(.71,.26,.07),ink*arch*(1.-paint));
      woven=mix(woven,vec3(.95,.84,.66),ink*arch*paint*rays);
    }
  } else if(look==1.) {
    float join=max(stripe(sew.x*28.,.024),stripe(sew.y*28.,.024));
    woven=mix(woven,vec3(.36,.47,.47),join*.26);
  } else if(look==6.) {
    woven=mix(woven,weave,.68);
  } else if (look==10.) {
    woven=weave*(1.+.44*stripe((sew.x-sew.y)*34.,.17));
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,woven*dying,top);
  if(!gl_FrontFacing)diffuseColor.rgb*=.31;
  diffuseColor.rgb*=1.-.047*soil;
`
const skin = `
  vec3 q=(outfitPos-vec3(0.,pupil.y,pupil.z))*1000.;
  float x=abs(q.x);
  vec2 uv=q.xy+.42*q.z;
  float grain=fleck(floor(uv*1.86));
  float brush=fleck(floor(uv*.72));
  float n=dot(diffuseColor.rgb,vec3(.21,.71,.08));
  diffuseColor.rgb=mix(vec3(n),diffuseColor.rgb,.92);
  float front=smoothstep(-57.,-22.,q.z);
  float eyeShade=mask(length((vec2(x,q.y)-vec2(31.,1.))*vec2(.72,1.)),14.,8.)*front;
  float blush=mask(length((vec2(x,q.y)-vec2(41.,-28.))*vec2(.96,1.38)),20.,15.)*front;
  float cheek=mask(length((vec2(x,q.y)-vec2(44.,-19.))*vec2(1.,1.5)),14.,7.)*front;
  diffuseColor.rgb*=vec3(1.04,.91,.86)*blush+(1.-blush);
  diffuseColor.rgb*=1.+cheek*.071;
  diffuseColor.rgb*=1.-eyeShade*.235;
  float opening=mask(length(vec2(x/39.,(q.y+seam.x)/29.)),1.,.23);
  float innerLip=opening*mask(q.z,seam.y-5.,3.25)*step(.74,vMapUv.x)*step(vMapUv.y,.19);
  float lipTone=mask(length(vec2(x/23.,(q.y+seam.x)/9.6)),1.,.28)*smoothstep(seam.y,seam.y+5.,q.z);
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.01,.75,.74),lipTone*.63);
  float age=look==7.||look==10.||look==9.?1.:.33;
  float pores=(grain-.5)*(.09+.11*age)+(brush-.5)*(.052+.09*age);
  float freckles=step(.961,brush)*blush*(look==8.||look==6.||look==0.? .34:.112);
  float mole=look==0.? mask(distance(uv,vec2(41.,-21.)),1.,.34)*.64:0.;
  diffuseColor.rgb*=1.+pores-freckles-mole;
  if(look==9. || look==1. || look==5. || look==3.) {
    float level=-94.+.45*x+.0019*x*x;
    float jaw=mask(q.y,level+brush*6.,13.)*mask(-q.y,129.-.32*x,14.);
    float sideburn=smoothstep(54.,64.,x)*mask(q.y,4.,15.)*mask(q.z,-10.,16.);
    float above=mask(abs(q.y+62.+.4*x),4.+.06*x,3.)*mask(x,26.,6.)*smoothstep(2.,7.,x);
    above*=smoothstep(23.,30.,q.z);
    float strength=look==9.?1.:look==1.?.28:look==5.?.58:.18;
    if(look==9.) {
      above=mask(abs(q.y+63.7+.39*x+grain*1.2),4.1+.085*x,3.07)*mask(x,26.,8.);
      above*=smoothstep(18.,26.,q.z)*(.37+.52*smoothstep(1.,6.,x));
      jaw=max(jaw,mask(abs(q.y+92.),7.,6.)*mask(x,12.,4.));
    }
    float stubble=clamp(max(max(sideburn,jaw),above)*smoothstep(-45.,-18.,q.z)*strength,0.,1.);
    float fuzz=mix(look==9.?.85:.73,1.,grain);
    diffuseColor.rgb=mix(diffuseColor.rgb,locks*(grain*.69+brush*.68+.47),stubble*fuzz);
  }
`
const eyes = `
  vec2 center=mix(vec2(.295,.294),vec2(.705,.705),step(.5,vMapUv.x));
  vec2 iris=(vMapUv-center)*vec2(mix(1.,-1.,step(.5,vMapUv.x)),1.);
  float lit=mask(length(iris),.112,.008);
  float lightness=dot(diffuseColor.rgb,vec3(.22,.69,.09));
  vec3 irisTint=(look==3.||look==6.)?vec3(.45,.65,.72):vec3(1.23,.91,.67);
  float lens=mask(length(iris),.038,.013);
  vec3 irisShade=mix(diffuseColor.rgb,lightness*irisTint,.58)*(1.-.48*lens);
  if(look==5. || look==2.)irisShade*=vec3(.60,.49,.42);
  diffuseColor.rgb=mix(diffuseColor.rgb,irisShade,lit);
  diffuseColor.rgb*=.61+.39*(1.-smoothstep(-.054,.088,iris.y));
  float reflection=mask(length((iris-vec2(-.043,.042))*vec2(.85,1.4)),.015,.005);
  reflection+=.72*mask(length(iris-vec2(-.017,.047)),.006,.003);
  reflection+=.32*mask(length(iris-vec2(.033,-.046)),.008,.002);
`
const fiber = `
  float y=outfitPos.y-pupil.y;
  float lum=dot(diffuseColor.rgb,vec3(.28,.59,.13));
  float strand=fleck(floor(vMapUv*vec2(540.,38.)));
  float variation=.78+strand*.27+smoothstep(-.1,.04,y)*.15;
  float curl=smoothstep(.02,.14,y);
  float gloss=.086*sin((vMapUv.x+.045*curl)*1190. + 7.*sin(vMapUv.y*12.+look));
  float sweep=.19*sin((vMapUv.x+.024*curl)*136. + 3.*sin(vMapUv.y*9.+look));
  float alive=1.+(gloss+sweep)*mask(fwidth(vMapUv.x),.006,.002);
  diffuseColor.rgb=locks*alive*variation*(.68+min(3.7,4.9*lum))+lum*.086;
`
export function fabric(slot: number, g: Group, map: (name: string) => T.Texture, center: T.Vector3) {
  const isHair = g.kind === 'hair',
    isEye = g.kind === 'eyes',
    isSkin = g.kind === 'skin'
  const strand = isHair || g.kind === 'brows' || g.kind === 'lashes'
  const color = isSkin ? tone[slot] : g.kind === 'teeth' ? '#948178' : isEye ? '#fff5ed' : '#ffffff'
  const mat = new T.MeshStandardMaterial({
    color,
    map: g.map ? map(g.map) : null,
    vertexColors: true,
    roughness: isEye ? 0.24 : isSkin ? 0.69 : isHair ? 0.77 : 0.86,
    metalness: 0,
    side: strand || g.kind === 'outfit' ? T.DoubleSide : T.FrontSide,
    alphaTest:
      g.kind === 'brows' ? 0.29 : isHair ? (slot === 2 || slot === 5 ? 0.054 : 0.21) : isEye ? 0.24 : 0,
  })
  if (g.kind === 'lashes' || (isHair && (slot === 2 || slot === 5))) mat.visible = false
  mat.name = g.kind
  mat.customProgramCacheKey = () => 'dusk-v3-' + g.kind
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 outfitPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n outfitPos = position;',
      )
    shader.uniforms.weave = { value: new T.Color(cloth[slot]) }
    shader.uniforms.locks = { value: new T.Color(hair[slot]) }
    shader.uniforms.pupil = { value: center }
    shader.uniforms.look = { value: slot }
    shader.uniforms.seam = { value: mouthLine(slot) }
    const rgb = g.kind === 'outfit' ? outfit : isSkin ? skin : strand ? fiber : isEye ? eyes : ''
    let special = ''
    if (g.kind === 'teeth')
      special =
        'outgoingLight*=.083+.77*mask(abs(outfitPos.x),.014,.009)*smoothstep(-.009,.006,outfitPos.z-pupil.z);'
    if (isEye) special = 'outgoingLight+=vec3(1.,.965,.92)*reflection*.67+diffuseColor.rgb*.043;'
    if (isSkin)
      special =
        'outgoingLight+=vec3(.24,.069,.025)*diffuseColor.rgb*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.3);if(look==2.||look==5.)outgoingLight+=diffuseColor.rgb*.138;outgoingLight=mix(outgoingLight,vec3(.017,.0045,.004),innerLip);'
    if (isHair)
      special =
        'outgoingLight+=vec3(.043,.022,.013)*strand*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.1); if(!gl_FrontFacing) outgoingLight*=.28;'
    shader.fragmentShader =
      common +
      shader.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + rgb)
        .replace('#include <opaque_fragment>', special + '\n#include <opaque_fragment>')
  }
  return mat
}
