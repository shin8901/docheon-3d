import * as THREE from 'three';
import elliot from './finishes/elliot.jpg';
import wagner from './finishes/wagner-2012-4.jpg';
import everoak from './finishes/everoak.jpg';

async function decode(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

const [floor, wall, film] = await Promise.all([elliot, wagner, everoak].map(decode));

// The manufacturer's square preview contains 14 rows with 1/4-board offsets.
// Use one joint-free stretch per row, then stagger seven lanes of two boards.
const lanes = 7, width = 72, length = 752;
export const floorSize = [lanes * .23, 2 * 2.42] as const;
function boards() {
  const c = document.createElement('canvas');
  c.width = lanes * width;
  c.height = 2 * length;
  const g = c.getContext('2d')!;
  g.translate(c.width,0);
  g.rotate(Math.PI / 2);
  for (let row = 0; row < 14; row++) {
    const lane = row % lanes, y = lane * width;
    const start = (Math.floor(row / lanes) + lane % 4 / 4) * length;
    const joint = (row % 4 || 4) * floor.width * 3 / 16;
    // Wrap across the source image boundary at the original plank ends.
    const sy = Math.round(row * floor.height / 14) + 2;
    for (const x of [start, start - 2 * length]) {
      if (x + length <= 0) continue;
      const split = Math.round((1 - joint / (floor.width * .75)) * length);
      if (split) g.drawImage(floor, joint + 2, sy, split * .99, 67, x,y,split,width);
      g.drawImage(floor, 0,sy,joint - 2,67,x+split,y,length-split,width);
      g.fillStyle = 'rgba(75,52,31,.30)';
      g.fillRect(x,y,length,.55);
      g.fillRect(x,y,.55,width);
    }
  }
  return c;
}

function sample(image: HTMLImageElement | HTMLCanvasElement, span?: number) {
  const map = new THREE.Texture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = span ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
  if (span) map.repeat.setScalar(1 / span);
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

// Swatch coverage and relief are estimates. The photos contain no height data.
export const finishes = {
  floor: sample(boards()),
  wall: sample(wall, .28),
  film: sample(film, 1.22),
};
