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

export type NpcInteractionRole = 'vendor' | 'shopper' | 'villager' | 'kid' | 'elder' | 'cyclist' | 'family';

export interface NpcInteractionMeta {
  role: NpcInteractionRole;
  stallKind?: string;
  stallLabel?: string;
  houseScene?: 'dinner' | 'tea' | 'banh-chung' | 'gathering';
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
  showInteractiveBubble: (anchor: THREE.Object3D, meta: NpcInteractionMeta, yOffset?: number) => string;
  update: (elapsed: number, dt: number, showShoppers: boolean) => void;
  dispose: () => void;
}

const VENDOR_LINES_BY_LABEL: Record<string, string[]> = {
  'BÁNH CHƯNG': ['Bánh chưng xanh nóng hổi!', 'Xôi gấc đỏ dẻo thơm đây!', 'Mời bác mua cặp bánh chưng Tết!'],
  'GIÒ CHẢ': ['Giò lụa gói lá chuối tươi!', 'Nem rán, giò chả mới làm!', 'Ghé bác cắt khoanh giò lụa nhé!'],
  'CÂU ĐỐI': ['Cụ cho chữ Phúc, Lộc, Thọ!', 'Câu đối đỏ đón xuân sang!', 'Con muốn xin chữ nào đầu năm?'],
  'MỨT TẾT': ['Mứt gừng, mứt sen thơm lắm!', 'Hạt dưa đỏ mời bác xem!', 'Vào thử mứt Tết nhà cô đi!'],
  'GÀ LUỘC': ['Gà trống thiến cúng Giao thừa!', 'Thịt đông trong veo ngon lắm!', 'Mời bác chọn con gà cúng đẹp!'],
  'RAU CỦ': ['Lá dong gói bánh xanh mướt!', 'Dưa hành, củ kiệu mới về!', 'Mua bó lá dong về gói bánh nha!'],
  'ĐỒ MÃ': ['Hương vòng, nến đỏ đón xuân!', 'Đồ lễ cúng gia tiên đủ cả!', 'Mời bác sắm đủ hương hoa lễ Tết!'],
  'BÁT ĐĨA': ['Gốm men lam Bát Tràng đây!', 'Ấm trà xuân đẹp lắm ạ!', 'Mời xem bộ bát đĩa mới nhé!'],
  'HOA ĐÀO': ['Đào Nhật Tân nở rộ đẹp quá!', 'Cành đào phai chơi Tết nha!', 'Chọn một cành đào rước lộc nhé!'],
  'ĐÈN LỒNG': ['Đèn lồng lụa đỏ đón Tết!', 'Treo đèn rước lộc đầu năm!', 'Mời bác chọn đôi đèn lồng đẹp!'],
  'ĐÈN LỤA': ['Đèn lụa thủ công đẹp lắm!', 'Ánh đèn xuân ấm áp cả nhà!'],
  'HOA CÚC': ['Cúc vàng rực rỡ ngày xuân!', 'Chậu cúc nở đúng Giao thừa!', 'Rước chậu cúc vàng về cho tươi!'],
  'DƯA HẤU': ['Dưa hấu đỏ ngọt lịm đây!', 'Dưa tròn căng lấy lộc đầu năm!', 'Bác chọn cho quả dưa bao đỏ nhé!'],
  'TÒ HE': ['Tò he nặn tay đủ màu đây!', 'Bé chọn con giống nào nào?', 'Nặn cho bé con rồng vàng nhé!'],
  'LÌ XÌ': ['Bao lì xì đỏ lấy hên đi!', 'Lì xì chữ vàng may mắn lắm!', 'Mua xấp bao lì xì mừng tuổi nhé!'],
  'TRÀ SEN': ['Trà sen thơm ngát mời thử!', 'Ấm trà sen đón khách xuân!', 'Mời bác thưởng chén trà sen thơm!'],
  'TRÀ HOA': ['Trà hoa thơm dịu ngày Tết!', 'Mời bác thưởng chén trà xuân!'],
  'NÓN LÁ': ['Nón lá chằm tay trắng tinh!', 'Đội nón lá du xuân đẹp lắm!'],
  'BÁNH GAI': ['Bánh gai dẻo thơm mới ra lò!'],
  'BÁNH TÉT': ['Bánh tét gói chặt thơm lừng!'],
  'NEM CHUA': ['Nem chua lá chuối ngon lắm!'],
  'MỨT GỪNG': ['Mứt gừng cay ấm ngày đông!'],
  'MỨT SEN': ['Mứt sen trần ngọt thanh lắm!'],
  'BÁNH KẸO': ['Bánh kẹo Tết đủ loại đây!'],
  'QUẤT CẢNH': ['Quất cảnh sai quả vàng ươm!', 'Chậu quất lộc lá đầy cành!', 'Chọn cây quất đón tài lộc nào!'],
  'QUẤT XUÂN': ['Quất xuân quả mọng đỏ rực!'],
  'RƯỢU XUÂN': ['Rượu bầu nếp cái hoa vàng!'],
  'HOA MAI': ['Mai vàng nở rộ đón xuân!'],
  'HƯƠNG TRẦM': ['Hương trầm thơm dịu đêm 30!'],
  'GỐM SỨ': ['Bát đĩa gốm sứ Bát Tràng!'],
};

const VENDOR_LINES_BY_KIND: Record<string, string[]> = {
  'banh-chung': ['Bánh chưng xanh nóng hổi!', 'Mời bác mua cặp bánh chưng Tết!'],
  'gio-cha': ['Giò lụa, nem rán tươi ngon!'],
  'cau-doi': ['Cụ cho chữ Phúc, Lộc, Thọ!'],
  'banh-keo': ['Mứt Tết thơm ngon mời xem!'],
  'ga-thit': ['Gà trống thiến cúng Giao thừa!'],
  'rau-cu': ['Dưa hành, lá dong tươi mới!'],
  'do-ma': ['Hương vòng, nến đỏ đón xuân!'],
  'bat-dia': ['Gốm men lam Bát Tràng đây!'],
  dao: ['Đào Nhật Tân nở rộ đẹp quá!'],
};

const FALLBACK_VENDOR_LINES = [
  'Mời bác ghé xem hàng Tết nhé!',
  'Chúc năm mới vui, vào chọn đồ nào!',
];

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

const VILLAGER_GREETING_LINES = [
  'Chào bạn, chúc mừng năm mới!',
  'Năm mới bình an, vạn sự như ý!',
  'Chợ quê Tết năm nay đông vui quá!',
  'Nhà bạn đã gói bánh chưng chưa?',
  'Xuân sang phát tài phát lộc nha!',
  'Đi dạo phố Tết thích quá phải không!',
];

const KID_GREETING_LINES = [
  'Cháu chào ạ, chúc mừng năm mới!',
  'Tết này cháu được mặc áo mới nè!',
  'Cháu đang đi chơi Tết vui lắm!',
  'Cháu chúc cô chú năm mới khỏe mạnh!',
];

const ELDER_GREETING_LINES = [
  'Chúc cháu năm mới mạnh khỏe, bình an!',
  'Xuân sang an khang thịnh vượng nhé!',
  'Tết đoàn viên vui vẻ nha cháu!',
  'Sang năm mới vạn sự tốt lành con nhé!',
];

const CYCLIST_GREETING_LINES = [
  'Chào bạn, chúc năm mới an khang!',
  'Đạp xe đón gió xuân thích lắm!',
  'Chúc cả nhà đón Tết ấm áp nhé!',
];

const SHOPPER_GREETING_LINES = [
  'Chào bạn, đi sắm Tết chưa thế?',
  'Chúc mừng năm mới nha!',
  'Chợ Tết hôm nay nhộn nhịp ghê!',
  'Mừng xuân mới vạn sự như ý!',
];

const FAMILY_DINNER_LINES = [
  'Vào ăn cơm tất niên cùng gia đình nhé!',
  'Mời bạn vào nếm bánh chưng nhà mình!',
  'Cả nhà đang sum họp ấm cúng quá!',
  'Chúc mừng năm mới, vào ngồi cùng đi!',
];

const FAMILY_TEA_LINES = [
  'Mời bạn vào uống chén trà nóng!',
  'Ngồi xuống ăn miếng mứt gừng cho ấm!',
  'Vào nhà chơi Tết, chúc năm mới an khang!',
  'Cả nhà đang trò chuyện đón xuân sang!',
];

const FAMILY_BANH_CHUNG_LINES = [
  'Vào gói bánh chưng cùng nhà mình cho vui!',
  'Lá dong tươi quá, bạn thử buộc lạt xem!',
  'Tết mà thiếu bánh chưng xanh sao trọn vị!',
  'Chúc năm mới vuông tròn như chiếc bánh chưng!',
];

const FAMILY_GATHERING_LINES = [
  'Vào uống nước, cắn hạt dưa đón Tết nha!',
  'Cả nhà đang chuẩn bị đón khách xuân sang!',
  'Vào chơi cho đông vui, chúc phát tài phát lộc!',
  'Ấm trà nóng mới pha, mời bạn ghé ngồi!',
];

/**
 * Pure helper returning an authentic Vietnamese Tết greeting or sales invitation
 * tailored to the clicked NPC's role and (for vendors) exact stall goods.
 */
export function pickNpcGreetingLine(
  meta: NpcInteractionMeta,
  seed = Math.random(),
  excludeText?: string
): { text: string; isVendor: boolean } {
  let pool: string[];
  let isVendor = false;

  if (meta.role === 'vendor') {
    isVendor = true;
    const labelKey = (meta.stallLabel ?? '').trim().toUpperCase();
    pool =
      VENDOR_LINES_BY_LABEL[labelKey] ??
      (meta.stallKind ? VENDOR_LINES_BY_KIND[meta.stallKind] : undefined) ??
      FALLBACK_VENDOR_LINES;
  } else if (meta.houseScene === 'dinner') {
    pool = FAMILY_DINNER_LINES;
  } else if (meta.houseScene === 'banh-chung') {
    pool = FAMILY_BANH_CHUNG_LINES;
  } else if (meta.houseScene === 'gathering') {
    pool = FAMILY_GATHERING_LINES;
  } else if (meta.houseScene === 'tea') {
    pool = FAMILY_TEA_LINES;
  } else if (meta.role === 'family') {
    pool = FAMILY_TEA_LINES;
  } else if (meta.role === 'shopper') {
    pool = SHOPPER_GREETING_LINES;
  } else if (meta.role === 'kid') {
    pool = KID_GREETING_LINES;
  } else if (meta.role === 'elder') {
    pool = ELDER_GREETING_LINES;
  } else if (meta.role === 'cyclist') {
    pool = CYCLIST_GREETING_LINES;
  } else {
    pool = VILLAGER_GREETING_LINES;
  }

  const filtered = excludeText && pool.length > 1 ? pool.filter((l) => l !== excludeText) : pool;
  const norm = Math.abs(seed % 1);
  const idx = Math.min(filtered.length - 1, Math.floor(norm * filtered.length));
  return { text: filtered[idx], isVendor };
}

function drawBubbleTexture(text: string, isVendor: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 576;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.font = '700 25px "Be Vietnam Pro", system-ui, -apple-system, sans-serif';
    const textW = Math.min(488, ctx.measureText(text).width);
    const bw = Math.max(220, textW + 68);
    const bh = 78;
    const bx = (canvas.width - bw) / 2;
    const by = 22;
    const r = 24;

    ctx.save();
    ctx.shadowColor = 'rgba(20, 12, 6, 0.42)';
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

    ctx.fillStyle = isVendor ? '#fff6de' : '#ffffff';
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isVendor ? 'rgba(182, 64, 34, 0.85)' : 'rgba(84, 62, 44, 0.65)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = isVendor ? '#6b1f10' : '#261d17';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, by + bh / 2 + 1, bw - 38);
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

interface InteractiveBubbleState {
  sprite: THREE.Sprite;
  anchor: THREE.Object3D | null;
  yOffset: number;
  age: number;
  duration: number;
  lastText: string;
  active: boolean;
}

const _wp = new THREE.Vector3();

/**
 * Manages at most 3 gently fading ambient Vietnamese speech bubbles plus 1 dedicated
 * interactive bubble shown immediately when the player clicks any NPC in Walk mode.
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

  // Dedicated click-response speech bubble (pop-in bounce, crisp foreground priority)
  const interactiveMat = new THREE.SpriteMaterial({
    map: defaultTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
  });
  const interactiveSprite = new THREE.Sprite(interactiveMat);
  interactiveSprite.scale.set(2.55, 0.72, 1);
  interactiveSprite.renderOrder = 32;
  interactiveSprite.visible = false;
  group.add(interactiveSprite);

  const interactive: InteractiveBubbleState = {
    sprite: interactiveSprite,
    anchor: null,
    yOffset: 1.72,
    age: 0,
    duration: 4.4,
    lastText: '',
    active: false,
  };

  function showInteractiveBubble(
    anchor: THREE.Object3D,
    meta: NpcInteractionMeta,
    yOffset?: number
  ): string {
    const exclude = interactive.active && interactive.anchor === anchor ? interactive.lastText : undefined;
    const { text, isVendor } = pickNpcGreetingLine(meta, Math.random(), exclude);

    // Hide any ambient bubble currently attached to the same NPC so they never stack
    for (let i = 0; i < slots.length; i++) {
      if (slots[i].speaker?.anchor === anchor) {
        slots[i].sprite.visible = false;
        slots[i].phase = 'cooldown';
        slots[i].speaker = null;
        slots[i].timer = 1.8;
      }
    }

    const mat = interactive.sprite.material as THREE.SpriteMaterial;
    mat.map = getTex(text, isVendor);
    mat.opacity = 0.98;
    mat.needsUpdate = true;

    interactive.anchor = anchor;
    interactive.yOffset = yOffset ?? (isVendor ? 1.84 : meta.role === 'kid' ? 1.42 : 1.72);
    interactive.age = 0;
    interactive.duration = 4.4;
    interactive.lastText = text;
    interactive.active = true;
    interactive.sprite.visible = true;

    interactive.anchor.getWorldPosition(_wp);
    interactive.sprite.position.set(_wp.x, _wp.y + interactive.yOffset, _wp.z);
    interactive.sprite.scale.set(2.72 * 0.92, 0.7 * 0.92, 1);
    return text;
  }

  function pickSpeaker(slot: BubbleSlot, showShoppers: boolean): { speaker: ChatSpeaker; idx: number } | null {
    const candidates: Array<{ speaker: ChatSpeaker; idx: number }> = [];
    for (let i = 0; i < speakers.length; i++) {
      const sp = speakers[i];
      if (!showShoppers && sp.kind === 'shopper') continue;
      if (interactive.active && interactive.anchor === sp.anchor) continue;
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
    // Update interactive click-response bubble first
    if (interactive.active) {
      if (!interactive.anchor || !interactive.anchor.visible) {
        interactive.active = false;
        interactive.anchor = null;
        interactive.sprite.visible = false;
      } else {
        interactive.age += dt;
        if (interactive.age >= interactive.duration) {
          interactive.active = false;
          interactive.anchor = null;
          interactive.sprite.visible = false;
          interactiveMat.opacity = 0;
        } else {
          const popT = Math.min(1, interactive.age / 0.2);
          const popScale = popT < 0.65
            ? 0.92 + (popT / 0.65) * 0.14
            : 1.06 - ((popT - 0.65) / 0.35) * 0.06;
          interactive.sprite.scale.set(2.72 * popScale, 0.7 * popScale, 1);

          const fadeOut = Math.min(1, (interactive.duration - interactive.age) / 0.55);
          interactiveMat.opacity = 1.0 * fadeOut;

          interactive.anchor.getWorldPosition(_wp);
          const bob = Math.sin(elapsed * 2.8) * 0.04;
          interactive.sprite.position.set(_wp.x, _wp.y + interactive.yOffset + bob, _wp.z);
        }
      }
    }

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
    interactiveMat.dispose();
  }

  return { group, showInteractiveBubble, update, dispose };
}
