import * as THREE from 'three';

export interface VendorSpeakerInput {
  anchor: THREE.Object3D;
  kind: string;
  label: string;
}

export interface ShopperSpeakerInput {
  anchor: THREE.Object3D;
  getContext: () => { browsing: boolean; kind: string; label: string };
}

export interface ChatSpeaker {
  anchor: THREE.Object3D;
  kind: 'vendor' | 'shopper';
  yOffset: number;
  textures: THREE.CanvasTexture[];
  getShopperContext?: () => { browsing: boolean; kind: string; label: string };
}

export interface ChatBubblesHandle {
  group: THREE.Group;
  update: (elapsed: number, dt: number, showShoppers: boolean) => void;
  dispose: () => void;
}

const VENDOR_LINES_BY_LABEL: Record<string, string[]> = {
  'BÁNH CHƯNG': ['Bánh chưng xanh nóng hổi!', 'Xôi gấc đỏ dẻo thơm đây!'],
  'GIÒ CHẢ': ['Giò lụa gói lá chuối tươi!', 'Nem rán, giò chả mới làm!'],
  'CÂU ĐỐI': ['Cụ cho chữ Phúc, Lộc, Thọ!', 'Câu đối đỏ đón xuân sang!'],
  'MỨT TẾT': ['Mứt gừng, mứt sen thơm lắm!', 'Hạt dưa đỏ mời bác xem!'],
  'GÀ LUỘC': ['Gà trống thiến cúng Giao thừa!', 'Thịt đông trong veo ngon lắm!'],
  'RAU CỦ': ['Lá dong gói bánh xanh mướt!', 'Dưa hành, củ kiệu mới về!'],
  'ĐỒ MÃ': ['Hương vòng, nến đỏ đón xuân!', 'Đồ lễ cúng gia tiên đủ cả!'],
  'BÁT ĐĨA': ['Gốm men lam Bát Tràng đây!', 'Ấm trà xuân đẹp lắm ạ!'],
  'HOA ĐÀO': ['Đào Nhật Tân nở rộ đẹp quá!', 'Cành đào phai chơi Tết nha!'],
  'ĐÈN LỒNG': ['Đèn lồng lụa đỏ đón Tết!', 'Treo đèn rước lộc đầu năm!'],
  'ĐÈN LỤA': ['Đèn lụa thủ công đẹp lắm!', 'Ánh đèn xuân ấm áp cả nhà!'],
  'HOA CÚC': ['Cúc vàng rực rỡ ngày xuân!', 'Chậu cúc nở đúng Giao thừa!'],
  'DƯA HẤU': ['Dưa hấu đỏ ngọt lịm đây!', 'Dưa tròn căng lấy lộc đầu năm!'],
  'TÒ HE': ['Tò he nặn tay đủ màu đây!', 'Bé chọn con giống nào nào?'],
  'LÌ XÌ': ['Bao lì xì đỏ lấy hên đi!', 'Lì xì chữ vàng may mắn lắm!'],
  'TRÀ SEN': ['Trà sen thơm ngát mời thử!', 'Ấm trà sen đón khách xuân!'],
  'TRÀ HOA': ['Trà hoa thơm dịu ngày Tết!', 'Mời bác thưởng chén trà xuân!'],
  'NÓN LÁ': ['Nón lá chằm tay trắng tinh!', 'Đội nón lá du xuân đẹp lắm!'],
  'BÁNH GAI': ['Bánh gai dẻo thơm mới ra lò!'],
  'BÁNH TÉT': ['Bánh tét gói chặt thơm lừng!'],
  'NEM CHUA': ['Nem chua lá chuối ngon lắm!'],
  'MỨT GỪNG': ['Mứt gừng cay ấm ngày đông!'],
  'MỨT SEN': ['Mứt sen trần ngọt thanh lắm!'],
  'BÁNH KẸO': ['Bánh kẹo Tết đủ loại đây!'],
  'QUẤT CẢNH': ['Quất cảnh sai quả vàng ươm!', 'Chậu quất lộc lá đầy cành!'],
  'QUẤT XUÂN': ['Quất xuân quả mọng đỏ rực!'],
  'RƯỢU XUÂN': ['Rượu bầu nếp cái hoa vàng!'],
  'HOA MAI': ['Mai vàng nở rộ đón xuân!'],
  'HƯƠNG TRẦM': ['Hương trầm thơm dịu đêm 30!'],
  'GỐM SỨ': ['Bát đĩa gốm sứ Bát Tràng!'],
};

const VENDOR_LINES_BY_KIND: Record<string, string[]> = {
  'banh-chung': ['Bánh chưng xanh nóng hổi!'],
  'gio-cha': ['Giò lụa, nem rán tươi ngon!'],
  'cau-doi': ['Cụ cho chữ Phúc, Lộc, Thọ!'],
  'banh-keo': ['Mứt Tết thơm ngon mời xem!'],
  'ga-thit': ['Gà trống thiến cúng Giao thừa!'],
  'rau-cu': ['Dưa hành, lá dong tươi mới!'],
  'do-ma': ['Hương vòng, nến đỏ đón xuân!'],
  'bat-dia': ['Gốm men lam Bát Tràng đây!'],
  dao: ['Đào Nhật Tân nở rộ đẹp quá!'],
};

const FALLBACK_VENDOR_LINES = ['Mời bác ghé xem hàng Tết!'];

const SHOPPER_LINES_BY_LABEL: Record<string, string[]> = {
  'BÁNH CHƯNG': ['Lấy cháu 2 cái bánh chưng!', 'Bánh này gói kỹ quá cô ơi!'],
  'GIÒ CHẢ': ['Cắt giúp cháu nửa cân giò lụa!', 'Nem rán còn nóng không ạ?'],
  'CÂU ĐỐI': ['Cho cháu xin chữ Lộc nha!', 'Cụ viết giúp cháu câu đối đỏ!'],
  'MỨT TẾT': ['Mẹ dặn mua thêm mứt gừng!', 'Lấy cháu gói hạt dưa đỏ!'],
  'GÀ LUỘC': ['Chọn giúp cháu con gà trống đẹp!', 'Gà ta này cúng Giao thừa hợp quá!'],
  'RAU CỦ': ['Lá dong xanh đẹp quá cô!', 'Bán cháu mớ hành muối nha!'],
  'ĐỒ MÃ': ['Lấy cháu 2 vòng hương trầm!', 'Cho cháu thêm cặp nến đỏ!'],
  'BÁT ĐĨA': ['Bộ ấm chén này đẹp quá!', 'Men lam Bát Tràng nhìn sang ghê!'],
  'HOA ĐÀO': ['Cành đào này bao nhiêu ạ?', 'Đào bích này nở đúng Tết nhỉ!'],
  'ĐÈN LỒNG': ['Lấy cháu đôi đèn lồng đỏ!', 'Đèn lụa này treo hiên đẹp quá!'],
  'ĐÈN LỤA': ['Màu đèn lụa ấm áp quá!', 'Bác bớt chút nhé cháu lấy đôi!'],
  'HOA CÚC': ['Chậu cúc này bao nhiêu bác?', 'Hoa cúc vàng tươi rực rỡ quá!'],
  'DƯA HẤU': ['Chọn giúp cháu quả dưa đỏ nhé!', 'Quả này tròn đều đẹp lắm!'],
  'TÒ HE': ['Chú nặn cháu con rồng vàng đi!', 'Con giống này xinh quá ạ!'],
  'LÌ XÌ': ['Lấy cháu 2 xấp bao lì xì đỏ!', 'Mẫu lì xì chữ Phúc đẹp ghê!'],
  'TRÀ SEN': ['Gói cháu 2 lạng trà sen!', 'Trà thơm quá cô ơi!'],
  'TRÀ HOA': ['Lấy cháu hộp trà hoa đón khách!'],
  'NÓN LÁ': ['Nón lá này trắng đẹp quá!', 'Đội đi chợ Tết hợp lắm nha!'],
  'BÁNH GAI': ['Cho cháu 5 cái bánh gai nha!'],
  'BÁNH TÉT': ['Bánh tét này dẻo thơm quá!'],
  'NEM CHUA': ['Lấy cháu 2 chục nem chua!'],
  'MỨT GỪNG': ['Cho cháu thêm lạng mứt gừng!'],
  'MỨT SEN': ['Mứt sen này ngọt thanh vừa ăn!'],
  'BÁNH KẸO': ['Bánh kẹo Tết nhiều món quá!'],
  'QUẤT CẢNH': ['Chậu quất này đẹp ghê!', 'Quất sai quả lộc lá quá bác!'],
  'QUẤT XUÂN': ['Chậu quất này bao nhiêu ạ?'],
  'RƯỢU XUÂN': ['Lấy cháu 1 bầu rượu nếp nhé!'],
  'HOA MAI': ['Cành mai vàng rực đẹp quá!'],
  'HƯƠNG TRẦM': ['Bán cháu bó hương trầm thơm!'],
  'GỐM SỨ': ['Bộ bát này men đẹp quá!'],
};

const SHOPPER_LINES_BY_KIND: Record<string, string[]> = {
  'banh-chung': ['Lấy cháu 2 cái bánh chưng!'],
  'gio-cha': ['Cắt giúp cháu ít giò chả!'],
  'cau-doi': ['Cho cháu xin chữ Lộc nha!'],
  'banh-keo': ['Mẹ dặn mua thêm mứt Tết!'],
  'ga-thit': ['Chọn giúp cháu con gà đẹp!'],
  'rau-cu': ['Lá dong xanh đẹp quá!'],
  'do-ma': ['Lấy cháu ít hương nến nhé!'],
  'bat-dia': ['Bát đĩa gốm đẹp quá!'],
  dao: ['Cành đào này bao nhiêu ạ?'],
  'hoa-cuc': ['Chậu cúc này bao nhiêu ạ?'],
  'hoa-mai': ['Cành mai này nở đẹp ghê!'],
  'quat-canh': ['Chậu quất này đẹp ghê!'],
  'dua-hau': ['Chọn giúp cháu quả dưa đỏ!'],
  'den-long': ['Lấy cháu đôi đèn lồng đỏ!'],
  'li-xi': ['Lấy cháu xấp bao lì xì đỏ!'],
  'to-he': ['Chú nặn cháu con tò he nha!'],
  'tra-sen': ['Gói cháu ít trà thơm nhé!'],
  'non-la': ['Nón lá này xinh quá!'],
  'ruou-bau': ['Lấy cháu bầu rượu xuân!'],
};

const SHOPPER_FALLBACK_LINES = [
  'Bác bớt chút nhé!',
  'Năm mới an khang nha!',
  'Tết đến rồi vui quá!',
  'Đồ Tết năm nay phong phú ghê!',
];

function drawBubbleTexture(text: string, isVendor: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.font = '600 28px "Be Vietnam Pro", system-ui, -apple-system, sans-serif';
    const textW = Math.min(440, ctx.measureText(text).width);
    const bw = Math.max(210, textW + 58);
    const bh = 74;
    const bx = (canvas.width - bw) / 2;
    const by = 22;
    const r = 24;

    ctx.save();
    ctx.shadowColor = 'rgba(20, 12, 6, 0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    ctx.beginPath();
    ctx.moveTo(bx + r, by);
    ctx.lineTo(bx + bw - r, by);
    ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
    ctx.lineTo(bx + bw, by + bh - r);
    ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
    ctx.lineTo(canvas.width / 2 + 13, by + bh);
    ctx.lineTo(canvas.width / 2, by + bh + 18);
    ctx.lineTo(canvas.width / 2 - 13, by + bh);
    ctx.lineTo(bx + r, by + bh);
    ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
    ctx.lineTo(bx, by + r);
    ctx.quadraticCurveTo(bx, by, bx + r, by);
    ctx.closePath();

    ctx.fillStyle = isVendor ? 'rgba(255, 246, 224, 0.96)' : 'rgba(255, 255, 252, 0.96)';
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isVendor ? 'rgba(182, 74, 42, 0.65)' : 'rgba(94, 72, 54, 0.42)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = isVendor ? '#692416' : '#2d241e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, by + bh / 2 + 1, bw - 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface BubbleSlot {
  sprite: THREE.Sprite;
  speaker: ChatSpeaker | null;
  phase: 'active' | 'cooldown';
  timer: number;
  duration: number;
  age: number;
  preferredKind: 'vendor' | 'shopper' | 'any';
  lastSpeakerIdx: number;
}

const _wp = new THREE.Vector3();

/**
 * Manages at most 3 gently fading Vietnamese speech bubbles floating above random
 * market vendors (strictly matched to each vendor's stall signboard & goods!) and shoppers.
 */
export function createMarketChatBubbles(
  vendors: VendorSpeakerInput[],
  shoppers: ShopperSpeakerInput[]
): ChatBubblesHandle {
  const group = new THREE.Group();
  group.name = 'market-chat-bubbles';

  // Cache texture per unique (text, isVendor) key so we never duplicate canvas renders
  const textureCache = new Map<string, THREE.CanvasTexture>();
  const getTex = (text: string, isVendor: boolean): THREE.CanvasTexture => {
    const key = `${isVendor ? 'V' : 'S'}:${text}`;
    let tex = textureCache.get(key);
    if (!tex) {
      tex = drawBubbleTexture(text, isVendor);
      textureCache.set(key, tex);
    }
    return tex;
  };

  const getShopperTexturesForStall = (kind: string, label: string): THREE.CanvasTexture[] => {
    const labelKey = label.trim().toUpperCase();
    const lines =
      SHOPPER_LINES_BY_LABEL[labelKey] ??
      SHOPPER_LINES_BY_KIND[kind] ??
      SHOPPER_FALLBACK_LINES;
    return lines.map((line) => getTex(line, false));
  };

  const fallbackShopperTextures = SHOPPER_FALLBACK_LINES.map((line) => getTex(line, false));

  const speakers: ChatSpeaker[] = [
    ...vendors.map((v) => {
      const labelKey = v.label.trim().toUpperCase();
      const lines =
        VENDOR_LINES_BY_LABEL[labelKey] ??
        VENDOR_LINES_BY_KIND[v.kind] ??
        FALLBACK_VENDOR_LINES;
      return {
        anchor: v.anchor,
        kind: 'vendor' as const,
        yOffset: 1.78,
        textures: lines.map((line) => getTex(line, true)),
      };
    }),
    ...shoppers.map((sh) => ({
      anchor: sh.anchor,
      kind: 'shopper' as const,
      yOffset: 1.66,
      textures: fallbackShopperTextures,
      getShopperContext: sh.getContext,
    })),
  ];

  const defaultTex = Array.from(textureCache.values())[0];
  const slotPrefs: Array<'vendor' | 'shopper' | 'any'> = ['vendor', 'shopper', 'any'];
  const slots: BubbleSlot[] = slotPrefs.map((pref, idx) => {
    const mat = new THREE.SpriteMaterial({
      map: defaultTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.35, 0.66, 1);
    sprite.renderOrder = 25 + idx;
    sprite.visible = false;
    group.add(sprite);
    return {
      sprite,
      speaker: null,
      phase: 'cooldown',
      timer: idx * 1.4 + 0.35,
      duration: 4.5,
      age: 0,
      preferredKind: pref,
      lastSpeakerIdx: -1,
    };
  });

  function pickSpeaker(slot: BubbleSlot, showShoppers: boolean): { speaker: ChatSpeaker; idx: number } | null {
    const candidates: Array<{ speaker: ChatSpeaker; idx: number }> = [];
    for (let i = 0; i < speakers.length; i++) {
      const sp = speakers[i];
      if (!showShoppers && sp.kind === 'shopper') continue;
      if (sp.kind === 'shopper' && sp.getShopperContext && !sp.getShopperContext().browsing) continue;
      if (slot.preferredKind === 'vendor' && sp.kind !== 'vendor') continue;
      if (slot.preferredKind === 'shopper' && sp.kind !== 'shopper') continue;
      const busy = slots.some((other) => other !== slot && other.phase === 'active' && other.speaker === sp);
      if (busy) continue;
      candidates.push({ speaker: sp, idx: i });
    }
    if (candidates.length === 0) return null;
    const pool = candidates.length > 1 ? candidates.filter((c) => c.idx !== slot.lastSpeakerIdx) : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function update(elapsed: number, dt: number, showShoppers: boolean) {
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const mat = slot.sprite.material as THREE.SpriteMaterial;

      if (slot.phase === 'cooldown') {
        slot.timer -= dt;
        if (slot.timer <= 0) {
          const picked = pickSpeaker(slot, showShoppers);
          if (!picked) {
            slot.timer = 1.0;
            continue;
          }
          slot.speaker = picked.speaker;
          slot.lastSpeakerIdx = picked.idx;
          const pool =
            picked.speaker.kind === 'shopper' && picked.speaker.getShopperContext
              ? (() => {
                  const ctx = picked.speaker.getShopperContext();
                  return getShopperTexturesForStall(ctx.kind, ctx.label);
                })()
              : picked.speaker.textures;
          mat.map = pool[Math.floor(Math.random() * pool.length)];
          mat.needsUpdate = true;
          slot.duration = 4.2 + Math.random() * 1.4;
          slot.age = 0;
          slot.phase = 'active';
          slot.sprite.visible = true;
        }
        continue;
      }

      if (
        !slot.speaker ||
        (!showShoppers && slot.speaker.kind === 'shopper') ||
        (slot.speaker.kind === 'shopper' &&
          slot.speaker.getShopperContext &&
          !slot.speaker.getShopperContext().browsing)
      ) {
        slot.sprite.visible = false;
        slot.phase = 'cooldown';
        slot.timer = 1.2;
        continue;
      }

      slot.age += dt;
      if (slot.age >= slot.duration) {
        slot.sprite.visible = false;
        mat.opacity = 0;
        slot.speaker = null;
        slot.phase = 'cooldown';
        slot.timer = 1.6 + Math.random() * 2.2;
        continue;
      }

      const fadeIn = Math.min(1, slot.age / 0.45);
      const fadeOut = Math.min(1, (slot.duration - slot.age) / 0.6);
      mat.opacity = 0.94 * Math.min(fadeIn, fadeOut);

      slot.speaker.anchor.getWorldPosition(_wp);
      const bob = Math.sin(elapsed * 2.2 + i * 1.5) * 0.045;
      slot.sprite.position.set(_wp.x, _wp.y + slot.speaker.yOffset + bob, _wp.z);
    }
  }

  function dispose() {
    textureCache.forEach((t) => t.dispose());
    textureCache.clear();
    slots.forEach((s) => (s.sprite.material as THREE.SpriteMaterial).dispose());
  }

  return { group, update, dispose };
}
