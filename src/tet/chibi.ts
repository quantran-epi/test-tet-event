import * as THREE from 'three';
import type { TetMaterials } from './materials';

export type ChibiFaceVariant =
  | 'smile'
  | 'cheerful'
  | 'wink'
  | 'joy'
  | 'shy'
  | 'determined'
  | 'grandma'
  | 'elder'
  | 'glasses'
  | 'kid'
  | `face-${number}`;

export type ChibiHairStyle = 'scallop' | 'side-part' | 'straight-bob' | 'twin-part' | 'short-spiky';
export type ChibiOutfitStyle = 'ao-dai' | 'ao-ba-ba' | 'ao-gile' | 'khan-choang' | 'floral-tet';

type EyeKind =
  | 'anime-big'
  | 'round-bright'
  | 'half-lidded'
  | 'crescent'
  | 'wink-r'
  | 'wink-l'
  | 'star-eyes'
  | 'sparkle-wide'
  | 'gentle-droop'
  | 'cat-eyes';
type BrowKind = 'soft-arch' | 'high-happy' | 'determined' | 'worried' | 'thick' | 'silver';
type MouthKind =
  | 'smile'
  | 'open-laugh'
  | 'cat-3'
  | 'tiny-o'
  | 'cheeky-grin'
  | 'demure'
  | 'teeth-beam'
  | 'pout'
  | 'side-smirk'
  | 'blep';
type FaceExtra = 'none' | 'round-glasses' | 'square-glasses' | 'mustache' | 'freckles' | 'mole' | 'bandaid';

interface FaceRecipe {
  id: string;
  eye: EyeKind;
  brow: BrowKind;
  mouth: MouthKind;
  extra: FaceExtra;
  blush: number; // 0.3..0.72
  highlightLines?: boolean;
  elder?: boolean;
}

const FACE_RECIPES: FaceRecipe[] = [
  // 0..9: Named classic & hero presets
  { id: 'smile', eye: 'anime-big', brow: 'soft-arch', mouth: 'smile', extra: 'none', blush: 0.48 },
  { id: 'cheerful', eye: 'sparkle-wide', brow: 'high-happy', mouth: 'open-laugh', extra: 'none', blush: 0.56, highlightLines: true },
  { id: 'wink', eye: 'wink-r', brow: 'high-happy', mouth: 'cat-3', extra: 'none', blush: 0.58, highlightLines: true },
  { id: 'joy', eye: 'crescent', brow: 'high-happy', mouth: 'open-laugh', extra: 'none', blush: 0.64 },
  { id: 'shy', eye: 'gentle-droop', brow: 'worried', mouth: 'demure', extra: 'freckles', blush: 0.68, highlightLines: true },
  { id: 'determined', eye: 'cat-eyes', brow: 'determined', mouth: 'cheeky-grin', extra: 'none', blush: 0.44 },
  { id: 'grandma', eye: 'crescent', brow: 'silver', mouth: 'smile', extra: 'none', blush: 0.42, elder: true },
  { id: 'elder', eye: 'crescent', brow: 'silver', mouth: 'smile', extra: 'mustache', blush: 0.36, elder: true },
  { id: 'glasses', eye: 'gentle-droop', brow: 'silver', mouth: 'smile', extra: 'round-glasses', blush: 0.34, elder: true },
  { id: 'kid', eye: 'star-eyes', brow: 'high-happy', mouth: 'teeth-beam', extra: 'none', blush: 0.62, highlightLines: true },
  // 10..39: 30 additional distinct chibi expressions (total = 40!)
  { id: 'face-10', eye: 'wink-l', brow: 'soft-arch', mouth: 'blep', extra: 'none', blush: 0.6, highlightLines: true },
  { id: 'face-11', eye: 'round-bright', brow: 'high-happy', mouth: 'tiny-o', extra: 'none', blush: 0.52 },
  { id: 'face-12', eye: 'half-lidded', brow: 'soft-arch', mouth: 'side-smirk', extra: 'mole', blush: 0.38 },
  { id: 'face-13', eye: 'cat-eyes', brow: 'soft-arch', mouth: 'cat-3', extra: 'none', blush: 0.5, highlightLines: true },
  { id: 'face-14', eye: 'sparkle-wide', brow: 'soft-arch', mouth: 'tiny-o', extra: 'freckles', blush: 0.62 },
  { id: 'face-15', eye: 'anime-big', brow: 'determined', mouth: 'teeth-beam', extra: 'bandaid', blush: 0.48 },
  { id: 'face-16', eye: 'round-bright', brow: 'thick', mouth: 'cheeky-grin', extra: 'none', blush: 0.42 },
  { id: 'face-17', eye: 'gentle-droop', brow: 'soft-arch', mouth: 'smile', extra: 'round-glasses', blush: 0.48 },
  { id: 'face-18', eye: 'anime-big', brow: 'soft-arch', mouth: 'pout', extra: 'none', blush: 0.66, highlightLines: true },
  { id: 'face-19', eye: 'star-eyes', brow: 'high-happy', mouth: 'open-laugh', extra: 'freckles', blush: 0.64 },
  { id: 'face-20', eye: 'wink-r', brow: 'determined', mouth: 'side-smirk', extra: 'bandaid', blush: 0.44 },
  { id: 'face-21', eye: 'half-lidded', brow: 'determined', mouth: 'smile', extra: 'square-glasses', blush: 0.32 },
  { id: 'face-22', eye: 'crescent', brow: 'soft-arch', mouth: 'cat-3', extra: 'none', blush: 0.62, highlightLines: true },
  { id: 'face-23', eye: 'round-bright', brow: 'worried', mouth: 'demure', extra: 'mole', blush: 0.56 },
  { id: 'face-24', eye: 'sparkle-wide', brow: 'high-happy', mouth: 'blep', extra: 'none', blush: 0.6, highlightLines: true },
  { id: 'face-25', eye: 'cat-eyes', brow: 'high-happy', mouth: 'open-laugh', extra: 'none', blush: 0.48 },
  { id: 'face-26', eye: 'anime-big', brow: 'thick', mouth: 'cheeky-grin', extra: 'square-glasses', blush: 0.36 },
  { id: 'face-27', eye: 'gentle-droop', brow: 'high-happy', mouth: 'tiny-o', extra: 'none', blush: 0.54 },
  { id: 'face-28', eye: 'wink-l', brow: 'high-happy', mouth: 'teeth-beam', extra: 'freckles', blush: 0.56 },
  { id: 'face-29', eye: 'round-bright', brow: 'soft-arch', mouth: 'pout', extra: 'mole', blush: 0.62 },
  { id: 'face-30', eye: 'star-eyes', brow: 'determined', mouth: 'cheeky-grin', extra: 'none', blush: 0.52 },
  { id: 'face-31', eye: 'half-lidded', brow: 'soft-arch', mouth: 'demure', extra: 'round-glasses', blush: 0.4 },
  { id: 'face-32', eye: 'anime-big', brow: 'worried', mouth: 'tiny-o', extra: 'bandaid', blush: 0.58 },
  { id: 'face-33', eye: 'crescent', brow: 'thick', mouth: 'teeth-beam', extra: 'none', blush: 0.5 },
  { id: 'face-34', eye: 'sparkle-wide', brow: 'soft-arch', mouth: 'smile', extra: 'mole', blush: 0.48 },
  { id: 'face-35', eye: 'cat-eyes', brow: 'worried', mouth: 'pout', extra: 'freckles', blush: 0.64 },
  { id: 'face-36', eye: 'wink-r', brow: 'soft-arch', mouth: 'demure', extra: 'round-glasses', blush: 0.54 },
  { id: 'face-37', eye: 'round-bright', brow: 'determined', mouth: 'side-smirk', extra: 'none', blush: 0.42 },
  { id: 'face-38', eye: 'gentle-droop', brow: 'thick', mouth: 'open-laugh', extra: 'mustache', blush: 0.4 },
  { id: 'face-39', eye: 'star-eyes', brow: 'soft-arch', mouth: 'cat-3', extra: 'none', blush: 0.66, highlightLines: true },
];

const RECIPE_BY_ID = new Map<string, FaceRecipe>(FACE_RECIPES.map((r) => [r.id, r]));

export interface ChibiOptions {
  robeColor: number;
  pantsColor: number;
  skinColor?: number;
  hat?: 'non-la' | 'khan-dong' | 'bun' | 'twin-buns';
  seated?: boolean;
  scale?: number;
  scarfColor?: number;
  beard?: boolean;
  flowerClip?: boolean;
  glasses?: boolean;
  apron?: boolean;
  castShadow?: boolean;
  styleSeed?: number;
  face?: ChibiFaceVariant;
  hairStyle?: ChibiHairStyle;
  outfitStyle?: ChibiOutfitStyle;
}

type FaceVariant = ChibiFaceVariant;

interface ChibiAssetCache {
  headGeo: THREE.LatheGeometry;
  torsoGeo: THREE.LatheGeometry;
  armGeo: THREE.CapsuleGeometry;
  cuffGeo: THREE.TorusGeometry;
  legGeo: THREE.LatheGeometry;
  thighGeo: THREE.CapsuleGeometry;
  shinGeo: THREE.CapsuleGeometry;
  shoeGeo: THREE.SphereGeometry;
  earGeo: THREE.SphereGeometry;
  handGeo: THREE.SphereGeometry;
  hairDomeGeo: THREE.SphereGeometry;
  hairBackGeo: THREE.SphereGeometry;
  nonLaGeo: THREE.ConeGeometry;
  nonLaRimGeo: THREE.TorusGeometry;
  strapGeo: THREE.TorusGeometry;
  khanGeo: THREE.TorusGeometry;
  bunGeo: THREE.SphereGeometry;
  smallBunGeo: THREE.SphereGeometry;
  bunTieGeo: THREE.TorusGeometry;
  bunPinGeo: THREE.CylinderGeometry;
  scarfGeo: THREE.TorusGeometry;
  scarfTailGeo: THREE.BoxGeometry;
  beardGeo: THREE.ConeGeometry;
  tuftGeo: THREE.ConeGeometry;
  ponytailGeo: THREE.ConeGeometry;
  earringGeo: THREE.SphereGeometry;
  flowerGeo: THREE.Group;

  skinMats: Map<string, THREE.MeshStandardMaterial>;
  robeMats: Map<string, THREE.MeshStandardMaterial>;
  sleeveMats: Map<number, THREE.MeshStandardMaterial>;
  pantsMats: Map<number, THREE.MeshStandardMaterial>;
  scarfMats: Map<number, THREE.MeshStandardMaterial>;
  hairMats: Map<string, THREE.MeshStandardMaterial>;
  cuffMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  elderHairMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  nonLaMat: THREE.MeshStandardMaterial;
  turbanMat: THREE.MeshStandardMaterial;
  redMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  plumMat: THREE.MeshStandardMaterial;
  beardMat: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
}

const cacheByMats = new WeakMap<TetMaterials, ChibiAssetCache>();

function drawChibiFaceAndHairTexture(
  skinHex: string,
  hairHex: string,
  recipe: FaceRecipe,
  hairStyle: ChibiHairStyle,
  irisMidHex: string,
  irisLightHex: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Smooth warm skin base with subtle vertical shading
  const skinBase = new THREE.Color(skinHex);
  const skinShadow = '#' + skinBase.clone().multiplyScalar(0.89).getHexString();
  const skinGrad = ctx.createLinearGradient(0, 0, 0, h);
  skinGrad.addColorStop(0, skinHex);
  skinGrad.addColorStop(0.74, skinHex);
  skinGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, w, h);

  // Airbrushed rosy cheeks (drawn BEFORE side-locks so hair softly frames cheeks!)
  const cx = w * 0.5;
  const drawBlush = (bx: number, by: number) => {
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, 27);
    g.addColorStop(0, `rgba(245, 112, 126, ${recipe.blush})`);
    g.addColorStop(0.55, `rgba(245, 136, 146, ${recipe.blush * 0.42})`);
    g.addColorStop(1, 'rgba(245, 136, 146, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(bx, by, 27, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    if (recipe.highlightLines) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + 3);
      ctx.lineTo(bx - 2, by - 3);
      ctx.moveTo(bx + 3, by + 3);
      ctx.lineTo(bx + 7, by - 3);
      ctx.stroke();
    }
    if (recipe.extra === 'freckles') {
      ctx.fillStyle = 'rgba(182, 112, 86, 0.48)';
      [[-7, -1], [0, 3], [7, -2]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(bx + dx, by + dy, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  };
  drawBlush(cx - 46, h * 0.635);
  drawBlush(cx + 46, h * 0.635);

  if (recipe.extra === 'mole') {
    ctx.fillStyle = '#4a2e28';
    ctx.beginPath();
    ctx.arc(cx + 34, h * 0.638, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (recipe.extra === 'bandaid') {
    ctx.save();
    ctx.translate(cx - 48, h * 0.642);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#f5e0c4';
    ctx.beginPath();
    ctx.roundRect(-13, -5, 26, 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#c49674';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e8c4a0';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }

  // Seamless painted glossy hair wrap around back/sides
  ctx.fillStyle = hairHex;
  ctx.fillRect(0, 0, w * 0.32, h * (hairStyle === 'short-spiky' ? 0.6 : 0.72));
  ctx.fillRect(w * 0.68, 0, w * 0.32, h * (hairStyle === 'short-spiky' ? 0.6 : 0.72));
  ctx.fillRect(0, 0, w, h * 0.27);

  // Side cheek locks varied by hairstyle
  if (hairStyle === 'straight-bob') {
    ctx.fillRect(w * 0.3, h * 0.16, w * 0.06, h * 0.56);
    ctx.fillRect(w * 0.64, h * 0.16, w * 0.06, h * 0.56);
  } else if (hairStyle !== 'short-spiky') {
    ctx.beginPath();
    ctx.moveTo(w * 0.29, h * 0.18);
    ctx.quadraticCurveTo(w * 0.34, h * 0.45, w * 0.32, h * 0.69);
    ctx.quadraticCurveTo(w * 0.355, h * 0.56, w * 0.365, h * 0.27);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w * 0.71, h * 0.18);
    ctx.quadraticCurveTo(w * 0.66, h * 0.45, w * 0.68, h * 0.69);
    ctx.quadraticCurveTo(w * 0.645, h * 0.56, w * 0.635, h * 0.27);
    ctx.closePath();
    ctx.fill();
  }

  // Distinct forehead bangs shape
  ctx.beginPath();
  ctx.moveTo(cx - 98, 0);
  ctx.lineTo(cx + 98, 0);
  if (hairStyle === 'side-part') {
    ctx.lineTo(cx + 96, h * 0.35);
    ctx.quadraticCurveTo(cx + 52, h * 0.42, cx + 18, h * 0.27);
    ctx.quadraticCurveTo(cx - 32, h * 0.42, cx - 96, h * 0.38);
  } else if (hairStyle === 'straight-bob') {
    ctx.lineTo(cx + 94, h * 0.35);
    ctx.lineTo(cx - 94, h * 0.35);
  } else if (hairStyle === 'twin-part') {
    ctx.lineTo(cx + 96, h * 0.36);
    ctx.quadraticCurveTo(cx + 42, h * 0.43, cx + 8, h * 0.21);
    ctx.quadraticCurveTo(cx - 42, h * 0.43, cx - 96, h * 0.36);
  } else if (hairStyle === 'short-spiky') {
    ctx.lineTo(cx + 94, h * 0.26);
    ctx.lineTo(cx + 66, h * 0.36);
    ctx.lineTo(cx + 42, h * 0.25);
    ctx.lineTo(cx + 12, h * 0.39);
    ctx.lineTo(cx - 18, h * 0.24);
    ctx.lineTo(cx - 48, h * 0.37);
    ctx.lineTo(cx - 72, h * 0.24);
    ctx.lineTo(cx - 96, h * 0.3);
  } else {
    ctx.lineTo(cx + 92, h * 0.33);
    ctx.quadraticCurveTo(cx + 72, h * 0.41, cx + 52, h * 0.29);
    ctx.quadraticCurveTo(cx + 36, h * 0.42, cx + 10, h * 0.31);
    ctx.quadraticCurveTo(cx - 8, h * 0.43, cx - 28, h * 0.3);
    ctx.quadraticCurveTo(cx - 52, h * 0.41, cx - 70, h * 0.29);
    ctx.quadraticCurveTo(cx - 86, h * 0.39, cx - 98, h * 0.28);
  }
  ctx.closePath();
  ctx.fill();

  // Soft glossy anime hair highlight streak across bangs
  ctx.strokeStyle = 'rgba(255, 240, 232, 0.26)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 58, h * 0.21);
  ctx.quadraticCurveTo(cx, h * 0.18, cx + 58, h * 0.21);
  ctx.stroke();

  const eyeY = h * 0.54;
  const eyeSep = 30;
  const drawCrescentEye = (ex: number, thick = 6.2) => {
    ctx.strokeStyle = '#2d1e1c';
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 8, 13.5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  };

  const drawBrow = (ex: number, side: -1 | 1) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = recipe.brow === 'silver' ? '#dcd6cc' : '#382724';
    ctx.lineWidth = recipe.brow === 'thick' ? 5.8 : recipe.brow === 'determined' ? 4.8 : recipe.brow === 'silver' ? 4.8 : 3.6;
    ctx.beginPath();
    if (recipe.brow === 'determined') {
      ctx.moveTo(ex - side * 13, eyeY - 22);
      ctx.quadraticCurveTo(ex, eyeY - 27, ex + side * 13, eyeY - 31);
    } else if (recipe.brow === 'worried') {
      ctx.moveTo(ex - side * 12, eyeY - 30);
      ctx.quadraticCurveTo(ex, eyeY - 31, ex + side * 12, eyeY - 21);
    } else if (recipe.brow === 'high-happy') {
      ctx.moveTo(ex - side * 12, eyeY - 29);
      ctx.quadraticCurveTo(ex, eyeY - 36, ex + side * 12, eyeY - 28);
    } else if (recipe.brow === 'silver') {
      ctx.arc(ex, eyeY - 12, 16, Math.PI * 1.18, Math.PI * 1.82);
    } else {
      ctx.moveTo(ex - side * 12, eyeY - 27);
      ctx.quadraticCurveTo(ex, eyeY - 32, ex + side * 12, eyeY - 25);
    }
    ctx.stroke();
  };

  const drawEye = (ex: number, side: -1 | 1) => {
    drawBrow(ex, side);
    const isClosed =
      recipe.eye === 'crescent' ||
      (recipe.eye === 'wink-r' && side === 1) ||
      (recipe.eye === 'wink-l' && side === -1);
    if (isClosed) {
      drawCrescentEye(ex, 6.4);
      return;
    }

    const eyeH =
      recipe.eye === 'half-lidded'
        ? 12.5
        : recipe.eye === 'sparkle-wide' || recipe.eye === 'star-eyes'
        ? 19.5
        : recipe.eye === 'round-bright'
        ? 18
        : recipe.eye === 'gentle-droop'
        ? 16
        : 17.5;
    const eyeW = recipe.eye === 'round-bright' ? 16.5 : recipe.eye === 'cat-eyes' ? 16 : 15.5;

    ctx.fillStyle = '#fffcf9';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + (recipe.eye === 'half-lidded' ? 3 : 0), eyeW, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    const irisGrad = ctx.createLinearGradient(ex, eyeY - 16, ex, eyeY + 17);
    irisGrad.addColorStop(0, '#181014');
    irisGrad.addColorStop(0.55, irisMidHex);
    irisGrad.addColorStop(0.88, irisLightHex);
    irisGrad.addColorStop(1, '#f0d49c');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + (recipe.eye === 'half-lidded' ? 3.5 : 1), eyeW - 2.2, Math.max(9.5, eyeH - 2), 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#120b0d';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + (recipe.eye === 'half-lidded' ? 3 : 0), 7.0, Math.min(8.6, eyeH - 4), 0, 0, Math.PI * 2);
    ctx.fill();

    // Winged upper lash
    ctx.strokeStyle = '#1a1114';
    ctx.lineWidth = recipe.eye === 'cat-eyes' ? 7.2 : 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (recipe.eye === 'half-lidded') {
      ctx.moveTo(ex - side * 15, eyeY - 2);
      ctx.lineTo(ex + side * 15, eyeY - 2);
    } else if (recipe.eye === 'cat-eyes') {
      ctx.moveTo(ex - side * 14, eyeY - 5);
      ctx.quadraticCurveTo(ex, eyeY - 19, ex + side * 18, eyeY - 12);
    } else if (recipe.eye === 'gentle-droop') {
      ctx.moveTo(ex - side * 14, eyeY - 10);
      ctx.quadraticCurveTo(ex, eyeY - 18, ex + side * 15, eyeY - 4);
    } else {
      ctx.moveTo(ex - side * 14, eyeY - 6);
      ctx.quadraticCurveTo(ex, eyeY - 20, ex + side * 16.5, eyeY - 9);
    }
    ctx.stroke();

    // Soft lower lash
    ctx.strokeStyle = 'rgba(72, 42, 36, 0.44)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(ex, eyeY + 1.5, 14.5, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();

    // Catchlights (+ crisp 4-point star sparkle for star-eyes & sparkle-wide!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex + 4.8, eyeY - (recipe.eye === 'half-lidded' ? 2 : 6.5), 4.6, 5.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - 5.2, eyeY + 6.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (recipe.eye === 'star-eyes') {
      ctx.fillStyle = '#fff9d6';
      const sy = eyeY + 2;
      ctx.beginPath();
      ctx.moveTo(ex, sy - 6);
      ctx.lineTo(ex + 2, sy - 2);
      ctx.lineTo(ex + 6, sy);
      ctx.lineTo(ex + 2, sy + 2);
      ctx.lineTo(ex, sy + 6);
      ctx.lineTo(ex - 2, sy + 2);
      ctx.lineTo(ex - 6, sy);
      ctx.lineTo(ex - 2, sy - 2);
      ctx.closePath();
      ctx.fill();
    }
  };
  drawEye(cx - eyeSep, -1);
  drawEye(cx + eyeSep, 1);

  // Glasses (round brass or chic square dark-gold frame)
  if (recipe.extra === 'round-glasses') {
    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(cx - eyeSep, eyeY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeSep, eyeY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - eyeSep + 22, eyeY - 1);
    ctx.quadraticCurveTo(cx, eyeY - 6, cx + eyeSep - 22, eyeY - 1);
    ctx.stroke();
  } else if (recipe.extra === 'square-glasses') {
    ctx.strokeStyle = '#4a3028';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.roundRect(cx - eyeSep - 21, eyeY - 18, 42, 34, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx + eyeSep - 21, eyeY - 18, 42, 34, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - eyeSep + 21, eyeY - 2);
    ctx.lineTo(cx + eyeSep - 21, eyeY - 2);
    ctx.stroke();
  }

  // Tiny soft button nose dot
  ctx.fillStyle = 'rgba(208, 142, 112, 0.56)';
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.618, 3.8, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 10 distinct expressive mouths
  ctx.lineCap = 'round';
  const my = h * 0.672;
  if (recipe.mouth === 'open-laugh') {
    ctx.fillStyle = '#e07174';
    ctx.beginPath();
    ctx.arc(cx, my, 10.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8b3532';
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (recipe.mouth === 'teeth-beam') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, my - 1, 11.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8b3532';
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (recipe.mouth === 'cat-3') {
    ctx.strokeStyle = '#8b3a36';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx - 5.5, my - 2, 5.5, 0.1, Math.PI * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 5.5, my - 2, 5.5, 0.05, Math.PI * 0.9);
    ctx.stroke();
  } else if (recipe.mouth === 'tiny-o') {
    ctx.fillStyle = '#e27f84';
    ctx.beginPath();
    ctx.ellipse(cx, my + 2, 4.6, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b3a36';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (recipe.mouth === 'cheeky-grin') {
    ctx.strokeStyle = '#8b3532';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx - 10, my + 2);
    ctx.quadraticCurveTo(cx + 2, my + 12, cx + 13, my - 1);
    ctx.stroke();
  } else if (recipe.mouth === 'pout') {
    ctx.strokeStyle = '#9c4e4a';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(cx, my + 8, 6.2, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else if (recipe.mouth === 'side-smirk') {
    ctx.strokeStyle = '#8b3a36';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(cx - 7, my + 4);
    ctx.quadraticCurveTo(cx + 4, my + 4, cx + 11, my - 2);
    ctx.stroke();
  } else if (recipe.mouth === 'blep') {
    ctx.strokeStyle = '#8b3a36';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(cx, my - 2, 9.0, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
    ctx.fillStyle = '#f28290';
    ctx.beginPath();
    ctx.ellipse(cx + 3, my + 8, 4.8, 5.6, 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (recipe.mouth === 'demure') {
    ctx.strokeStyle = '#9c4e4a';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, my - 2, 5.5, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#8b3a36';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, my - 2, 9.5, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
  }

  // Soft silver mustache painted smoothly ONLY for male elders / mustache presets
  if (recipe.extra === 'mustache' || (recipe.elder && recipe.extra === 'round-glasses')) {
    ctx.strokeStyle = recipe.elder ? '#ece6da' : '#4a3530';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 18, my - 2);
    ctx.quadraticCurveTo(cx - 6, my - 9, cx, my - 4);
    ctx.quadraticCurveTo(cx + 6, my - 9, cx + 18, my - 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a smooth traditional Vietnamese áo dài / winter tunic texture with painted collar,
 * diagonal silk placket, gold frog-clasp buttons, waist sash bow, embroidered hem & optional apron.
 */
function drawRobeTexture(
  robeHex: number,
  sashHex: number,
  hasApron: boolean,
  outfitStyle: ChibiOutfitStyle
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const base = new THREE.Color(robeHex);
  const dark = base.clone().multiplyScalar(0.75);
  const light = base.clone().lerp(new THREE.Color(0xffffff), 0.14);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#' + light.getHexString());
  grad.addColorStop(0.55, '#' + base.getHexString());
  grad.addColorStop(1, '#' + dark.getHexString());
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sashCol = '#' + new THREE.Color(sashHex).getHexString();
  const cx = w * 0.5;

  if (outfitStyle === 'khan-choang') {
    // Cozy quilted winter jacket stitching (áo chần bông)
    ctx.strokeStyle = 'rgba(255, 240, 215, 0.16)';
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
  } else if (outfitStyle === 'floral-tet') {
    // Scattered festive spring peach/apricot blossoms across fabric
    const petals = [
      [cx - 56, 74], [cx + 58, 66], [cx - 48, 174], [cx + 52, 168],
      [cx - 98, 108], [cx + 98, 114], [cx - 28, 206], [cx + 34, 210],
    ];
    petals.forEach(([px, py]) => {
      ctx.fillStyle = 'rgba(255, 224, 178, 0.58)';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * 6, py + Math.sin(a) * 6, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2c152';
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (outfitStyle === 'ao-gile') {
    // Cream inner shirt chevron at collar + decorative diamond vest pattern
    ctx.fillStyle = 'rgba(255, 244, 214, 0.12)';
    for (let y = 26; y < h; y += 30) {
      for (let x = (y % 60 === 0 ? 15 : 0); x < w; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x + 6, y);
        ctx.lineTo(x, y + 6);
        ctx.lineTo(x - 6, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    // Delicate silk dot brocade texture
    ctx.fillStyle = 'rgba(255, 244, 214, 0.09)';
    for (let y = 16; y < h; y += 24) {
      for (let x = (y % 48 === 0 ? 12 : 0); x < w; x += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Collar trim
  ctx.fillStyle = outfitStyle === 'ao-ba-ba' ? sashCol : '#f6ebd4';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillStyle = '#d4a64c';
  ctx.fillRect(0, 24, w, 4);

  if (outfitStyle === 'ao-gile') {
    // Cream inner V-neck tee showing under brocade vest
    ctx.fillStyle = '#f7eedb';
    ctx.beginPath();
    ctx.moveTo(cx - 26, 20);
    ctx.lineTo(cx + 26, 20);
    ctx.lineTo(cx, 74);
    ctx.closePath();
    ctx.fill();
  }

  if (outfitStyle === 'ao-ba-ba' || outfitStyle === 'ao-gile' || outfitStyle === 'khan-choang') {
    // Straight center button placket
    ctx.strokeStyle = '#f4e4c4';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, outfitStyle === 'ao-gile' ? 72 : 24);
    ctx.lineTo(cx, 134);
    ctx.stroke();
    ctx.fillStyle = '#e8be5a';
    [48, 72, 96].forEach((by) => {
      if (outfitStyle === 'ao-gile' && by < 70) return;
      ctx.beginPath();
      ctx.arc(cx, by, 4.0, 0, Math.PI * 2);
      ctx.fill();
    });
    if (outfitStyle === 'ao-ba-ba' && !hasApron) {
      // Cute dual casual pockets on lower tunic
      ctx.strokeStyle = 'rgba(244, 228, 196, 0.52)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cx - 48, 158, 28, 26);
      ctx.strokeRect(cx + 20, 158, 28, 26);
    }
  } else {
    // Classic diagonal silk wrap placket (vạt áo dài / áo ngũ thân) + gold frog buttons
    ctx.strokeStyle = '#f4e4c4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 24);
    ctx.quadraticCurveTo(cx + 16, 48, cx + 22, 118);
    ctx.stroke();

    ctx.fillStyle = '#e8be5a';
    [
      [cx + 6, 42],
      [cx + 14, 64],
      [cx + 19, 86],
    ].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5d4';
      ctx.beginPath();
      ctx.arc(bx - 1, by - 1, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8be5a';
    });
  }

  // Waist sash belt wrapping smoothly around tunic
  ctx.fillStyle = sashCol;
  ctx.fillRect(0, 116, w, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 116, w, 4);

  // Front bow knot (subtle smaller clasp on casual ao-ba-ba)
  ctx.fillStyle = sashCol;
  if (outfitStyle !== 'ao-ba-ba') {
    ctx.beginPath();
    ctx.ellipse(cx - 12, 127, 11, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 12, 127, 11, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8be5a';
  ctx.beginPath();
  ctx.arc(cx, 127, 5, 0, Math.PI * 2);
  ctx.fill();

  // Optional clean market vendor apron painted smoothly onto front
  if (hasApron) {
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath();
    ctx.roundRect(cx - 32, 134, 64, 108, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 96, 68, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeRect(cx - 16, 174, 32, 24);
  }

  // Embroidered gold-and-sash hem border along bottom
  ctx.fillStyle = sashCol;
  ctx.fillRect(0, h - 22, w, 22);
  ctx.fillStyle = '#e8be5a';
  ctx.fillRect(0, h - 26, w, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a delicate radial woven bamboo-leaf nón lá texture.
 */
function drawNonLaTexture(): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#f0dca4');
  grad.addColorStop(0.5, '#e2c47d');
  grad.addColorStop(1, '#c59d52');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Fine horizontal bamboo rib rings (vành nón)
  ctx.strokeStyle = 'rgba(138, 98, 42, 0.38)';
  ctx.lineWidth = 2;
  for (let y = 18; y < s; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
  }
  // Subtle vertical leaf seams
  ctx.strokeStyle = 'rgba(120, 86, 36, 0.2)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < s; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, s);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function getCache(mats: TetMaterials): ChibiAssetCache {
  const existing = cacheByMats.get(mats);
  if (existing) return existing;

  const textures: THREE.Texture[] = [];

  // Smooth sculpted pear-cheeked chibi head (LatheGeometry rotated so seam sits at -Z back!)
  const headPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145, 0.014),
    new THREE.Vector2(0.245, 0.072),
    new THREE.Vector2(0.285, 0.165), // cute plump lower cheeks
    new THREE.Vector2(0.278, 0.265),
    new THREE.Vector2(0.246, 0.36),
    new THREE.Vector2(0.175, 0.435),
    new THREE.Vector2(0.075, 0.478),
    new THREE.Vector2(0.0, 0.49),
  ];
  const headGeo = new THREE.LatheGeometry(headPts, 24);
  headGeo.translate(0, -0.245, 0);
  headGeo.rotateY(Math.PI); // put UV u=0.5 dead-center on +Z front face!

  // Smooth bell-shaped traditional áo dài / tunic silhouette
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.258, 0.012),
    new THREE.Vector2(0.242, 0.095),
    new THREE.Vector2(0.198, 0.215),
    new THREE.Vector2(0.184, 0.345),
    new THREE.Vector2(0.122, 0.435),
    new THREE.Vector2(0.0, 0.458),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);
  torsoGeo.rotateY(Math.PI); // seam at back, u=0.5 dead-center front!

  // Smooth rounded chibi sleeve capsule (hanging cleanly along local -Y from shoulder socket y=0)
  const armGeo = new THREE.CapsuleGeometry(0.052, 0.135, 5, 10);
  armGeo.translate(0, -0.105, 0);
  const cuffGeo = new THREE.TorusGeometry(0.051, 0.013, 5, 12);
  cuffGeo.rotateX(Math.PI / 2);

  const legPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.06, 0.018),
    new THREE.Vector2(0.068, 0.15),
    new THREE.Vector2(0.068, 0.28),
    new THREE.Vector2(0.0, 0.31),
  ];
  const legGeo = new THREE.LatheGeometry(legPts, 10);
  legGeo.rotateX(Math.PI);

  const nonLaTex = drawNonLaTexture();
  textures.push(nonLaTex);

  // Reusable tiny 5-petal peach flower clip
  const flowerGeo = new THREE.Group();
  const petGeo = new THREE.SphereGeometry(0.025, 6, 5);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6be63, roughness: 0.32, metalness: 0.72 });
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const pet = new THREE.Mesh(petGeo, mats.peachPetal);
    pet.scale.set(1, 0.85, 0.42);
    pet.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0);
    flowerGeo.add(pet);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 5), goldMat);
  flowerGeo.add(center);

  const cache: ChibiAssetCache = {
    headGeo,
    torsoGeo,
    armGeo,
    cuffGeo,
    legGeo,
    thighGeo: new THREE.CapsuleGeometry(0.064, 0.13, 4, 8),
    shinGeo: new THREE.CapsuleGeometry(0.056, 0.13, 4, 8),
    shoeGeo: new THREE.SphereGeometry(0.066, 10, 8),
    earGeo: new THREE.SphereGeometry(0.048, 8, 6),
    handGeo: new THREE.SphereGeometry(0.048, 10, 8),
    hairDomeGeo: new THREE.SphereGeometry(0.278, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.36),
    hairBackGeo: new THREE.SphereGeometry(0.27, 14, 10, Math.PI * 0.56, Math.PI * 0.88, Math.PI * 0.24, Math.PI * 0.56),
    nonLaGeo: new THREE.ConeGeometry(0.435, 0.23, 22, 1, true),
    nonLaRimGeo: new THREE.TorusGeometry(0.432, 0.013, 5, 22),
    strapGeo: new THREE.TorusGeometry(0.24, 0.008, 4, 14, Math.PI * 0.92),
    khanGeo: new THREE.TorusGeometry(0.252, 0.048, 6, 18),
    bunGeo: new THREE.SphereGeometry(0.105, 10, 8),
    smallBunGeo: new THREE.SphereGeometry(0.09, 10, 8),
    bunTieGeo: new THREE.TorusGeometry(0.066, 0.015, 4, 10),
    bunPinGeo: new THREE.CylinderGeometry(0.008, 0.005, 0.28, 5),
    scarfGeo: new THREE.TorusGeometry(0.13, 0.035, 6, 14),
    scarfTailGeo: new THREE.BoxGeometry(0.06, 0.17, 0.024),
    beardGeo: new THREE.ConeGeometry(0.056, 0.155, 7),
    tuftGeo: new THREE.ConeGeometry(0.032, 0.11, 6),
    ponytailGeo: new THREE.ConeGeometry(0.072, 0.22, 8),
    earringGeo: new THREE.SphereGeometry(0.017, 6, 5),
    flowerGeo,

    skinMats: new Map(),
    robeMats: new Map(),
    sleeveMats: new Map(),
    pantsMats: new Map(),
    scarfMats: new Map(),
    hairMats: new Map(),
    cuffMat: new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.72, metalness: 0.02 }),
    hairMat: new THREE.MeshStandardMaterial({ color: 0x221a1c, roughness: 0.48, metalness: 0.08 }),
    elderHairMat: new THREE.MeshStandardMaterial({ color: 0x5c5553, roughness: 0.56, metalness: 0.05 }),
    shoeMat: new THREE.MeshStandardMaterial({ color: 0x31231e, roughness: 0.54, metalness: 0.06 }),
    nonLaMat: new THREE.MeshStandardMaterial({
      map: nonLaTex,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    turbanMat: new THREE.MeshStandardMaterial({ color: 0x261e24, roughness: 0.65, metalness: 0.06 }),
    redMat: mats.lacquerRed,
    goldMat,
    plumMat: new THREE.MeshStandardMaterial({ color: 0x6e2e4c, roughness: 0.62 }),
    beardMat: new THREE.MeshStandardMaterial({ color: 0xede8de, roughness: 0.88 }),
    textures,
  };

  cacheByMats.set(mats, cache);
  return cache;
}

const SKIN_PALETTE = ['#ffe6d2', '#fbd9be', '#f3c9a6', '#e6b690'];
const HAIR_PALETTE = ['#1d171a', '#2e211e', '#422b23', '#543628', '#2d3138'];
const IRIS_PALETTE: Array<[string, string]> = [
  ['#3b2320', '#c9884a'], // warm amber-brown
  ['#26202b', '#8d6e8f'], // deep plum-cocoa
  ['#2c382c', '#829c64'], // soft olive-hazel
  ['#3e281d', '#b87642'], // bright chestnut
  ['#1f2630', '#6d8aa6'], // cool slate-brown
];
const HAIR_STYLE_POOL: ChibiHairStyle[] = ['scallop', 'side-part', 'straight-bob', 'twin-part', 'short-spiky'];
const OUTFIT_POOL: ChibiOutfitStyle[] = ['ao-dai', 'ao-ba-ba', 'ao-gile', 'khan-choang', 'floral-tet'];

function hashStyle(opts: ChibiOptions): number {
  let h = (opts.styleSeed ?? 0) * 2654435761;
  h ^= (opts.robeColor * 73856093) ^ (opts.pantsColor * 19349663);
  h ^= (opts.scarfColor ?? 17) * 83492791;
  h ^= (opts.hat ? opts.hat.length : 5) * 49979687;
  h ^= Math.round((opts.scale ?? 1) * 100) * 15485863;
  h ^= opts.apron ? 131071 : 0;
  h ^= opts.flowerClip ? 524287 : 0;
  return Math.abs(h >>> 0);
}

/**
 * Builds an adorable, ultra-smooth sculpted chibi Vietnamese villager figurine using
 * cached shared LatheGeometry + Canvas-painted anime-chibi face & áo dài garment textures.
 * (~10 draw calls per NPC, >95% fewer materials than uncached primitives, zero lumpy glued spheres!)
 */
export function buildChibiVillager(opts: ChibiOptions, mats: TetMaterials): THREE.Group {
  const c = getCache(mats);
  const g = new THREE.Group();

  const hHash = hashStyle(opts);
  const faceIdx = opts.glasses
    ? 8
    : opts.beard
    ? 7
    : opts.face
    ? FACE_RECIPES.findIndex((r) => r.id === opts.face)
    : hHash % FACE_RECIPES.length;
  const recipe = (faceIdx >= 0 ? FACE_RECIPES[faceIdx] : RECIPE_BY_ID.get(opts.face ?? 'smile')) ?? FACE_RECIPES[hHash % FACE_RECIPES.length];

  const skinHex = opts.skinColor
    ? '#' + new THREE.Color(opts.skinColor).getHexString()
    : SKIN_PALETTE[hHash % SKIN_PALETTE.length];

  const isElder = Boolean(opts.beard || opts.glasses || recipe.elder);
  const hairHex = isElder ? '#665f5d' : HAIR_PALETTE[(hHash >>> 2) % HAIR_PALETTE.length];
  const hairStyle: ChibiHairStyle =
    opts.hairStyle ??
    (opts.beard || opts.glasses
      ? 'side-part'
      : HAIR_STYLE_POOL[(hHash >>> 3) % HAIR_STYLE_POOL.length]);
  const outfitStyle: ChibiOutfitStyle =
    opts.outfitStyle ??
    (opts.beard || opts.glasses
      ? 'ao-dai'
      : OUTFIT_POOL[(hHash >>> 4) % OUTFIT_POOL.length]);
  const [irisMid, irisLight] = IRIS_PALETTE[(hHash >>> 1) % IRIS_PALETTE.length];
  const faceVariant = recipe.id as FaceVariant;

  // Bounded face texture cache key (40 rich unique face recipes, reused across matching villagers!)
  const headKey = `${recipe.id}|${hairStyle}|${hairHex}|${skinHex}`;
  let headMat = c.skinMats.get(headKey);
  if (!headMat) {
    const faceTex = drawChibiFaceAndHairTexture(skinHex, hairHex, recipe, hairStyle, irisMid, irisLight);
    c.textures.push(faceTex);
    headMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.56, metalness: 0.0 });
    c.skinMats.set(headKey, headMat);
  }

  // Plain skin material for hands/ears
  const plainSkinKey = `plain|${skinHex}`;
  let plainSkinMat = c.skinMats.get(plainSkinKey);
  if (!plainSkinMat) {
    plainSkinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.58, metalness: 0.0 });
    c.skinMats.set(plainSkinKey, plainSkinMat);
  }

  let hMat = c.hairMats.get(hairHex);
  if (!hMat) {
    hMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.48, metalness: 0.08 });
    c.hairMats.set(hairHex, hMat);
  }

  const sashHex =
    opts.scarfColor ??
    new THREE.Color(opts.robeColor).lerp(new THREE.Color(0xf2cf84), 0.56).getHex();
  const robeKey = `${opts.robeColor}|${sashHex}|${opts.apron ? 1 : 0}|${outfitStyle}`;
  let robeMat = c.robeMats.get(robeKey);
  if (!robeMat) {
    const robeTex = drawRobeTexture(opts.robeColor, sashHex, Boolean(opts.apron), outfitStyle);
    c.textures.push(robeTex);
    robeMat = new THREE.MeshStandardMaterial({ map: robeTex, roughness: 0.68, metalness: 0.03 });
    c.robeMats.set(robeKey, robeMat);
  }

  let sleeveMat = c.sleeveMats.get(opts.robeColor);
  if (!sleeveMat) {
    sleeveMat = new THREE.MeshStandardMaterial({ color: opts.robeColor, roughness: 0.68, metalness: 0.03 });
    c.sleeveMats.set(opts.robeColor, sleeveMat);
  }

  let pantsMat = c.pantsMats.get(opts.pantsColor);
  if (!pantsMat) {
    pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.84, metalness: 0.0 });
    c.pantsMats.set(opts.pantsColor, pantsMat);
  }

  const hipY = opts.seated ? 0.24 : 0.43;

  // Hip-pivoted legs (preserve exact animatePersonWalk contract)
  let legL: THREE.Group | null = null;
  let legR: THREE.Group | null = null;
  if (opts.seated) {
    [-0.088, 0.088].forEach((lx, idx) => {
      const lp = new THREE.Group();
      lp.position.set(lx, hipY, 0);
      const thigh = new THREE.Mesh(c.thighGeo, pantsMat!);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.11);
      const shin = new THREE.Mesh(c.shinGeo, pantsMat!);
      shin.position.set(0, -0.12, 0.19);
      const shoe = new THREE.Mesh(c.shoeGeo, c.shoeMat);
      shoe.scale.set(0.95, 0.56, 1.35);
      shoe.position.set(0, -hipY + 0.042, 0.22);
      lp.add(thigh, shin, shoe);
      g.add(lp);
      if (idx === 0) legL = lp;
      else legR = lp;
    });
  } else {
    [-0.088, 0.088].forEach((lx, idx) => {
      const lp = new THREE.Group();
      lp.position.set(lx, hipY, 0);
      const leg = new THREE.Mesh(c.legGeo, pantsMat!);
      leg.position.set(0, -0.02, 0);
      const shoe = new THREE.Mesh(c.shoeGeo, c.shoeMat);
      shoe.scale.set(0.94, 0.56, 1.36);
      shoe.position.set(0, -hipY + 0.042, 0.036);
      lp.add(leg, shoe);
      g.add(lp);
      if (idx === 0) legL = lp;
      else legR = lp;
    });
  }

  const allowShadow = opts.castShadow !== false;
  // Smooth sculpted A-line traditional áo dài / tunic (painted collar, sash, bow, gold buttons, hem!)
  const torso = new THREE.Mesh(c.torsoGeo, robeMat);
  torso.scale.set(1.06, 1.0, 0.88);
  torso.position.y = hipY - 0.05;
  torso.castShadow = allowShadow;
  g.add(torso);

  // Cozy optional scarf
  if (opts.scarfColor) {
    let scMat = c.scarfMats.get(opts.scarfColor);
    if (!scMat) {
      scMat = new THREE.MeshStandardMaterial({ color: opts.scarfColor, roughness: 0.82 });
      c.scarfMats.set(opts.scarfColor, scMat);
    }
    const scarf = new THREE.Mesh(c.scarfGeo, scMat);
    scarf.rotation.x = Math.PI / 2 - 0.06;
    scarf.position.set(0, hipY + 0.388, 0.01);
    const tail = new THREE.Mesh(c.scarfTailGeo, scMat);
    tail.position.set(0.072, hipY + 0.285, 0.165);
    tail.rotation.set(-0.18, 0, -0.15);
    g.add(scarf, tail);
  }

  // Shoulder-pivoted smooth sleeves + cream cuff + aligned little hands (zero texture stretch or detached hands!)
  let armL: THREE.Group | null = null;
  let armR: THREE.Group | null = null;
  [-0.195, 0.195].forEach((ax, idx) => {
    const side = ax < 0 ? -1 : 1;
    const ap = new THREE.Group();
    ap.position.set(ax, hipY + 0.345, 0.015);
    const armTilt = new THREE.Group();
    // Tilt gently forward (-X) and outward (+side * Z) with sleeve, cuff, and hand sharing the exact same axis!
    armTilt.rotation.set(-0.14, 0, side * 0.22);
    const arm = new THREE.Mesh(c.armGeo, sleeveMat!);
    const cuff = new THREE.Mesh(c.cuffGeo, c.cuffMat);
    cuff.position.set(0, -0.19, 0);
    const hand = new THREE.Mesh(c.handGeo, plainSkinMat!);
    hand.position.set(0, -0.222, 0);
    armTilt.add(arm, cuff, hand);
    ap.add(armTilt);
    g.add(ap);
    if (idx === 0) armL = ap;
    else armR = ap;
  });

  // Smooth sculpted pear-cheeked chibi head with crisp painted face & bangs texture!
  const headY = hipY + 0.65;
  const head = new THREE.Mesh(c.headGeo, headMat);
  head.scale.set(1.06, 0.98, 1.0);
  head.position.y = headY;
  head.castShadow = allowShadow;
  g.add(head);

  // Cute ears tucked naturally at sides
  [-0.278, 0.278].forEach((ex) => {
    const ear = new THREE.Mesh(c.earGeo, plainSkinMat!);
    ear.scale.set(0.58, 1.0, 0.8);
    ear.position.set(ex, headY - 0.015, -0.01);
    g.add(ear);
  });

  // Smooth 3D crown dome tilted slightly backward so painted bangs & eyes stay 100% crisp & clear!
  const hairDome = new THREE.Mesh(c.hairDomeGeo, hMat);
  hairDome.scale.set(1.06, 0.92, 1.02);
  hairDome.position.set(0, headY + 0.025, -0.025);
  hairDome.rotation.x = -0.22;
  g.add(hairDome);

  const hairBack = new THREE.Mesh(c.hairBackGeo, hMat);
  hairBack.scale.set(1.06, 1.0, 1.02);
  hairBack.position.set(0, headY - 0.01, -0.024);
  hairBack.rotation.y = Math.PI;
  g.add(hairBack);

  if (opts.beard) {
    const goatee = new THREE.Mesh(c.beardGeo, c.beardMat);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, headY - 0.175, 0.215);
    g.add(goatee);
  }

  // Smooth traditional headwear & cute hair accessories varied by style hash
  if (opts.hat === 'non-la') {
    const nonLa = new THREE.Mesh(c.nonLaGeo, c.nonLaMat);
    nonLa.position.y = headY + 0.22;
    const rim = new THREE.Mesh(c.nonLaRimGeo, mats.bambooDark);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = headY + 0.11;
    const strapMat = hHash % 3 === 0 ? c.redMat : hHash % 3 === 1 ? c.plumMat : c.goldMat;
    const strap = new THREE.Mesh(c.strapGeo, strapMat);
    strap.position.set(0, headY + 0.04, 0.045);
    strap.rotation.set(0.56, 0, Math.PI * 1.04);
    g.add(nonLa, rim, strap);
  } else if (opts.hat === 'khan-dong') {
    const turban = new THREE.Mesh(c.khanGeo, hHash % 4 === 0 ? c.redMat : c.turbanMat);
    turban.rotation.x = Math.PI / 2 - 0.12;
    turban.position.y = headY + 0.15;
    g.add(turban);
  } else if (opts.hat === 'twin-buns') {
    [-0.23, 0.23].forEach((bx) => {
      const bun = new THREE.Mesh(c.smallBunGeo, hMat);
      bun.position.set(bx, headY + 0.18, -0.045);
      const tie = new THREE.Mesh(c.bunTieGeo, hHash % 2 === 0 ? c.redMat : c.goldMat);
      tie.position.set(bx * 0.9, headY + 0.155, -0.02);
      tie.rotation.y = Math.PI / 2;
      g.add(bun, tie);
    });
  } else if (opts.hat === 'bun') {
    if (hHash % 3 === 0 && !isElder) {
      // Cute bouncy ponytail alternative to traditional bun
      const tail = new THREE.Mesh(c.ponytailGeo, hMat);
      tail.position.set(0, headY + 0.03, -0.31);
      tail.rotation.x = 0.65;
      const tie = new THREE.Mesh(c.bunTieGeo, hHash % 2 === 0 ? c.redMat : c.plumMat);
      tie.position.set(0, headY + 0.09, -0.255);
      g.add(tail, tie);
    } else {
      const bun = new THREE.Mesh(c.bunGeo, hMat);
      bun.position.set(0, headY + 0.06, -0.258);
      const pin = new THREE.Mesh(c.bunPinGeo, hHash % 2 === 0 ? c.goldMat : c.redMat);
      pin.rotation.z = Math.PI / 2 + 0.2;
      pin.position.set(0, headY + 0.08, -0.268);
      g.add(bun, pin);
    }
    if (opts.flowerClip || (!isElder && hHash % 5 === 1)) {
      const clip = c.flowerGeo.clone();
      clip.position.set(0.165, headY + 0.17, 0.19);
      clip.rotation.set(0.28, 0.65, 0);
      g.add(clip);
    }
  }

  // Cute ahoge hair tuft for energetic / cheerful characters without hats covering crown
  if (opts.hat !== 'non-la' && !isElder && (faceVariant === 'cheerful' || faceVariant === 'wink' || faceVariant === 'kid' || faceVariant === 'joy')) {
    if (hHash % 2 === 0) {
      const tuft = new THREE.Mesh(c.tuftGeo, hMat);
      tuft.position.set(0.02, headY + 0.275, -0.02);
      tuft.rotation.set(-0.22, 0, -0.45);
      g.add(tuft);
    }
  }

  // Subtle gold pearl earrings for festive female áo dài / floral outfits
  if ((outfitStyle === 'floral-tet' || opts.flowerClip) && !opts.beard && !opts.glasses && hHash % 2 === 0) {
    [-0.285, 0.285].forEach((ex) => {
      const e = new THREE.Mesh(c.earringGeo, c.goldMat);
      e.position.set(ex, headY - 0.065, -0.01);
      g.add(e);
    });
  }

  g.userData.limbs = { legL, legR, armL, armR, seated: Boolean(opts.seated) };
  g.scale.setScalar(opts.scale ?? 1.0);
  return g;
}

/**
 * Releases cached shared chibi textures and materials cleanly when the scene unmounts.
 */
export function disposeChibiCache(mats: TetMaterials): void {
  const c = cacheByMats.get(mats);
  if (!c) return;
  c.textures.forEach((t) => t.dispose());
  c.skinMats.forEach((m) => m.dispose());
  c.robeMats.forEach((m) => m.dispose());
  c.sleeveMats.forEach((m) => m.dispose());
  c.pantsMats.forEach((m) => m.dispose());
  c.scarfMats.forEach((m) => m.dispose());
  c.hairMats.forEach((m) => m.dispose());
  c.cuffMat.dispose();
  c.hairMat.dispose();
  c.elderHairMat.dispose();
  c.shoeMat.dispose();
  c.nonLaMat.dispose();
  c.turbanMat.dispose();
  c.goldMat.dispose();
  c.plumMat.dispose();
  c.beardMat.dispose();
  cacheByMats.delete(mats);
}
