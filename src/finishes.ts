import * as THREE from 'three';
import elliot from './finishes/elliot.jpg';
import classy from './finishes/jibokdeuk-a18001.jpg';
import wagner from './finishes/wagner-2012-4.jpg';
import everoak from './finishes/everoak.jpg';
import vienBase from './finishes/vien-snow-600x1200.jpg';
import vienPt from './finishes/vien-snow-pt-600x1200.jpg';
import vienFloor from './finishes/vien-snow-600x600.jpg';
import ivoryBase from './finishes/luce-ivory-600x1200.jpg';
import ivoryGv from './finishes/luce-ivory-gv-600x1200.jpg';
import ivoryFloor from './finishes/luce-ivory-600x600.jpg';
import ashBase from './finishes/luce-ash-600x1200.jpg';
import ashGv from './finishes/luce-ash-gv-600x1200.jpg';
import ashFloor from './finishes/luce-ash-600x600.jpg';
import stormPt from './finishes/vien-storm-pt-600x1200.jpg';
import stormFloor from './finishes/vien-storm-600x600.jpg';
import steelPt from './finishes/vien-steel-pt-600x1200.jpg';
import steelFloor from './finishes/vien-steel-600x600.jpg';
import ltIvory from './finishes/lt-ivory-600x1200.jpg';
import posIvory from './finishes/pos-ivory-600x600.jpg';

async function decode(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

const [floor, classyImg, wall, film, vBase, vPt, vFloor, iBase, iGv, iFloor, aBase, aGv, aFloor, sPt, sFloor, tPt, tFloor, ltIv, posIv] = await Promise.all(
  [elliot, classy, wagner, everoak, vienBase, vienPt, vienFloor, ivoryBase, ivoryGv, ivoryFloor, ashBase, ashGv, ashFloor, stormPt, stormFloor, steelPt, steelFloor, ltIvory, posIvory].map(decode));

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

/** 지복득 마루 바람 18 A18001 CLASSY OAK: 판 190 × 1,900 (사이트 규격 14 × 190 × 1,900).
 *  견본 사진(세로결) 한 장에서 판마다 다른 구간을 잘라 8줄 × 2판으로 엇갈려 깐다 */
const cLanes = 8, cWidth = 96, cLength = 960;
export const classySize = [cLanes * .19, 2 * 1.9] as const;
function classyBoards() {
  const c = document.createElement('canvas');
  c.width = cLanes * cWidth; c.height = 2 * cLength;
  const g = c.getContext('2d')!, src = classyImg, cw = 300;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let lane = 0; lane < cLanes; lane++) {
    const x = lane * cWidth, start = ([0, .55, .2, .8, .35, .65, .1, .45][lane]) * cLength;
    // 한 줄에 두 판. 2판 주기로 위·아래에 같은 판을 다시 그려 텍스처 반복 경계에서도 이어진다
    for (let j = 0; j < 2; j++) {
      const sx = Math.floor(rnd() * (src.width - cw)), flip = rnd() < .5;
      const tone = `rgba(${rnd() < .5 ? '255,248,235' : '90,62,35'},${(rnd() * .06).toFixed(3)})`;   // 판마다 미세한 톤 차
      for (const y of [start + j * cLength - 2 * cLength, start + j * cLength]) {
        if (y + cLength <= 0 || y >= c.height) continue;
        g.save();
        if (flip) { g.translate(0, 2 * y + cLength); g.scale(1, -1); }
        g.drawImage(src, sx, 0, cw, src.height, x, y, cWidth, cLength);
        g.restore();
        g.fillStyle = tone; g.fillRect(x, y, cWidth, cLength);
        g.fillStyle = 'rgba(75,52,31,.30)';
        g.fillRect(x, y, cWidth, .6); g.fillRect(x, y, .6, cLength);
      }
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

/** 타일 한 장 사진에 줄눈(2 mm)을 둘러 w × h m 반복 텍스처로. UV는 월드 m 단위로 깐다 */
function tileSheet(image: HTMLImageElement | HTMLCanvasElement, w: number, h: number, grout = '#d9d3c8') {
  const c = document.createElement('canvas');
  c.width = image.width; c.height = image.height;
  const g = c.getContext('2d')!;
  g.drawImage(image, 0, 0);
  const t = Math.max(2, Math.round(c.width * .002 / w));
  g.fillStyle = grout;
  g.fillRect(0, 0, c.width, t / 2); g.fillRect(0, c.height - t / 2, c.width, t / 2);
  g.fillRect(0, 0, t / 2, c.height); g.fillRect(c.width - t / 2, 0, t / 2, c.height);
  const map = sample(c);
  map.repeat.set(1 / w, 1 / h);
  return map;
}

const tileSet = (base: HTMLImageElement | HTMLCanvasElement, point: HTMLImageElement | HTMLCanvasElement, floor: HTMLImageElement | HTMLCanvasElement) =>
  ({ base: tileSheet(base, .6, 1.2), point: tileSheet(point, .6, 1.2), floor: tileSheet(floor, .6, .6) });

// Swatch coverage and relief are estimates. The photos contain no height data.
export const finishes = {
  floor: sample(boards()),
  classy: sample(classyBoards()),
  wall: sample(wall, .28),
  film: sample(film, 1.22),
  // 신성그룹 VIEN SNOW (중국산 포쉐린, 600×1200 · 600×600). 벽은 세로 시공
};

/** 안방 욕실 타일 후보 (신성그룹 홈페이지 패턴도). 벽 600×1200 세로, 바닥 600×600. 포인트(PT·GV)는 가는 줄 홈 */
export const ensuiteTiles = {
  vien: tileSet(vBase, vPt, vFloor),
  luceAsh: tileSet(aBase, aGv, aFloor),
  luceIvory: tileSet(iBase, iGv, iFloor),
};

/** 현관 바닥: 신성그룹 LT IVORY 600×1200 (중국산, 아이보리 슬레이트 결). 사진 가로가 1,200 */
export const entryTile = tileSheet(ltIv, 1.2, .6, '#b3aa98');

/** 베란다·세탁실 바닥: 신성그룹 POS IVORY 600×600 (중국산, 아이보리 그레이 콘크리트 결) */
export const serviceTile = tileSheet(posIv, .6, .6, '#a39e95');

/** 공용 욕실 타일 후보 (신성그룹 VIEN, 중국산): 벽 전체 PT 600×1200 세로, 바닥 기본 600×600 */
export const bathTiles = {
  storm: { point: tileSheet(sPt, .6, 1.2, '#8f8a84'), floor: tileSheet(sFloor, .6, .6, '#8f8a84') },
  steel: { point: tileSheet(tPt, .6, 1.2, '#6f6863'), floor: tileSheet(tFloor, .6, .6, '#6f6863') },
};
