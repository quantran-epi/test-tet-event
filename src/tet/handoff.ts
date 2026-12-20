export interface UpgradeItem {
  area: string;
  before: string;
  after: string;
}

export const UPGRADE_COMPARISON: UpgradeItem[] = [
  {
    area: 'Vật liệu & ánh sáng',
    before: 'MeshPhongMaterial phẳng, không có environment map, đèn PointLight vàng loang gắt và sương tím đục.',
    after: 'Chuyển sang MeshStandardMaterial / MeshPhysicalMaterial + RoomEnvironment IBL + ACESFilmicToneMapping + tương phản nóng/lạnh (trăng xanh + đèn lồng ấm) + 3 chế độ thời gian (Đêm 30, Hoàng hôn, Sáng Mùng 1).',
  },
  {
    area: 'Kiến trúc Đình Làng & Cổng',
    before: 'Cổng làng chỉ gồm 2 cột hộp + 1 hình nón 4 cạnh; không có điểm nhấn cao ở trung tâm khung nhìn.',
    after: 'Dựng Đình Làng Bắc Bộ 2 tầng mái cong đầu đao, bệ đá tam cấp, cửa bức bàn hắt sáng vàng, hoành phi, câu đối Xuân/Phúc và Cổng Tam Quan 3 gian phía nam.',
  },
  {
    area: 'Cây Đào Nhật Tân (hero)',
    before: 'Thân thẳng đơn giản và vài cụm hoa hồng rải rời; bao lì xì phẳng khó nổi bật.',
    after: 'Chậu gốm men lam Bát Tràng lục giác, thân cành uốn bằng TubeGeometry, 840 bông hoa đào 5 cánh (InstancedMesh đa sắc), cánh đào rơi và 3 bao lì xì 3D treo ở đầu cành ngoài.',
  },
  {
    area: 'Chợ mở rộng & xóm làng xa dần',
    before: 'Chỉ có 8 gian hàng rời rạc và nền ngoài thưa nhà.',
    after: 'Mở rộng sân chợ (bán kính 18m) và thêm 24 hàng quán phụ dọc lối vào, 2 cánh ngoài và trước thềm Đình (tổng cộng 33 điểm chợ). Sau làng là đồi thoải liền mạch với 18 xóm nhà ngói san sát (gần trăm mái nhà) thu nhỏ tự nhiên theo đúng phối cảnh từ gần tới xa.',
  },
  {
    area: '12 Bao Lì Xì tương tác',
    before: 'Dùng PlaneGeometry xoay nghiêng phẳng dễ bị khuất hoặc lẫn vào nền.',
    after: 'Dựng bao 3D có độ dày (BoxGeometry), mặt in hoa văn vàng + chữ Phúc, tua rua vàng, quầng sáng nhẹ và hit-box lớn hơn để dễ bấm (giữ nguyên TET_LIXI_COUNT = 12).',
  },
  {
    area: 'Chibi tụ tập mua hàng & trời sao',
    before: 'Nhân vật dựng khối thô ít cạnh; bầu trời chỉ có khói nhẹ và ít sao mờ.',
    after: 'Tất cả người bán, 20 khách dạo chợ và 22 khách chibi tụ tập mua sắm ngẫu nhiên thành từng tốp trước các sạp hàng (tự động đi qua lại giữa các gian) với đường nét bo tròn mượt mà; bầu trời đêm hơn 2.000 ngôi sao lấp lánh, trăng tròn sáng tỏ và pháo hoa.',
  },
];

export const REPO_CONTRACT_LINES = [
  'mountMarket(host) -> trả về { flyTo, stalls, onTap, hideLixi, hideLixiClaimed, lixiOpen, resetView, orbit, dispose }',
  'STALLS (9 gian, giữ nguyên chỉ số 0..8, toạ độ x/z/ry và trường who)',
  'TET_NPCS (6 nhân vật: ba-tu, cu-do, co-hanh, chu-bay, anh-tam, be-na)',
  'TET_LIXI_COUNT = 12 (6 treo mái quầy, 3 trong thúng, 3 đầu cành đào)',
  'Không dùng file ảnh/model ngoài (100% procedural CanvasTexture + Three.js r170)',
];

export function buildMarkdownHandoffSpec(): string {
  return `# Đề xuất nâng cấp 3D: Chợ Quê Đêm 30 Tết (\`quantran-epi/learn-and-earn\`)

## 1. Tóm tắt thay đổi
Bản thiết kế lại này thay thế phần dựng cảnh thủ công trong \`js/tet-market.js\` bằng kiến trúc module rõ ràng, vật liệu PBR thật (\`MeshStandardMaterial\` + \`RoomEnvironment\`), ánh sáng 3 điểm tương phản nóng/lạnh và hệ thống công trình Bắc Bộ hoàn chỉnh.

### Điểm tương thích giữ nguyên 100%
${REPO_CONTRACT_LINES.map((l) => `- ${l}`).join('\n')}

## 2. So sánh Trước / Sau
${UPGRADE_COMPARISON.map((u) => `### ${u.area}\n- **Bản cũ:** ${u.before}\n- **Bản mới:** ${u.after}\n`).join('\n')}

## 3. Ánh xạ file để dev tích hợp vào repo
- \`src/tet/layout.ts\` → hợp đồng \`STALLS\`, \`TET_NPCS\`, \`TET_LIXI_COUNT\`, \`buildLixiSpots\`, \`MOOD_CONFIGS\`, \`CAMERA_PRESETS\`, \`CROWD_PATHS\`
- \`src/tet/materials.ts\` → sinh texture Canvas procedural (gạch Bát Tràng, ngói mũi hài, mái lá cọ, phên tre đan, gỗ lim, tường vôi vàng, gốm men lam, chiếu cói, bao lì xì Phúc, đèn lồng lụa)
- \`src/tet/architecture.ts\` → \`createCurvedRoofGeometry\`, \`createLantern\`, \`buildDinhLang\`, \`buildVillageGate\`, \`buildVillageHouse\`, \`buildLotusPond\`, \`buildPeachTree\`, \`buildBanyanTree\`, \`buildArecaPalm\`, \`buildBambooGrove\`, \`buildKumquatPot\`
- \`src/tet/stalls.ts\` → 8 gian hàng chính + 24 sạp chợ mở rộng + người bán, 20 khách dạo chợ và 22 khách chibi tụ tập mua hàng ngẫu nhiên
- \`src/tet/scene.ts\` → renderer ACESFilmic, RoomEnvironment IBL, shader bầu trời, dây đèn lồng Hội An, pháo hoa, đèn trời, khói bếp, cánh đào rơi, raycasting lì xì & gian hàng, tự động tối ưu software WebGL

## 4. Lưu ý tích hợp vào \`js/tet-market.js\`
1. Giữ nguyên \`import * as THREE from 'three'\` và \`OrbitControls\` theo importmap hiện tại (\`three@0.170.0\`).
2. Chuyển \`mountTetMarketScene(host, { onTap })\` sang wrapper \`mountMarket(host)\`, nối \`onTap\` về đúng API sự kiện hiện tại (\`{ id: 'lixi', index, hide }\`).
3. Giữ \`TET_LIXI_COUNT = 12\` đồng bộ với \`js/tet-lixi.js\` và chạy lại \`npm test\` (\`tet-selftest.mjs\`, \`tet-lixi-selftest.mjs\`, \`tet-npc-selftest.mjs\`).
4. Có thể tiếp tục dùng GLB nhân vật từ \`js/tet-npc-models.js\` gắn thay cho \`createPersonFigure()\` nếu muốn giữ hoạt ảnh xương của app hiện tại.
`;
}
