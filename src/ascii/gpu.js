export class GPUProcessor{
 constructor(){
  this.canvas=document.createElement('canvas');this.gl=this.canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  if(!this.gl)throw new Error('WebGL2 unavailable');const gl=this.gl;
  const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh)||'Shader compile failed');return sh};
  const vs=compile(gl.VERTEX_SHADER,`#version 300 es
  in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`);
  const fs=compile(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;in vec2 uv;out vec4 color;uniform sampler2D frame;uniform vec2 texel;uniform float sourceRatio;uniform float targetRatio;
  float lum(vec2 q){return dot(texture(frame,q).rgb,vec3(.299,.587,.114));}
  void main(){vec2 q=uv;if(sourceRatio>targetRatio){float f=targetRatio/sourceRatio;q.x=(uv.x-(1.-f)*.5)/f;}else{float f=sourceRatio/targetRatio;q.y=(uv.y-(1.-f)*.5)/f;}
   if(q.x<0.||q.x>1.||q.y<0.||q.y>1.){color=vec4(.02,.025,.035,0.);return;}
   vec3 rgb=texture(frame,q).rgb;
   float gx=-lum(q+texel*vec2(-1.,-1.))-2.*lum(q+texel*vec2(-1.,0.))-lum(q+texel*vec2(-1.,1.))+lum(q+texel*vec2(1.,-1.))+2.*lum(q+texel*vec2(1.,0.))+lum(q+texel*vec2(1.,1.));
   float gy=-lum(q+texel*vec2(-1.,-1.))-2.*lum(q+texel*vec2(0.,-1.))-lum(q+texel*vec2(1.,-1.))+lum(q+texel*vec2(-1.,1.))+2.*lum(q+texel*vec2(0.,1.))+lum(q+texel*vec2(1.,1.));
   color=vec4(rgb,clamp(length(vec2(gx,gy))*1.4,0.,1.));}`);
  this.program=gl.createProgram();gl.attachShader(this.program,vs);gl.attachShader(this.program,fs);gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program)||'GPU link failed');
  gl.useProgram(this.program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(this.program,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.data=null;
 }
 process(video,width,height){
  const gl=this.gl;this.canvas.width=width;this.canvas.height=height;gl.viewport(0,0,width,height);gl.useProgram(this.program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
  gl.uniform1i(gl.getUniformLocation(this.program,'frame'),0);gl.uniform2f(gl.getUniformLocation(this.program,'texel'),1/video.videoWidth,1/video.videoHeight);gl.uniform1f(gl.getUniformLocation(this.program,'sourceRatio'),video.videoWidth/video.videoHeight);gl.uniform1f(gl.getUniformLocation(this.program,'targetRatio'),width/height);gl.drawArrays(gl.TRIANGLES,0,6);
  const raw=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,raw);if(!this.data||this.data.length!==raw.length)this.data=new Uint8ClampedArray(raw.length);const stride=width*4;for(let y=0;y<height;y++)this.data.set(raw.subarray((height-1-y)*stride,(height-y)*stride),y*stride);return this.data;
 }
}
