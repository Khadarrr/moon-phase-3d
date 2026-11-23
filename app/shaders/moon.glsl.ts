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
    float terminator = smoothstep(-uTerminator, uTerminator + 0.035, lambert);
    float direct = pow(max(lambert, 0.0), 0.92);

    vec3 albedo = texture2D(uTexture, vUv).rgb;
    albedo = pow(albedo, vec3(0.94));

    vec3 viewDir = normalize(-vViewPosition);
    float rim = 1.0 - max(dot(N, viewDir), 0.0);
    rim = pow(rim, 3.0);

    vec3 sunColor = vec3(1.0, 0.965, 0.88);
    vec3 earthshineColor = vec3(0.025, 0.034, 0.065) * uEarthshine;
    vec3 color = albedo * sunColor * (direct * terminator + uAmbient);
    color += albedo * earthshineColor * (1.0 - terminator);
    color += albedo * vec3(0.08, 0.095, 0.12) * rim * 0.18;

    gl_FragColor = vec4(color, 1.0);
  }
`;