import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Local +X faces the table. Metres, approximate joinery.
export function wishbone(frame: THREE.Material, cord: THREE.Material) {
  const chair = new THREE.Group();
  chair.name = 'CH24';
  const V = THREE.Vector3;
  function add(name: string, geometry: THREE.BufferGeometry, material = frame) {
    const part = new THREE.Mesh(geometry, material);
    part.name = name;
    part.castShadow = part.receiveShadow = true;
    chair.add(part);
    return part;
  }
  function rail(name: string, r: number, ...points: THREE.Vector3[]) {
    const path = new THREE.CatmullRomCurve3(points);
    add(name, new THREE.TubeGeometry(path, points.length * 6, r, 12));
  }
  add('페이퍼코드', new RoundedBoxGeometry(.414,.036,.456,4,.016),cord).position.set(.008,.432,0);
  const arm = (s: number) => new V(.132,.694,s*.254);
  const rear = (s: number) => new V(-.195,.723,s*.211);
  const fork = (s: number) => new V(-.253,.741,s*.089);
  const center = new V(-.267,.744,0);
  const side = (s: number) => [arm(s),new V(-.064,.702,s*.255),rear(s),fork(s)];
  rail('등받이와 팔걸이',.016,...side(-1),center,...side(1).reverse());
  const joint = new V(-.23,.57,0);
  rail('등판',.018,new V(-.195,.41,0),joint);
  for (const s of [-1,1]) {
    rail('Y자 등판',.013,joint,new V(-.24,.646,s*.028),fork(s));
    const frontLow = new V(.198,.205,s*.204), backLow = new V(-.19,.205,s*.189);
    const front = new V(.185,.413,s*.209), back = new V(-.177,.413,s*.195);
    rail('앞다리',.014,new V(.21,.001,s*.201),frontLow,front,new V(.163,.58,s*.234),arm(s));
    rail('뒷다리',.015,new V(-.21,.002,s*.19),backLow,back,rear(s));
    rail('가로대',.01,frontLow,backLow);
    rail('좌판 받침',.017,front,back);
    rail('횡대',.011,new V(0,.205,s*.197),new V(0,.205,0));
    rail('좌판 테두리',.017,new V(s*.193,.416,-.21),new V(s*.193,.416,.21));
  }
  return chair;
}
