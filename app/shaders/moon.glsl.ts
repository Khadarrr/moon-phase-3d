// shaders/moon.glsl.ts

export const moonVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = mvPosition.xyz;

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const moonFragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec3 uSunDirection;
  uniform float uAmbient;
  uniform float uEarthshine;
  uniform float uTerminator;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uSunDirection);

    float lambert = dot(N, L);
    float lit = smoothstep(-uTerminator, uTerminator, lambert);

    vec3 albedo = texture2D(uTexture, vUv).rgb;
    vec3 sunColor = vec3(1.0, 0.97, 0.92);
    vec3 earthshineColor = vec3(0.04, 0.05, 0.09) * uEarthshine;

    vec3 color = albedo * (sunColor * lit + earthshineColor);
    color += albedo * uAmbient;

    gl_FragColor = vec4(color, 1.0);
  }
`;