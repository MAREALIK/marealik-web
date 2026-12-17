import{r as J,j as ee}from"./Camara-BRO3qxjd.js";import{I as Ft,n as le,o as Ne,p as se,q as Vt,r as qe,s as Et,V as E,t as kt,u as we,U as Mt,m as He,v as xe,M as O,w as de,L as Yt,x as Kt,y as ie,W as Xt,S as _t,A as $t,a as Jt,b as Qt,H as Zt,D as e1,d as t1,z as pt,J as n1,K as i1,N as s1,E as a1,C as me,Q as o1,T as r1,X as Be,R as ut,f as te,Y as c1,Z as ft,_ as l1,$ as d1,B as Te,g as p1,G as mt,O as u1,h as f1,i as m1,j as h1,e as g1,a0 as v1}from"./OrbitControls-DH33oPhF.js";import{C as Oe,S as Ie,e as he,P as ht,B as y1}from"./transporte-C2GsXB8t.js";const gt=new qe,ge=new E;class zt extends Ft{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry";const e=[-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],i=[-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],a=[0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5];this.setIndex(a),this.setAttribute("position",new le(e,3)),this.setAttribute("uv",new le(i,2))}applyMatrix4(e){const i=this.attributes.instanceStart,a=this.attributes.instanceEnd;return i!==void 0&&(i.applyMatrix4(e),a.applyMatrix4(e),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(e){let i;e instanceof Float32Array?i=e:Array.isArray(e)&&(i=new Float32Array(e));const a=new Ne(i,6,1);return this.setAttribute("instanceStart",new se(a,3,0)),this.setAttribute("instanceEnd",new se(a,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e){let i;e instanceof Float32Array?i=e:Array.isArray(e)&&(i=new Float32Array(e));const a=new Ne(i,6,1);return this.setAttribute("instanceColorStart",new se(a,3,0)),this.setAttribute("instanceColorEnd",new se(a,3,3)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new Vt(e.geometry)),this}fromLineSegments(e){const i=e.geometry;return this.setPositions(i.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new qe);const e=this.attributes.instanceStart,i=this.attributes.instanceEnd;e!==void 0&&i!==void 0&&(this.boundingBox.setFromBufferAttribute(e),gt.setFromBufferAttribute(i),this.boundingBox.union(gt))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Et),this.boundingBox===null&&this.computeBoundingBox();const e=this.attributes.instanceStart,i=this.attributes.instanceEnd;if(e!==void 0&&i!==void 0){const a=this.boundingSphere.center;this.boundingBox.getCenter(a);let s=0;for(let v=0,S=e.count;v<S;v++)ge.fromBufferAttribute(e,v),s=Math.max(s,a.distanceToSquared(ge)),ge.fromBufferAttribute(i,v),s=Math.max(s,a.distanceToSquared(ge));this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}applyMatrix(e){return console.warn("THREE.LineSegmentsGeometry: applyMatrix() has been renamed to applyMatrix4()."),this.applyMatrix4(e)}}xe.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new He(1,1)},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}};we.line={uniforms:Mt.merge([xe.common,xe.fog,xe.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		void trimSegment( const in vec4 start, inout vec4 end ) {

			// trim end segment so it terminates between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column
			float nearEstimate = - 0.5 * b / a;

			float alpha = ( nearEstimate - start.z ) / ( end.z - start.z );

			end.xyz = mix( start.xyz, end.xyz, alpha );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? dashScale * instanceDistanceStart : dashScale * instanceDistanceEnd;
				vUv = uv;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					trimSegment( start, end );

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					trimSegment( end, start );

				}

			}

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = normalize( mix( start.xyz, end.xyz, 0.5 ) );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
				clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			float alpha = opacity;

			#ifdef WORLD_UNITS

				// Find the closest points on the view ray and the line segment
				vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
				vec3 lineDir = worldEnd - worldStart;
				vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

				vec3 p1 = worldStart + lineDir * params.x;
				vec3 p2 = rayEnd * params.y;
				vec3 delta = p1 - p2;
				float len = length( delta );
				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};class Fe extends kt{static get type(){return"LineMaterial"}constructor(e){super({uniforms:Mt.clone(we.line.uniforms),vertexShader:we.line.vertexShader,fragmentShader:we.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(e)}get color(){return this.uniforms.diffuse.value}set color(e){this.uniforms.diffuse.value=e}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(e){e===!0?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(e){this.uniforms.linewidth&&(this.uniforms.linewidth.value=e)}get dashed(){return"USE_DASH"in this.defines}set dashed(e){e===!0!==this.dashed&&(this.needsUpdate=!0),e===!0?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(e){this.uniforms.dashScale.value=e}get dashSize(){return this.uniforms.dashSize.value}set dashSize(e){this.uniforms.dashSize.value=e}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(e){this.uniforms.dashOffset.value=e}get gapSize(){return this.uniforms.gapSize.value}set gapSize(e){this.uniforms.gapSize.value=e}get opacity(){return this.uniforms.opacity.value}set opacity(e){this.uniforms&&(this.uniforms.opacity.value=e)}get resolution(){return this.uniforms.resolution.value}set resolution(e){this.uniforms.resolution.value.copy(e)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(e){this.defines&&(e===!0!==this.alphaToCoverage&&(this.needsUpdate=!0),e===!0?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}}const Re=new de,vt=new E,yt=new E,_=new de,z=new de,H=new de,We=new E,je=new Kt,A=new Yt,wt=new E,ve=new qe,ye=new Et,q=new de;let F,Q;function xt(p,e,i){return q.set(0,0,-e,1).applyMatrix4(p.projectionMatrix),q.multiplyScalar(1/q.w),q.x=Q/i.width,q.y=Q/i.height,q.applyMatrix4(p.projectionMatrixInverse),q.multiplyScalar(1/q.w),Math.abs(Math.max(q.x,q.y))}function w1(p,e){const i=p.matrixWorld,a=p.geometry,s=a.attributes.instanceStart,v=a.attributes.instanceEnd,S=Math.min(a.instanceCount,s.count);for(let u=0,U=S;u<U;u++){A.start.fromBufferAttribute(s,u),A.end.fromBufferAttribute(v,u),A.applyMatrix4(i);const L=new E,B=new E;F.distanceSqToSegment(A.start,A.end,B,L),B.distanceTo(L)<Q*.5&&e.push({point:B,pointOnLine:L,distance:F.origin.distanceTo(B),object:p,face:null,faceIndex:u,uv:null,uv1:null})}}function x1(p,e,i){const a=e.projectionMatrix,v=p.material.resolution,S=p.matrixWorld,u=p.geometry,U=u.attributes.instanceStart,L=u.attributes.instanceEnd,B=Math.min(u.instanceCount,U.count),P=-e.near;F.at(1,H),H.w=1,H.applyMatrix4(e.matrixWorldInverse),H.applyMatrix4(a),H.multiplyScalar(1/H.w),H.x*=v.x/2,H.y*=v.y/2,H.z=0,We.copy(H),je.multiplyMatrices(e.matrixWorldInverse,S);for(let V=0,m=B;V<m;V++){if(_.fromBufferAttribute(U,V),z.fromBufferAttribute(L,V),_.w=1,z.w=1,_.applyMatrix4(je),z.applyMatrix4(je),_.z>P&&z.z>P)continue;if(_.z>P){const y=_.z-z.z,N=(_.z-P)/y;_.lerp(z,N)}else if(z.z>P){const y=z.z-_.z,N=(z.z-P)/y;z.lerp(_,N)}_.applyMatrix4(a),z.applyMatrix4(a),_.multiplyScalar(1/_.w),z.multiplyScalar(1/z.w),_.x*=v.x/2,_.y*=v.y/2,z.x*=v.x/2,z.y*=v.y/2,A.start.copy(_),A.start.z=0,A.end.copy(z),A.end.z=0;const j=A.closestPointToPointParameter(We,!0);A.at(j,wt);const I=ie.lerp(_.z,z.z,j),G=I>=-1&&I<=1,D=We.distanceTo(wt)<Q*.5;if(G&&D){A.start.fromBufferAttribute(U,V),A.end.fromBufferAttribute(L,V),A.start.applyMatrix4(S),A.end.applyMatrix4(S);const y=new E,N=new E;F.distanceSqToSegment(A.start,A.end,N,y),i.push({point:N,pointOnLine:y,distance:F.origin.distanceTo(N),object:p,face:null,faceIndex:V,uv:null,uv1:null})}}}class S1 extends O{constructor(e=new zt,i=new Fe({color:Math.random()*16777215})){super(e,i),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){const e=this.geometry,i=e.attributes.instanceStart,a=e.attributes.instanceEnd,s=new Float32Array(2*i.count);for(let S=0,u=0,U=i.count;S<U;S++,u+=2)vt.fromBufferAttribute(i,S),yt.fromBufferAttribute(a,S),s[u]=u===0?0:s[u-1],s[u+1]=s[u]+vt.distanceTo(yt);const v=new Ne(s,2,1);return e.setAttribute("instanceDistanceStart",new se(v,1,0)),e.setAttribute("instanceDistanceEnd",new se(v,1,1)),this}raycast(e,i){const a=this.material.worldUnits,s=e.camera;s===null&&!a&&console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.');const v=e.params.Line2!==void 0&&e.params.Line2.threshold||0;F=e.ray;const S=this.matrixWorld,u=this.geometry,U=this.material;Q=U.linewidth+v,u.boundingSphere===null&&u.computeBoundingSphere(),ye.copy(u.boundingSphere).applyMatrix4(S);let L;if(a)L=Q*.5;else{const P=Math.max(s.near,ye.distanceToPoint(F.origin));L=xt(s,P,U.resolution)}if(ye.radius+=L,F.intersectsSphere(ye)===!1)return;u.boundingBox===null&&u.computeBoundingBox(),ve.copy(u.boundingBox).applyMatrix4(S);let B;if(a)B=Q*.5;else{const P=Math.max(s.near,ve.distanceToPoint(F.origin));B=xt(s,P,U.resolution)}ve.expandByScalar(B),F.intersectsBox(ve)!==!1&&(a?w1(this,i):x1(this,s,i))}onBeforeRender(e){const i=this.material.uniforms;i&&i.resolution&&(e.getViewport(Re),this.material.uniforms.resolution.value.set(Re.z,Re.w))}}class At extends zt{constructor(){super(),this.isLineGeometry=!0,this.type="LineGeometry"}setPositions(e){const i=e.length-3,a=new Float32Array(2*i);for(let s=0;s<i;s+=3)a[2*s]=e[s],a[2*s+1]=e[s+1],a[2*s+2]=e[s+2],a[2*s+3]=e[s+3],a[2*s+4]=e[s+4],a[2*s+5]=e[s+5];return super.setPositions(a),this}setColors(e){const i=e.length-3,a=new Float32Array(2*i);for(let s=0;s<i;s+=3)a[2*s]=e[s],a[2*s+1]=e[s+1],a[2*s+2]=e[s+2],a[2*s+3]=e[s+3],a[2*s+4]=e[s+4],a[2*s+5]=e[s+5];return super.setColors(a),this}fromLine(e){const i=e.geometry;return this.setPositions(i.attributes.position.array),this}}class b1 extends S1{constructor(e=new At,i=new Fe({color:Math.random()*16777215})){super(e,i),this.isLine2=!0,this.type="Line2"}}const E1=[[[-117.13,32.53],[-114.72,32.72],[-114.84,32.51],[-111.04,31.33],[-108.22,31.33],[-108.21,31.78],[-106.44,31.77],[-106.15,31.45],[-104.92,30.58],[-104.68,30.13],[-104.62,29.85],[-104.4,29.57],[-103.26,29],[-103.09,29.04],[-102.89,29.22],[-102.73,29.64],[-102.34,29.87],[-101.99,29.8],[-101.55,29.81],[-101.38,29.74],[-100.76,29.18],[-100.33,28.5],[-100.3,28.33],[-99.76,27.73],[-99.51,27.55],[-99.46,27.06],[-99.23,26.76],[-99.11,26.45],[-98.28,26.11],[-97.8,26.04],[-97.38,25.87],[-97.15,25.96],[-97.22,25.59],[-97.51,25.01],[-97.67,24.39],[-97.74,23.76],[-97.75,22.94],[-97.84,22.51],[-97.76,22.11],[-97.58,21.81],[-97.31,21.56],[-97.41,21.27],[-97.38,21.57],[-97.59,21.76],[-97.75,22.03],[-97.64,21.6],[-97.52,21.48],[-97.12,20.62],[-96.46,19.87],[-96.29,19.34],[-95.78,18.81],[-95.92,18.82],[-95.63,18.69],[-95.7,18.78],[-95.18,18.7],[-95.01,18.57],[-94.8,18.52],[-94.55,18.17],[-94.19,18.2],[-93.55,18.43],[-92.89,18.47],[-92.71,18.61],[-92.44,18.67],[-91.98,18.72],[-91.88,18.64],[-91.91,18.53],[-91.53,18.46],[-91.27,18.62],[-91.28,18.72],[-91.37,18.81],[-91.34,18.9],[-91.45,18.83],[-91.44,18.89],[-90.96,19.15],[-90.74,19.35],[-90.69,19.73],[-90.49,19.95],[-90.49,20.56],[-90.35,21.01],[-89.82,21.28],[-88.88,21.41],[-88.47,21.57],[-88.01,21.6],[-87.25,21.45],[-87.19,21.55],[-87.37,21.57],[-87.04,21.59],[-86.82,21.42],[-86.77,21.15],[-86.92,20.79],[-87.42,20.23],[-87.46,19.82],[-87.59,19.78],[-87.69,19.64],[-87.64,19.55],[-87.43,19.58],[-87.48,19.44],[-87.66,19.35],[-87.66,19.26],[-87.55,19.32],[-87.5,19.29],[-87.85,18.27],[-88.04,18.48],[-88.01,18.73],[-88.07,18.83],[-88.2,18.72],[-88.3,18.47],[-88.52,18.45],[-88.81,17.96],[-88.9,17.91],[-89.05,18],[-89.14,17.97],[-89.16,17.82],[-90.99,17.82],[-90.99,17.25],[-91.41,17.26],[-90.71,16.71],[-90.63,16.51],[-90.42,16.39],[-90.45,16.07],[-91.74,16.07],[-92.21,15.28],[-92.08,15.07],[-92.16,14.96],[-92.16,14.69],[-92.23,14.54],[-92.92,15.24],[-93.92,16.05],[-94.37,16.28],[-94.43,16.23],[-94,16.02],[-94.66,16.2],[-94.59,16.32],[-94.62,16.35],[-94.79,16.29],[-94.79,16.36],[-94.9,16.42],[-95.02,16.28],[-94.8,16.21],[-95.13,16.18],[-95.46,15.98],[-96.21,15.69],[-96.51,15.65],[-97.18,15.91],[-97.75,15.97],[-98.14,16.21],[-98.52,16.31],[-98.76,16.53],[-99.69,16.72],[-100.03,16.92],[-100.85,17.2],[-101.6,17.65],[-101.92,17.96],[-102.22,17.96],[-102.7,18.06],[-103.44,18.33],[-103.91,18.83],[-104.94,19.31],[-105.48,19.98],[-105.67,20.38],[-105.54,20.5],[-105.26,20.58],[-105.33,20.75],[-105.51,20.81],[-105.24,21.12],[-105.21,21.49],[-105.43,21.62],[-105.65,21.99],[-105.64,22.33],[-105.79,22.63],[-106.4,23.2],[-106.94,23.88],[-107.77,24.47],[-107.53,24.36],[-107.51,24.49],[-107.95,24.62],[-108.01,24.78],[-108.28,25.08],[-108.14,25.02],[-108.05,25.07],[-108.7,25.38],[-108.79,25.54],[-109.03,25.48],[-109.07,25.55],[-108.97,25.59],[-108.88,25.73],[-109.08,25.62],[-109.31,25.63],[-109.39,25.73],[-109.42,26.03],[-109.2,26.3],[-109.12,26.25],[-109.28,26.53],[-109.48,26.71],[-109.76,26.7],[-109.94,27.08],[-110.28,27.16],[-110.48,27.32],[-110.62,27.65],[-110.53,27.86],[-110.92,27.89],[-111.12,27.97],[-111.47,28.38],[-111.68,28.47],[-112.16,29.02],[-112.22,29.27],[-112.38,29.35],[-112.41,29.54],[-112.74,29.98],[-112.82,30.3],[-113.11,30.79],[-113.12,31.05],[-113.04,31.09],[-113.05,31.18],[-113.62,31.35],[-113.63,31.47],[-113.76,31.56],[-113.95,31.63],[-114,31.52],[-114.15,31.51],[-114.93,31.9],[-114.79,31.65],[-114.88,31.16],[-114.76,30.96],[-114.63,30.51],[-114.63,30.16],[-114.37,29.83],[-113.76,29.37],[-113.55,29.1],[-113.5,28.93],[-113.38,28.95],[-113.32,28.81],[-113.2,28.8],[-113.09,28.51],[-112.87,28.42],[-112.73,27.83],[-112.33,27.52],[-112.19,27.19],[-112,27.08],[-112.01,26.97],[-111.88,26.84],[-111.86,26.68],[-111.7,26.58],[-111.82,26.76],[-111.79,26.88],[-111.57,26.71],[-111.33,26.13],[-111.29,25.79],[-111.15,25.57],[-111.03,25.53],[-110.89,25.14],[-110.69,24.87],[-110.74,24.59],[-110.66,24.34],[-110.37,24.1],[-110.3,24.2],[-110.32,24.31],[-110.26,24.34],[-109.81,23.94],[-109.68,23.66],[-109.51,23.6],[-109.42,23.48],[-109.5,23.16],[-109.82,22.92],[-110,22.89],[-110.18,23.34],[-110.36,23.61],[-110.63,23.74],[-111.04,24.11],[-111.68,24.56],[-111.8,24.54],[-111.85,24.67],[-112.07,24.84],[-112.13,25.04],[-112.07,25.57],[-112.18,25.91],[-112.38,26.21],[-112.66,26.32],[-113.02,26.58],[-113.12,26.72],[-113.15,26.95],[-113.27,26.79],[-113.6,26.72],[-113.84,26.97],[-114.45,27.22],[-114.54,27.43],[-114.99,27.74],[-115.04,27.84],[-114.57,27.78],[-114.3,27.87],[-114.3,27.77],[-114.07,27.68],[-114.18,27.83],[-114.16,27.92],[-114.27,27.93],[-114.18,28.01],[-114.05,28.43],[-114.14,28.6],[-114.94,29.35],[-115.17,29.43],[-115.67,29.76],[-115.81,29.96],[-115.81,30.3],[-115.99,30.41],[-116.06,30.8],[-116.3,30.97],[-116.33,31.2],[-116.66,31.56],[-116.72,31.73],[-116.62,31.76],[-116.62,31.85],[-116.85,32],[-117.13,32.53]],[[-86.94,20.3],[-86.99,20.27],[-87.02,20.38],[-86.98,20.49],[-86.83,20.56],[-86.76,20.55],[-86.94,20.3]],[[-106.5,21.61],[-106.53,21.53],[-106.61,21.56],[-106.64,21.7],[-106.5,21.61]],[[-110.92,18.74],[-110.98,18.72],[-111.06,18.78],[-111.04,18.83],[-110.99,18.86],[-110.92,18.74]],[[-110.57,25],[-110.54,24.89],[-110.7,25.05],[-110.69,25.09],[-110.57,25]],[[-113.15,29.05],[-113.58,29.41],[-113.59,29.57],[-113.51,29.56],[-113.37,29.42],[-113.37,29.34],[-113.2,29.3],[-113.15,29.05]],[[-115.17,28.07],[-115.35,28.1],[-115.26,28.22],[-115.27,28.34],[-115.2,28.33],[-115.17,28.07]],[[-112.2,29.01],[-112.28,28.77],[-112.51,28.85],[-112.47,29.17],[-112.28,29.24],[-112.2,29.01]],[[-118.24,28.94],[-118.28,28.9],[-118.4,29.11],[-118.31,29.18],[-118.24,28.94]],[[-91.68,18.68],[-91.82,18.68],[-91.55,18.77],[-91.68,18.68]],[[-109.81,24.15],[-109.88,24.2],[-109.89,24.34],[-109.81,24.15]],[[-111.1,26.02],[-111.22,25.84],[-111.18,26.04],[-111.09,26.08],[-111.1,26.02]],[[-111.7,24.39],[-111.71,24.35],[-112.01,24.53],[-111.94,24.55],[-111.7,24.39]],[[-112.06,24.55],[-112.18,24.73],[-112.3,24.79],[-112.16,25.29],[-112.13,25.22],[-112.19,24.84],[-112.06,24.55]]],M1=[[[-74.71,45],[-71.52,45.01],[-71.33,45.29],[-70.86,45.27],[-70.3,45.91],[-70.01,46.71],[-69.24,47.46],[-69.05,47.43],[-68.94,47.21],[-68.31,47.36],[-67.81,47.08],[-67.8,45.73],[-67.43,45.6],[-67.47,45.28],[-67.12,45.17],[-67.11,44.88],[-66.99,44.83],[-67.19,44.67],[-67.84,44.58],[-68.06,44.39],[-68.15,44.5],[-68.45,44.51],[-68.53,44.26],[-68.81,44.34],[-68.71,44.44],[-68.76,44.57],[-68.96,44.43],[-69.14,44.04],[-69.62,43.88],[-69.65,43.99],[-69.81,43.77],[-70.06,43.83],[-70.27,43.67],[-70.2,43.63],[-70.83,42.83],[-70.61,42.62],[-71.04,42.33],[-70.74,42.23],[-70.43,41.76],[-70,41.83],[-70.23,42.07],[-70.11,42.08],[-69.95,41.68],[-70.66,41.53],[-70.7,41.72],[-71.17,41.49],[-71.15,41.75],[-71.27,41.68],[-71.39,41.79],[-71.52,41.38],[-72.92,41.28],[-73.99,40.75],[-73.87,41.06],[-73.97,41.25],[-73.93,40.91],[-74.26,40.53],[-73.97,40.4],[-74.08,39.79],[-74.1,39.98],[-74.26,39.61],[-74.8,39],[-74.95,38.95],[-74.9,39.15],[-75.52,39.49],[-75.42,39.79],[-75.07,39.98],[-75.59,39.64],[-75.39,39.09],[-75.09,38.78],[-75.19,38.59],[-75.04,38.43],[-75.93,37.15],[-75.97,37.4],[-75.66,37.95],[-75.85,37.97],[-75.86,38.36],[-76.05,38.28],[-76.26,38.44],[-76.26,38.6],[-76.02,38.62],[-76.34,38.71],[-76.17,38.85],[-76.33,38.91],[-76.14,39.08],[-76.24,39.19],[-76.07,39.37],[-75.88,39.38],[-76,39.41],[-75.87,39.51],[-76.06,39.56],[-76.42,39.23],[-76.57,39.27],[-76.43,39.13],[-76.56,39.07],[-76.39,38.37],[-76.67,38.54],[-76.34,38.09],[-76.87,38.39],[-76.89,38.29],[-77,38.44],[-77.23,38.41],[-77.03,38.89],[-77.26,38.6],[-77.27,38.35],[-77.05,38.36],[-76.26,37.89],[-76.34,37.68],[-76.49,37.68],[-77.11,38.16],[-76.25,37.43],[-76.45,37.27],[-76.76,37.51],[-76.33,37.15],[-76.28,37.05],[-76.4,36.99],[-76.63,37.22],[-77.25,37.33],[-76.67,37.17],[-76.49,36.9],[-76,36.91],[-75.53,35.82],[-75.95,36.66],[-75.99,36.47],[-75.82,36.11],[-76.15,36.28],[-76.15,36.15],[-76.56,36.02],[-76.73,36.23],[-76.73,35.96],[-76.07,35.97],[-76.08,35.69],[-75.85,35.96],[-75.76,35.84],[-75.78,35.65],[-76.17,35.35],[-76.49,35.4],[-76.58,35.53],[-76.74,35.43],[-77.04,35.53],[-76.51,35.27],[-76.78,34.99],[-77.07,35.15],[-76.97,35.02],[-76.46,34.99],[-76.36,34.94],[-76.44,34.84],[-77.29,34.6],[-77.41,34.73],[-77.38,34.53],[-77.75,34.28],[-77.93,33.94],[-77.95,34.17],[-78.01,33.91],[-78.41,33.92],[-78.84,33.72],[-79.2,33.24],[-79.23,33.4],[-79.27,33.14],[-79.93,32.81],[-79.94,32.67],[-80.64,32.51],[-80.47,32.42],[-80.58,32.29],[-80.8,32.45],[-80.69,32.22],[-81.11,31.88],[-81.52,30.88],[-81.25,29.79],[-80.52,28.49],[-80.59,28.27],[-80.46,27.9],[-80.61,28.18],[-80.61,28.52],[-80.69,28.34],[-80.69,28.58],[-80.84,28.76],[-80.75,28.38],[-80.05,26.81],[-80.13,25.83],[-80.37,25.33],[-81.11,25.14],[-81.14,25.31],[-80.94,25.26],[-81.37,25.83],[-81.81,26.15],[-81.96,26.49],[-81.83,26.69],[-82.04,26.55],[-82.01,26.96],[-82.29,26.87],[-82.72,27.5],[-82.4,27.84],[-82.64,27.98],[-82.66,27.72],[-82.84,27.85],[-82.65,28.89],[-83.7,29.93],[-84.04,30.1],[-84.31,30.06],[-84.38,29.91],[-85.32,29.68],[-85.36,29.88],[-85.68,30.12],[-85.6,30.29],[-85.79,30.17],[-86.45,30.4],[-86.13,30.4],[-86.26,30.49],[-87.2,30.34],[-86.99,30.43],[-87,30.57],[-87.17,30.54],[-87.28,30.34],[-88,30.23],[-87.79,30.29],[-88.01,30.69],[-88.13,30.37],[-88.9,30.42],[-89.59,30.17],[-90.23,30.38],[-90.41,30.14],[-90.28,30.06],[-89.74,30.17],[-89.66,30.12],[-89.82,30.01],[-89.63,29.9],[-89.4,30.05],[-89.35,29.82],[-89.72,29.62],[-89.02,29.2],[-89.16,29.02],[-89.38,28.98],[-89.52,29.25],[-90.16,29.54],[-90.05,29.34],[-90.21,29.1],[-90.38,29.3],[-90.75,29.13],[-91.29,29.29],[-91.15,29.32],[-91.25,29.56],[-91.51,29.56],[-91.89,29.84],[-92.26,29.56],[-93.17,29.78],[-93.83,29.72],[-93.84,29.98],[-93.89,29.69],[-94.76,29.38],[-94.53,29.55],[-94.78,29.55],[-94.74,29.75],[-95.02,29.7],[-94.89,29.37],[-95.27,28.96],[-96.23,28.49],[-96.01,28.63],[-96.45,28.59],[-96.64,28.71],[-96.42,28.46],[-96.68,28.34],[-96.77,28.42],[-96.84,28.2],[-97.16,28.14],[-97.03,28.09],[-97.07,27.99],[-97.43,27.84],[-97.29,27.67],[-97.44,27.33],[-97.77,27.46],[-97.69,27.29],[-97.48,27.24],[-97.56,26.97],[-97.44,26.49],[-97.15,26.06],[-97.36,25.87],[-99.11,26.45],[-99.46,27.06],[-99.51,27.55],[-100.3,28.33],[-100.76,29.18],[-101.38,29.74],[-102.34,29.87],[-102.73,29.64],[-102.89,29.22],[-103.26,29],[-104.4,29.57],[-104.92,30.58],[-106.44,31.77],[-108.21,31.78],[-108.22,31.33],[-111.04,31.33],[-114.84,32.51],[-114.72,32.72],[-117.13,32.53],[-117.47,33.3],[-118.08,33.72],[-118.41,33.74],[-118.51,34.02],[-119.14,34.11],[-119.61,34.42],[-120.48,34.47],[-120.65,34.58],[-120.63,35.08],[-121.88,36.33],[-121.81,36.85],[-122.4,37.21],[-122.5,37.54],[-122.45,37.8],[-122.07,37.48],[-122.39,37.96],[-122.31,38.01],[-121.52,38.06],[-122.39,38.14],[-122.52,37.83],[-122.93,38.06],[-123,37.99],[-122.91,38.2],[-123.7,38.91],[-123.83,39.78],[-124.36,40.37],[-124.07,41.46],[-124.54,42.81],[-124.15,43.69],[-123.93,45.58],[-123.99,46.22],[-123.22,46.15],[-124.07,46.28],[-124.04,46.61],[-123.95,46.43],[-123.89,46.66],[-124.11,46.86],[-123.84,46.96],[-124.11,47.04],[-124.14,46.95],[-124.38,47.66],[-124.66,47.97],[-124.71,48.38],[-123.98,48.17],[-122.78,48.14],[-122.66,47.88],[-123.14,47.36],[-122.92,47.41],[-123.05,47.48],[-122.53,47.92],[-122.68,47.61],[-122.58,47.29],[-122.77,47.22],[-122.83,47.34],[-123.03,47.14],[-122.7,47.11],[-122.35,47.37],[-122.4,47.78],[-122.24,48.01],[-122.52,48.16],[-122.41,48.29],[-122.67,48.46],[-122.5,48.51],[-122.51,48.67],[-122.79,48.99],[-95.16,48.99],[-95.15,49.37],[-94.94,49.35],[-94.62,48.74],[-93.71,48.53],[-93,48.61],[-92.5,48.44],[-92.41,48.28],[-92,48.3],[-91.52,48.06],[-90.92,48.21],[-89.46,48],[-88.38,48.3],[-84.88,46.9],[-84.56,46.46],[-84.12,46.53],[-83.98,46.08],[-83.62,46.12],[-83.47,45.99],[-83.59,45.82],[-82.55,45.35],[-82.14,43.57],[-82.55,42.62],[-83.15,42.14],[-83.03,41.83],[-82.69,41.68],[-82.44,41.68],[-81.28,42.21],[-80.25,42.37],[-79.04,42.8],[-78.91,42.91],[-79.17,43.47],[-78.85,43.58],[-76.82,43.63],[-76.15,44.3],[-75.18,44.9],[-74.71,45]],[[-92.23,14.54],[-92.08,15.07],[-92.21,15.28],[-91.74,16.07],[-90.45,16.07],[-90.42,16.39],[-91.41,17.26],[-90.99,17.25],[-90.99,17.82],[-89.16,17.82],[-89.24,15.89],[-88.89,15.89],[-88.6,15.76],[-88.54,15.85],[-88.6,15.95],[-88.23,15.73],[-89.14,15.07],[-89.22,14.87],[-89.17,14.61],[-89.36,14.42],[-89.57,14.39],[-89.55,14.24],[-90.05,13.9],[-90.1,13.74],[-90.61,13.93],[-91.38,13.99],[-92.23,14.54]],[[-89.16,17.82],[-89.14,17.97],[-88.81,17.96],[-88.52,18.45],[-88.3,18.47],[-88.35,18.36],[-88.13,18.35],[-88.08,18.23],[-88.27,17.61],[-88.2,17.52],[-88.29,17.31],[-88.31,16.63],[-88.4,16.49],[-88.7,16.25],[-88.89,15.89],[-89.23,15.89],[-89.16,17.82]],[[-83.16,14.99],[-83.54,14.98],[-83.63,14.88],[-84.46,14.64],[-84.86,14.81],[-84.98,14.75],[-85.16,14.53],[-85.18,14.34],[-85.73,13.86],[-86.04,14.05],[-86.33,13.77],[-86.76,13.75],[-86.71,13.31],[-86.87,13.27],[-87.06,12.99],[-87.34,12.98],[-87.49,13.35],[-87.81,13.4],[-87.73,13.48],[-87.73,13.84],[-88.15,13.99],[-88.48,13.85],[-88.51,13.98],[-88.71,14.03],[-89.06,14.33],[-89.36,14.42],[-89.17,14.61],[-89.22,14.87],[-89.14,15.07],[-88.23,15.73],[-88.13,15.7],[-87.88,15.88],[-87.62,15.91],[-87.49,15.79],[-86.91,15.76],[-86.36,15.78],[-85.93,15.95],[-85.99,16.02],[-85.48,15.9],[-84.97,15.99],[-84.56,15.8],[-84.43,15.83],[-84.52,15.87],[-84.26,15.82],[-83.77,15.44],[-84.08,15.51],[-84.1,15.4],[-83.93,15.39],[-83.76,15.22],[-83.5,15.22],[-83.65,15.37],[-83.37,15.24],[-83.16,14.99]],[[-89.36,14.42],[-89.06,14.33],[-88.71,14.03],[-88.51,13.98],[-88.48,13.85],[-88.15,13.99],[-87.73,13.84],[-87.74,13.45],[-87.88,13.22],[-88.18,13.16],[-88.69,13.28],[-88.51,13.18],[-89.28,13.48],[-89.8,13.56],[-90.1,13.74],[-90.05,13.9],[-89.55,14.24],[-89.57,14.39],[-89.36,14.42]],[[-81.84,23.16],[-81.26,23.16],[-81.14,23.05],[-80.65,23.1],[-80.37,22.94],[-79.82,22.89],[-79.85,22.83],[-79.27,22.41],[-78.69,22.37],[-77.64,21.8],[-77.5,21.79],[-77.58,21.89],[-77.5,21.87],[-77.14,21.64],[-77.37,21.61],[-77.25,21.48],[-77.1,21.59],[-76.84,21.4],[-76.87,21.33],[-75.72,21.11],[-75.6,20.99],[-75.66,20.9],[-75.6,20.84],[-75.74,20.81],[-75.72,20.71],[-74.96,20.67],[-74.51,20.38],[-74.17,20.29],[-74.25,20.08],[-75.12,19.9],[-75.15,20.01],[-75.29,19.89],[-76.16,19.99],[-76.89,19.92],[-77.72,19.86],[-77.55,20.08],[-77.15,20.35],[-77.11,20.49],[-77.23,20.64],[-78.12,20.76],[-78.49,21.05],[-78.58,21.41],[-78.73,21.59],[-79.36,21.58],[-80.23,21.87],[-80.48,22.12],[-81.04,22.07],[-81.19,22.27],[-81.28,22.11],[-81.82,22.2],[-82.08,22.39],[-81.71,22.5],[-81.7,22.59],[-81.84,22.67],[-82.74,22.69],[-83.38,22.22],[-83.9,22.17],[-84.03,21.94],[-84.5,21.78],[-84.5,21.93],[-84.89,21.86],[-84.33,22.07],[-84.36,22.38],[-84.04,22.67],[-83.26,22.97],[-82.1,23.19],[-81.84,23.16]]],St={mx:E1,vec:M1},Lt=23.5,_1=-102,bt=6,z1=Math.cos(Lt*Math.PI/180),W=(p,e,i=0)=>new E((e-_1)*z1*bt,i,-(p-Lt)*bt),ne=1.2,Ge=1.25;function A1(){const p=document.createElement("canvas");p.width=p.height=64;const e=p.getContext("2d"),i=e.createRadialGradient(32,32,0,32,32,32);i.addColorStop(0,"rgba(255,255,255,1)"),i.addColorStop(.25,"rgba(255,255,255,.75)"),i.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=i,e.fillRect(0,0,64,64);const a=new v1(p);return a.colorSpace=_t,a}const L1=p=>()=>(p=p*16807%2147483647,p/2147483647);function P1({unidades:p,sel:e,alElegir:i,filtro:a="todas",reloj:s,alFallar:v}){const S=J.useRef(null),u=J.useRef(null),U=J.useRef({}),L=J.useRef({});L.current={unidades:p,sel:e,alElegir:i,filtro:a,reloj:s},J.useEffect(()=>{const m=S.current;let d;try{d=new Xt({antialias:!0,alpha:!0})}catch{v==null||v();return}const j=window.matchMedia("(prefers-reduced-motion: reduce)").matches,I=()=>m.clientWidth,G=()=>m.clientHeight;d.setPixelRatio(Math.min(window.devicePixelRatio,2)),d.setSize(I(),G()),d.outputColorSpace=_t,d.toneMapping=$t,d.toneMappingExposure=1.1,m.appendChild(d.domElement);const D=new Jt,y=new Qt(38,I()/G(),1,2e3);D.add(new Zt(12375807,727088,1.5));const N=new e1(16777215,2.2);N.position.set(-60,160,90),D.add(N);const Z=(t,n={})=>new h1({color:t,roughness:.8,metalness:.05,...n}),Ve=A1(),ke=[],Se=(t,n,o,r,h)=>{const w=new At;w.setPositions(t.flatMap(([X,k])=>{const Y=W(k,X,h);return[Y.x,Y.y,Y.z]}));const g=new Fe({color:n,linewidth:o,transparent:!0,opacity:r,depthWrite:!1});g.resolution.set(I(),G());const f=new b1(w,g);return D.add(f),ke.push(g),f},be=new O(new t1(900,700),Z(398384,{roughness:1}));be.rotation.x=-Math.PI/2,be.position.y=-.2,D.add(be);const Ee=[];for(let t=-124;t<=-80;t+=4){const n=W(8,t,0),o=W(38,t,0);Ee.push(n.x,0,n.z,o.x,0,o.z)}for(let t=8;t<=38;t+=4){const n=W(t,-124,0),o=W(t,-80,0);Ee.push(n.x,0,n.z,o.x,0,o.z)}const Ye=new pt;Ye.setAttribute("position",new le(Ee,3)),D.add(new n1(Ye,new i1({color:1784422,transparent:!0,opacity:.35})));const Ke=t=>new g1(t.map(([n,o])=>{const r=W(o,n);return new He(r.x,-r.z)}));St.vec.forEach(t=>{const n=new O(new s1(Ke(t)),Z(793656,{roughness:1}));n.rotation.x=-Math.PI/2,n.position.y=.05,D.add(n),Se(t,2771576,1,.5,.1)});const Dt=Z(1323098,{roughness:.7,emissive:664134,emissiveIntensity:.6}),Ut=Z(729415,{emissive:53697,emissiveIntensity:.12});St.mx.forEach(t=>{const n=new a1(Ke(t),{depth:ne,bevelEnabled:!1}),o=new O(n,[Dt,Ut]);o.rotation.x=-Math.PI/2,D.add(o),Se(t,53697,2,.9,ne+.02),Se(t,53697,7,.12,ne+.01)});const Me=L1(7),Xe=[],$e=[],Ct=new me(16765578),Pt=new me(10475775);Oe.forEach(t=>{const n=Math.round(t.w*34),o=.12+t.w*.09;for(let r=0;r<n;r++){const h=Me()*Math.PI*2,w=Math.sqrt(-2*Math.log(Me()+1e-6))*o*.6,g=W(t.lat+Math.sin(h)*w,t.lng+Math.cos(h)*w,ne+.15);Xe.push(g.x,g.y,g.z);const f=Ct.clone().lerp(Pt,Me()*.5);$e.push(f.r,f.g,f.b)}});const _e=new pt;_e.setAttribute("position",new le(Xe,3)),_e.setAttribute("color",new le($e,3));const Bt=new o1(_e,new r1({size:1.6,map:Ve,vertexColors:!0,transparent:!0,opacity:.85,depthWrite:!1,blending:Be}));D.add(Bt);const Je=W(ht.lat,ht.lng,ne+.05),ae=new O(new ut(2.2,2.7,48),new te({color:53697,transparent:!0,opacity:.8,depthWrite:!1}));ae.rotation.x=-Math.PI/2,ae.position.copy(Je),D.add(ae);const ze={},Qe=[];L.current.unidades.forEach(t=>{const n=t.puntos||[];if(n.length<2||ze[t.ruta])return;const o=new c1(n.map(([g,f])=>W(g,f,Ge+.1)),!1,"centripetal");ze[t.ruta]=o;const r=new O(new ft(o,220,.16,6),new te({color:53697,transparent:!0,opacity:.6,depthWrite:!1})),h=new O(new ft(o,220,.7,8),new te({color:53697,transparent:!0,opacity:.07,depthWrite:!1,blending:Be})),w=[0,1,2].map(g=>{const f=new l1(new d1({map:Ve,color:12582143,transparent:!0,depthWrite:!1,blending:Be}));return f.scale.setScalar(1.4),f.userData.o=g/3,D.add(f),f});D.add(r,h),Qe.push({nombre:t.ruta,curva:o,tubo:r,halo:h,chispas:w,largo:o.getLength()})});const Tt=new Te(.9,.85,2.3),Ot=new Te(.9,.7,.75),It=new Te(.7,.14,.06),Rt=new ut(1.1,1.6,32),Wt=new p1(2.1,8,6),jt=new te({color:16774084}),K=L.current.unidades.map(t=>{const n=new mt,o=new mt,r=Ie[he(t).sem].hex,h=Z(r,{roughness:.45,emissive:r,emissiveIntensity:.25,transparent:!0}),w=Z(new me(r).multiplyScalar(.55),{roughness:.4,emissive:r,emissiveIntensity:.1,transparent:!0}),g=new O(Tt,h);g.position.set(0,.55,-.35);const f=new O(Ot,w);f.position.set(0,.47,1.25);const X=new O(It,jt);X.position.set(0,.35,1.64),o.add(g,f,X);const k=new O(Rt,new te({color:r,transparent:!0,opacity:.35,depthWrite:!1}));k.rotation.x=-Math.PI/2,k.position.y=.08;const Y=new O(Wt,new te({visible:!1}));return Y.userData.unidad=t.id,n.add(o,k,Y),n.userData={id:t.id,mC:h,mK:w,anillo:k,cuerpo:o,sem:he(t).sem,aparece:1.4+Math.random()*.8},D.add(n),n}),M=new u1(y,d.domElement);M.enableDamping=!0,M.dampingFactor=.08,M.maxPolarAngle=1.15,M.minPolarAngle=.15,M.minDistance=18,M.maxDistance=520,M.screenSpacePanning=!1;const Ze=()=>{const t=I()/G(),n=t<1,o=2*Math.atan(Math.tan(ie.degToRad(19))*t),r=n?95:175,h=r/2/Math.tan(o/2)*1.02,w=n?new E(18,0,18):new E(4,0,8);return{t:w,p:w.clone().add(new E(.08,.8,.6).normalize().multiplyScalar(h))}};let T=Ze();const et=T.t.clone().add(new E(-.5,1.6,.3).normalize().multiplyScalar(T.p.distanceTo(T.t)*1.9));y.position.copy(j?T.p:et),M.target.copy(T.t),y.lookAt(T.t);let R=null;const Ae=(t,n,o=1.1)=>{const r=y.position.clone().sub(M.target).normalize();n&&(r.y=Math.max(r.y,.55),r.normalize());const h=t.clone().add(r.multiplyScalar(n||y.position.distanceTo(M.target)));R={t0:Le.getElapsedTime(),desdeP:y.position.clone(),desdeT:M.target.clone(),aP:h,aT:t.clone(),dur:j?.01:o}},tt=new f1,nt=new He;let oe=null,pe=null;const it=t=>{const n=d.domElement.getBoundingClientRect();nt.set((t.clientX-n.left)/n.width*2-1,-((t.clientY-n.top)/n.height)*2+1),tt.setFromCamera(nt,y);const o=tt.intersectObjects(K.filter(r=>r.visible),!0).find(r=>r.object.userData.unidad);return o?o.object.userData.unidad:null},st=t=>{oe={x:t.clientX,y:t.clientY}},at=t=>{if(oe&&Math.hypot(t.clientX-oe.x,t.clientY-oe.y)<6){const n=it(t);n&&L.current.alElegir(n)}oe=null},ot=t=>{t.pointerType==="mouse"&&(pe=it(t),d.domElement.style.cursor=pe?"pointer":"grab")};d.domElement.addEventListener("pointerdown",st),d.domElement.addEventListener("pointerup",at),d.domElement.addEventListener("pointermove",ot);const Gt=()=>{d.setSize(I(),G()),y.aspect=I()/G(),y.updateProjectionMatrix(),ke.forEach(t=>t.resolution.set(I(),G())),T=Ze()},rt=new ResizeObserver(Gt);rt.observe(m);const Le=new m1,Nt=(t,n)=>{if(t.estado==="en taller"||t.estado==="en patio"){const f=y1[t.estado==="en taller"?"taller":"patio"];return{p:W(f.lat,f.lng,Ge).add(new E(f.dx,0,f.dz)),dir:new E(1,0,.3)}}const o=ze[t.ruta];if(!o)return{p:Je.clone(),dir:new E(1,0,0)};const r=ie.clamp(n.f,1e-4,.9999),h=o.getPointAt(r),w=o.getPointAt(Math.min(.9999,r+.002*(n.regreso?-1:1))),g=o.getPointAt(Math.max(1e-4,r-.002*(n.regreso?-1:1)));return{p:h.setY(Ge),dir:w.sub(g).setY(0).normalize()}};U.current={camiones:K,reloj3:Le,volar:Ae,general:()=>T,posDe:t=>{var n;return(n=K.find(o=>o.userData.id===t))==null?void 0:n.position}};const re=new E;let ct,lt=null;const dt=()=>{var k,Y;const t=Le.getElapsedTime(),n=L.current,o=((k=n.reloj)==null?void 0:k.T)??Date.now(),r=!!((Y=n.reloj)!=null&&Y.replay);if(!j&&t<2.8&&!R){const c=1-Math.pow(1-t/2.8,3);y.position.lerpVectors(et,T.p,c)}if(n.sel!==lt)if(lt=n.sel,n.sel){const c=K.find(l=>l.userData.id===n.sel);c&&Ae(c.position,42)}else t>2.8&&Ae(T.t,T.p.distanceTo(T.t));if(R){const c=Math.min(1,(t-R.t0)/R.dur),l=c<.5?4*c*c*c:1-Math.pow(-2*c+2,3)/2;y.position.lerpVectors(R.desdeP,R.aP,l),M.target.lerpVectors(R.desdeT,R.aT,l),c>=1&&(R=null)}const h=y.position.distanceTo(M.target),w=ie.clamp(h/95,.5,2.2),g=j?1:ie.clamp((t-.5)/1.6,0,1),f=n.unidades.find(c=>c.id===n.sel);if(Qe.forEach(c=>{const l=c.tubo.geometry.index.count,C=6*6;c.tubo.geometry.setDrawRange(0,Math.floor(l*g/C)*C),c.halo.geometry.setDrawRange(0,Math.floor(c.halo.geometry.index.count*g/48)*48);const b=!f||f.ruta===c.nombre;c.tubo.material.opacity+=((b?f?1:.55:.12)-c.tubo.material.opacity)*.1,c.halo.material.opacity=c.tubo.material.opacity*(f&&b?.22:.12),c.chispas.forEach(x=>{const $=(t*14/c.largo+x.userData.o)%1;x.position.copy(c.curva.getPointAt($)),x.position.y+=.1,x.material.opacity=g>=1?c.tubo.material.opacity*1.2:0,x.scale.setScalar(1.3*w)})}),ae.scale.setScalar(1+.25*Math.sin(t*2.2)),ae.material.opacity=.55+.3*Math.sin(t*2.2),K.forEach(c=>{const l=c.userData,C=n.unidades.find(fe=>fe.id===l.id);if(!C)return;const b=he(C,o,r);b.sem!==l.sem&&(l.sem=b.sem,l.flash=t);const{p:x,dir:$}=Nt(C,b);if(c.visible=!b.oculto,c.position.lerp(x,c.position.lengthSq()?.25:1),$.lengthSq()){const fe=Math.atan2($.x,$.z);l.cuerpo.rotation.y+=Math.atan2(Math.sin(fe-l.cuerpo.rotation.y),Math.cos(fe-l.cuerpo.rotation.y))*.2}const De=j?1:ie.clamp((t-l.aparece)/.5,0,1),ce=n.sel===l.id,Ht=pe===l.id;c.scale.setScalar(Math.max(.001,(1-Math.pow(1-De,3))*w*(ce?1.35:Ht?1.15:1)));const ue=new me(Ie[b.sem].hex);l.mC.color.lerp(ue,.08),l.mC.emissive.lerp(ue,.08),l.mK.color.lerp(ue.clone().multiplyScalar(.55),.08),l.anillo.material.color.lerp(ue,.08);const Ue=l.flash?Math.max(0,1-(t-l.flash)/1.8):0,Ce=b.sem==="detenida"?.5+.5*Math.sin(t*4+l.id):0;l.mC.emissiveIntensity=.22+Ce*.5+Ue+(ce?.3:0),l.anillo.scale.setScalar(1+Ce*.6+Ue*1.5+(ce?.4:0));const Pe=n.filtro!=="todas"&&n.filtro!==b.sem&&!ce,qt=Pe?.12:1;l.mC.opacity+=(qt-l.mC.opacity)*.15,l.mK.opacity=l.mC.opacity,l.anillo.material.opacity=Pe?0:.3+Ce*.35+Ue*.5+(ce?.3:0),l.fuera=Pe}),n.sel&&!R){const c=K.find(l=>l.userData.id===n.sel);c&&(re.copy(c.position).sub(M.target).multiplyScalar(.12),M.target.add(re),y.position.add(re))}M.update(),d.render(D,y);const X=u.current;if(X){const c=I(),l=G();for(const C of X.children){let b;if(C.dataset.c!==void 0){const x=Oe[+C.dataset.c];b=re.copy(W(x.lat,x.lng,ne+1.6)),C.style.opacity=g<1||h>330&&!x.siempre?0:1}else{const x=K.find(De=>De.userData.id===+C.dataset.u);if(!x)continue;b=re.copy(x.position),b.y+=2.4*x.scale.x;const $=x.visible&&x.scale.x>.3&&!x.userData.fuera&&(C.dataset.fija==="1"||n.sel===x.userData.id||pe===x.userData.id);C.style.opacity=$?1:0}if(b.project(y),b.z>1){C.style.opacity=0;continue}C.style.transform=`translate(-50%,-100%) translate(${(b.x*.5+.5)*c}px,${(-b.y*.5+.5)*l}px)`}}ct=requestAnimationFrame(dt)};return dt(),()=>{cancelAnimationFrame(ct),rt.disconnect(),M.dispose(),d.domElement.removeEventListener("pointerdown",st),d.domElement.removeEventListener("pointerup",at),d.domElement.removeEventListener("pointermove",ot),D.traverse(t=>{var n,o;(o=(n=t.geometry)==null?void 0:n.dispose)==null||o.call(n),(Array.isArray(t.material)?t.material:[t.material]).forEach(r=>{var h,w,g;(w=(h=r==null?void 0:r.map)==null?void 0:h.dispose)==null||w.call(h),(g=r==null?void 0:r.dispose)==null||g.call(r)})}),d.dispose(),m.removeChild(d.domElement),U.current={}}},[]);const[,B]=J.useState(0);J.useEffect(()=>{const m=setInterval(()=>B(d=>d+1),1e3);return()=>clearInterval(m)},[]);const P=()=>{if(e)i(null);else{const m=U.current;if(m.volar){const d=m.general();m.volar(d.t,d.p.distanceTo(d.t))}}},V=(s==null?void 0:s.T)??Date.now();return ee.jsxs("div",{className:"flota3d",ref:S,children:[ee.jsxs("div",{className:"etiquetas-3d",ref:u,"aria-hidden":"true",children:[Oe.map((m,d)=>m.etq?ee.jsx("span",{"data-c":d,className:"etq-ciudad"+(m.n==="Puebla"?" base":""),children:m.n==="Puebla"?"Base · Puebla":m.n},m.n):null),p.map(m=>{const d=he(m,V,s==null?void 0:s.replay),j=["retraso","detenida","taller"].includes(d.sem)?"1":"0";return ee.jsxs("span",{"data-u":m.id,"data-fija":j,className:"etq-3d etq-u "+d.sem,children:["U-",String(m.id).padStart(2,"0"),d.sem!=="ok"?" · "+Ie[d.sem].corto:""]},m.id)})]}),ee.jsx("button",{className:"ver-todo",onClick:P,children:"Ver todo México"}),ee.jsx("p",{className:"ayuda-3d",children:"Arrastra para girar · pellizca o usa la rueda para acercar · toca un camión"})]})}export{P1 as default};
