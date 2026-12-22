import * as T from 'three'

export function seeded(seed:number){
  let n=(seed+571)*32423
  return ()=> (n=Math.imul(n,1664525)+1013904223>>>0)/4294967296
}

// Tileable pigment wash. Each channel has a different brush size.
function paper(){
  const rand=seeded(413)
  const size=512,data=new Uint8Array(size*size*4)
  for(const [channel,scale] of [8,45,256,512].entries()){
    const grid=Float32Array.from({length:scale*scale},()=>rand()*255)
    const at=(x:number,y:number)=>grid[(y%scale)*scale+x%scale]
    for(let i=0;i<size*size;i++){
      const u=i%size*scale/size,v=Math.floor(i/size)*scale/size
      const x=Math.floor(u),y=Math.floor(v)
      data[4*i+channel]=T.MathUtils.lerp(
        T.MathUtils.lerp(at(x,y),at(x+1,y),u-x),
        T.MathUtils.lerp(at(x,y+1),at(x+1,y+1),u-x),v-y)
    }
  }
  const tex=new T.DataTexture(data,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}
export const pigment=paper()
const washes={
  soil:`
    vec2 p=brushUV.xy;
    vec4 n=texture2D(pigment,p*vec2(.25,.19));
    vec4 grain=texture2D(pigment,p*vec2(.72,.93));
    float d=abs(p.x)+.24*(n.r-.5)+.2*(n.g-.5)+.12*(n.b-.5);
    float grass=smoothstep(1.51,2.42,d+.32*(grain.g-.5)+.12*sin(p.y*1.6));
    float wear=smoothstep(.0,.62,abs(d-.88));
    vec3 trail=mix(vec3(.60,.475,.335),vec3(.37,.273,.19),wear*.7+.24*n.r);
    vec3 moss=mix(vec3(.115,.175,.077),vec3(.38,.395,.153),n.r*.72+n.g*.28);
    float flecks=smoothstep(.72,.86,grain.g)*(.45+n.b);
    diffuseColor.rgb*=mix(trail,moss,grass)*
      (.69+.26*n.r+.17*n.g+.25*n.b+.16*grain.a-.24*flecks);
  `,
  bark:`
    vec4 n=texture2D(pigment,brushUV.xy*vec2(1.15,.42));
    float splits=smoothstep(.67,.83,n.g+.15*n.b);
    diffuseColor.rgb*=.68+.42*n.r+.21*n.b+.17*n.a-.37*splits;
  `,
  coat:`
    vec4 n=texture2D(pigment,brushUV.xy*vec2(3.,.6));
    diffuseColor.rgb*=.84+.18*n.g+.12*n.b+.055*n.a;
  `,
  leaf:''
}
export function paint(kind:keyof typeof washes, params:T.MeshLambertMaterialParameters={}){
  const mat=new T.MeshLambertMaterial(params)
  mat.customProgramCacheKey=()=>kind
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pigment={value:pigment}
    shader.vertexShader='varying vec2 brushUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbrushUV = '+(kind==='coat'?'position.xy':'uv')+';')
    const lighting=T.ShaderChunk.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL',
      `float band=.12*smoothstep(.0,.09,dotNL)+.36*smoothstep(.22,.33,dotNL)+.39*smoothstep(.61,.72,dotNL);
       vec3 irradiance = mix(dotNL,band,.69)`)
    shader.fragmentShader='uniform sampler2D pigment; varying vec2 brushUV;\n'+shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',lighting)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+washes[kind])
  }
  return mat
}

// One-sided depth breaks keep the ink inside the nearer silhouette.
export function illustration(renderer:T.WebGLRenderer){
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:2})
  const pixel=new T.Vector2()
  const pass=new T.ShaderMaterial({
    uniforms:{frame:{value:target.texture},depthMap:{value:target.depthTexture},
      pixel:{value:pixel},paper:{value:pigment}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;
    uniform sampler2D frame,depthMap,paper;
    uniform vec2 pixel;
    float distanceAt(vec2 uv){
      return .025/(1.-texture2D(depthMap,uv).r*(1.-.025/130.));
    }
    void main(){
      float z=distanceAt(v);
      vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
      float x=max(distanceAt(v+dx),distanceAt(v-dx));
      float y=max(distanceAt(v+dy),distanceAt(v-dy));
      float edge=smoothstep(.019,.135,max(x,y)/z-1.);
      float fade=1.-smoothstep(3.,26.,z);
      vec3 color=texture2D(frame,v).rgb;
      float grain=texture2D(paper,gl_FragCoord.xy/512.).a-.5;
      color=mix(color,vec3(.011,.009,.012),edge*fade*mix(.27,.96,1.-smoothstep(1.6,4.,z)));
      gl_FragColor=vec4(color*(1.+grain*.074),1.);
      #include <colorspace_fragment>
    }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),pass)
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  return (scene:T.Scene,camera:T.Camera)=>{
    renderer.getDrawingBufferSize(pixel)
    target.setSize(pixel.x,pixel.y)
    pixel.set(1/pixel.x,1/pixel.y)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(quad,lens)
  }
}

