// The engine core: WebGL2, one flat-shade program, static meshes. Patterned on the
// daggerfall-js-source Renderer (program/uniform layout, mesh upload discipline) with its
// texture pipeline deliberately dropped — Rhombie Road is vertex-colored flat shading, so the
// entire material system is three vec3 attributes and a sun.
//
// Lighting: directional sun + ambient. Fog: exponential by camera distance, and the clear
// color IS the fog color, which is what makes the world edge read as haze instead of a cliff.

const VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
flat out vec3 vNormal;
flat out vec3 vColor;
out vec3 vWorld;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
  gl_Position = uProj * uView * w;
}`;

const FS = `#version 300 es
precision highp float;
flat in vec3 vNormal;
flat in vec3 vColor;
in vec3 vWorld;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uAmbient;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform vec3 uCamPos;
out vec4 outColor;
void main() {
  float diff = max(dot(normalize(vNormal), -uSunDir), 0.0);
  vec3 lit = vColor * (uAmbient + uSunColor * diff);
  float dist = length(vWorld - uCamPos);
  float fog = clamp(1.0 - exp(-uFogDensity * dist), 0.0, 1.0);
  outColor = vec4(mix(lit, uFogColor, fog), 1.0);
}`;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) throw new Error('WebGL2 required');

  const program = buildProgram(gl, VS, FS);
  const U = {};
  for (const name of [
    'uProj',
    'uView',
    'uModel',
    'uSunDir',
    'uSunColor',
    'uAmbient',
    'uFogColor',
    'uFogDensity',
    'uCamPos',
  ]) {
    U[name] = gl.getUniformLocation(program, name);
  }

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);

  function uploadMesh(data) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffers = [];
    const attribs = [data.positions, data.normals, data.colors];
    for (let i = 0; i < 3; i++) {
      const buf = gl.createBuffer();
      buffers.push(buf);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, attribs[i], gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
    }
    gl.bindVertexArray(null);
    return { vao, buffers, count: data.count };
  }

  function deleteMesh(mesh) {
    if (!mesh) return;
    for (const b of mesh.buffers) gl.deleteBuffer(b);
    gl.deleteVertexArray(mesh.vao);
  }

  const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

  function beginFrame(proj, view, opts) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(opts.fogColor[0], opts.fogColor[1], opts.fogColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniformMatrix4fv(U.uProj, false, proj);
    gl.uniformMatrix4fv(U.uView, false, view);
    gl.uniformMatrix4fv(U.uModel, false, IDENTITY);
    gl.uniform3fv(U.uSunDir, opts.sunDir);
    gl.uniform3fv(U.uSunColor, opts.sunColor);
    gl.uniform1f(U.uAmbient, opts.ambient);
    gl.uniform3fv(U.uFogColor, opts.fogColor);
    gl.uniform1f(U.uFogDensity, opts.fogDensity);
    gl.uniform3fv(U.uCamPos, opts.camPos);
  }

  function draw(mesh, model) {
    if (model) gl.uniformMatrix4fv(U.uModel, false, model);
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    gl.bindVertexArray(null);
    if (model) gl.uniformMatrix4fv(U.uModel, false, IDENTITY);
  }

  return { gl, uploadMesh, deleteMesh, beginFrame, draw };
}

function buildProgram(gl, vsSrc, fsSrc) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(`shader compile: ${gl.getShaderInfoLog(sh)}`);
    }
    return sh;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`program link: ${gl.getProgramInfoLog(prog)}`);
  }
  return prog;
}
