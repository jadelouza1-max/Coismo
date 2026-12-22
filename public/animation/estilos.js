// Troca de estilo por imagem, em WebGL. Serve para vídeo 3D, foto, modelo 3D e para o volume do Coisinho.
// É um tratamento visual do quadro: não redesenha a cena nem muda o que aparece nela.
export const ESTILOS_VIDEO = { original: 'Original', quadrinho: 'Desenho com contorno', reticula: 'Quadrinho com pontos', marca: 'Cores da COISMO' };
export const ESTILOS_3D = { original: 'Material original', desenho: 'Desenho 2D com contorno', massinha: 'Massinha', marca: 'Cores da COISMO' };
export const ESTILOS_COISINHO = { traco: 'Traço oficial', volume: 'Boneco 3D' };
const MODO = { quadrinho: 1, reticula: 2, marca: 3, contorno: 4, volume: 5 };
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 d;uniform int m;uniform float g;
const vec3 INK=vec3(.078,.082,.157);
float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec4 T(vec2 o){return texture2D(s,v+o*d);}
vec3 L(vec2 o){vec4 q=T(o);return q.a>0.?q.rgb/q.a:vec3(1.);}
float borda(){float e=0.;vec3 x=L(vec2(g,0.))-L(vec2(-g,0.)),y=L(vec2(0.,g))-L(vec2(0.,-g)),a=L(vec2(g,g))-L(vec2(-g,-g)),b=L(vec2(-g,g))-L(vec2(g,-g));e=length(x)+length(y)+.7*(length(a)+length(b));return e;}
vec3 calmo(){vec3 c=L(vec2(0.)),r=c;float w=1.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 u=vec2(cos(a),sin(a));for(int j=1;j<3;j++){vec3 q=L(u*g*float(j)*1.5);float k=exp(-dot(q-c,q-c)*26.);r+=q*k;w+=k;}}return r/w;}
vec3 degraus(vec3 c,float n){float y=l(c),z=(floor(y*n)+smoothstep(.35,.65,fract(y*n)))/n+.5/n*.6;c*=z/max(y,.02);float q=l(c);return clamp(mix(vec3(q),c,1.28),0.,1.);}
vec3 paleta(vec3 c){float y=l(c);vec3 k=y<.14?INK:y<.38?vec3(.071,.239,.886):y<.6?vec3(.992,.42,.125):y<.78?vec3(.996,.804,.275):vec3(.996,.925,.812);return k;}
void main(){vec4 o=T(vec2(0.));vec3 c=L(vec2(0.));if(m==5&&o.a<.004){gl_FragColor=vec4(0.);return;}
if(m==1){c=degraus(calmo(),5.);c=mix(c,INK,smoothstep(.42,.75,borda()));gl_FragColor=vec4(c*o.a,o.a);return;}
if(m==2){c=calmo();float y=l(c);vec2 f=v/d;f=mat2(.866,.5,-.5,.866)*f/(g*4.2);float r=length(fract(f)-.5);vec3 k=degraus(c,3.);k=mix(k,k*.52,(1.-smoothstep(.0,.08,r-(1.-y)*.56))*step(y,.86));k=mix(k,INK,smoothstep(.42,.75,borda()));gl_FragColor=vec4(k*o.a,o.a);return;}
if(m==3){c=paleta(calmo());c=mix(c,INK,smoothstep(.5,.85,borda()));gl_FragColor=vec4(c*o.a,o.a);return;}
if(m==4){if(o.a>.99){vec3 x=c-L(vec2(-g,0.)),y=c-L(vec2(0.,g));gl_FragColor=vec4(mix(c,INK,smoothstep(.5,.85,length(x)+length(y))),1.);return;}float a=o.a;for(int i=0;i<12;i++){float t=float(i)*.5236;a=max(a,T(vec2(cos(t),sin(t))*g*4.8).a);if(a>.99)break;}vec3 k=c;gl_FragColor=vec4(mix(INK*a,k*a,o.a),a);return;}
if(m==5){vec2 n=vec2(0.);float h=0.;for(int i=0;i<16;i++){float t=float(i)*.3927;vec2 u=vec2(cos(t),sin(t));for(int j=1;j<6;j++){float r=float(j)*g*5.;float q=T(u*r).a;n-=u*q/float(j);h+=q;}}
h/=80.;n/=7.;float z=sqrt(max(.04,1.-min(.96,dot(n,n)*1.7)));vec3 N=normalize(vec3(n*1.35,z));vec3 K=normalize(vec3(-.45,.7,.62));float D=max(0.,dot(N,K)),S=pow(max(0.,dot(reflect(-K,N),vec3(0.,0.,1.))),26.),R=pow(1.-N.z,2.2);
float tinta=1.-smoothstep(.12,.3,l(c));vec3 k=c*(.6+.52*D)+vec3(1.,.95,.86)*S*.42*(1.-tinta)+vec3(.35,.45,1.)*R*.22*(1.-tinta);gl_FragColor=vec4(clamp(k,0.,1.)*o.a,o.a);return;}
gl_FragColor=o;}`;
let G = null, falhou = false;
function abrir() {
  if (G || falhou) return G; const tela = document.createElement('canvas'), gl = tela.getContext('webgl', { premultipliedAlpha: true, alpha: true }); if (!gl) { falhou = true; return null; }
  const s = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(`Estilo: ${gl.getShaderInfoLog(o)}`); return o; }, p = gl.createProgram();
  gl.attachShader(p, s(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const u = (n) => gl.getUniformLocation(p, n); G = { tela, gl, d: u('d'), m: u('m'), g: u('g') }; tela.addEventListener('webglcontextlost', () => { G = null; }); return G;
}
export const temEstilos = () => !!abrir();
/** Devolve um canvas com o estilo aplicado. Vale até a próxima chamada: desenhe logo em seguida. */
export function estilizar(fonte, estilo, w, h) {
  const m = MODO[estilo], g = m && abrir(); if (!g) return fonte; const { gl, tela } = g; w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
  gl.viewport(0, 0, w, h); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte); gl.uniform2f(g.d, 1 / w, 1 / h); gl.uniform1i(g.m, m); gl.uniform1f(g.g, Math.max(1, Math.min(w, h) / (m === 5 ? 420 : 560))); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return tela;
}
