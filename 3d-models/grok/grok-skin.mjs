// 그록짱 살·스타킹 셰이더 (three.js). 재질 이름이 Skin·FaceSkin(살)과 Stocking(스타킹 비침)인 것에만 걸린다.
//   import * as THREE from 'three'; import { applySkin, setChunk } from './grok-skin.mjs'
//   setChunk(THREE.ShaderChunk); applySkin(gltf.scene)
// 살 셰이더: 빛이 비껴드는 경계에서 붉은 기가 번지게 한다(피하 산란 흉내). 재질 이름이 Skin·FaceSkin인 것에만 건다.
export function applySkin(root, k = 1) {
  const done = new Set(); root.traverse(o => { for (const m of [o.material].flat()) { if (m && !done.has(m) && m.name === 'Stocking') { done.add(m); sheer(m); } if (!m || done.has(m) || !/^(Skin|FaceSkin)$/.test(m.name)) continue; done.add(m); m.shadowSide = 0;   // 앞면으로 그림자를 그려 턱 밑 접힌 곳으로 빛이 새지 않게
    const f = m.name === 'FaceSkin'; m.onBeforeCompile = s => { s.uniforms.uSss = { value: k }; s.uniforms.uSh = { value: f ? [.60, .47, .47] : [.32, .21, .205] }; s.fragmentShader = 'uniform float uSss;\nuniform vec3 uSh;\n' + s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE_CHUNK()).replace('#include <lights_fragment_begin>', SHADOW()).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix( vec3( 1. ), vec3( 1.20, 1.15, 1.19 ), uSss );'); }; m.customProgramCacheKey = () => 'skin' + k + f; m.needsUpdate = true; } });
}
// 스타킹: 정면은 살이 비쳐 밝고, 비껴 보는 가장자리는 실이 겹쳐 짙다.
const sheer = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', 'diffuseColor.rgb *= mix( vec3( .60, .54, .58 ), vec3( 1.24, 1.16, 1.17 ), smoothstep( .05, .95, saturate( dot( normal, normalize( vViewPosition ) ) ) ) );\n#include <lights_physical_fragment>'); }; m.customProgramCacheKey = () => 'sheer'; m.needsUpdate = true; };
let CH; export const setChunk = c => { CH = c; };
// 그림자 안쪽을 검정 대신 살빛으로 채운다. 얼굴은 앞머리 그림자가 탁해 보이지 않게 더 밝힌다.
const SHADOW = () => CH.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, 'directLight.color *= mix( uSh * uSss, vec3( 1. ), $1 );');
const THREE_CHUNK = () => CH.lights_physical_pars_fragment.replace('vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', `vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material ) * mix( .06, 1., smoothstep( .04, .42, dot( geometryNormal, geometryViewDir ) ) ) * mix( .10, 1., smoothstep( -.75, .15, dot( directLight.direction, geometryViewDir ) ) ) * clamp( dotNL / max( sc_, .02 ), 0., 1. );   // 번진 빛은 정반사에 쓰지 않는다(비껴간 자리에서 값이 튄다). 뒷빛이 살에서 하얗게 튀지 않게`).replace('vec3 irradiance = dotNL * directLight.color;', `
	float nl_ = dot( geometryNormal, directLight.direction );
	float w_ = .16 * uSss;                                                                    // 경계 너머까지 번지는 폭
	float sc_ = smoothstep( 0., 1., clamp( ( nl_ + w_ ) / ( 1. + w_ ) * 1.6, 0., 1. ) ) * .35 + clamp( ( nl_ + w_ ) / ( 1. + w_ ), 0., 1. ) * .65;
	vec3 tn_ = mix( vec3( 1.04, .90, .92 ), vec3( 1., 1.055, 1.15 ), smoothstep( -.08, .50, nl_ ) );       // 경계만 붉은 기. 밝기는 색과 따로 다뤄 원색 빨강이 나오지 않는다
	float bk_ = smoothstep( -.75, .15, dot( directLight.direction, geometryViewDir ) );       // 뒷빛은 윤곽선에서 줄인다
	vec3 irradiance = sc_ * mix( vec3( 1. ), tn_, uSss ) * mix( mix( .10, 1., smoothstep( .12, .80, dot( geometryNormal, geometryViewDir ) ) ), 1., bk_ ) * directLight.color;`);
