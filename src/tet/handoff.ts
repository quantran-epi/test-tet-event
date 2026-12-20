export interface UpgradeItem {
  area: string;
  before: string;
  after: string;
}

export interface GameplaySpecSection {
  id: string;
  title: string;
  trigger: string;
  mechanics: string[];
  rewardsAndSink: string;
  codeHook: string;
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
  {
    area: 'Gameplay Learn → Earn → Play & Chuỗi 8 ngày',
    before: 'Chỉ bấm 12 bao lì xì rời rạc không giới hạn lượt, dễ bỏ lỡ nếu không vào đúng Đêm 30.',
    after: 'Hoàn chỉnh vòng lặp Học bài -> Lì xì -> Sắm Tết 5 sạp -> Xin Chữ Đình Làng -> Hoa Đăng Ao Sen, trải dài 8 ngày từ 27 Tết đến Mùng 4 với cơ chế Làm Bù (Catch-up) & Mùng 4 Grace 5/8 mốc.',
  },
];

export const REPO_CONTRACT_LINES = [
  'mountMarket(host) -> trả về { flyTo, flyToLixi, flyToLandmark, setCameraMode, setWalkInput, setGuidedTarget, setFireflyGuideEnabled, stalls, onTap, hideLixi, setCompletedQuestStalls, syncPondLanterns, triggerCelebrationFireworks, resetView, orbit, dispose }',
  'STALLS (9 gian, giữ nguyên chỉ số 0..8, toạ độ x/z/ry và trường who)',
  'TET_NPCS (6 nhân vật: ba-tu, cu-do, co-hanh, chu-bay, anh-tam, be-na)',
  'TET_LIXI_COUNT = 12 (6 treo mái quầy, 3 trong thúng, 3 đầu cành đào)',
  'Pure Gameplay Module: src/tet/gameplay.ts (đã unit-test 100% bằng node:test, không phụ thuộc React/Three.js)',
];

export const GAMEPLAY_MECHANICS_SPEC: GameplaySpecSection[] = [
  {
    id: 'learn-to-lixi',
    title: '1. Vòng lặp Học Bài -> Nhận Lượt -> Hái Lộc Lì Xì',
    trigger: 'Hoàn thành bài học trong app (hoặc bấm nút giả lập bài học trong bảng Nhiệm vụ) & bấm 12 bao lì xì 3D.',
    mechanics: [
      'Người chơi khởi đầu với 3 lượt Hái Lộc (INITIAL_LIXI_TURNS = 3) và 30 XP.',
      'Mỗi khi học xong 1 bài trong quantran-epi/learn-and-earn, gọi applyLessonCompletion() để cộng +25 XP (nhân với xpBoostMultiplier) và +2 lượt mở lì xì.',
      'Khi bấm bao lì xì trên cảnh 3D (ev.type === "lixi"), applyOpenLixi() trừ 1 lượt, chặn mở trùng hoặc hết lượt, quay thưởng theo tetLixiRoll() và ẩn bao 3D via setLixiHidden(index, true).',
    ],
    rewardsAndSink: 'Thưởng XP ngẫu nhiên (10–35 XP x buff) hoặc lì xì tiền mặt 20.000đ – 100.000đ đồng bộ TET_LIXI_OFFERS.',
    codeHook: 'applyLessonCompletion(state) · applyOpenLixi(state, index, seedPrefix)',
  },
  {
    id: 'sam-tet-quests',
    title: '2. Nhiệm vụ "Sắm Tết cùng Bà Con" (5 sạp + Câu đố văn hoá)',
    trigger: 'Bấm trực tiếp vào sạp hàng 3D hoặc chọn từ bảng Nhiệm vụ Tết (5 sạp có cọc sáng vàng xoay trên mái).',
    mechanics: [
      '5 gian hàng nhiệm vụ gắn với các sạp [0, 1, 2, 3, 8]: Bánh Chưng (Bà Tư), Giò Lụa (Chú Bảy), Câu Đối Đỏ (Cụ Đồ), Mứt Tết (Anh Tám), Hoa Đào (Cô Hạnh).',
      'Trên cảnh 3D, mỗi sạp chưa hoàn thành hiển thị biểu tượng kim cương vàng xoay lơ lửng; khi trả lời đúng câu đố tại sạp, setCompletedQuestStalls() sẽ tắt dấu hiệu đó.',
      'Người chơi mở Story Banner -> bấm "Sắm ..." -> trả lời đúng câu đố trắc nghiệm 3 lựa chọn về phong tục Tết Việt.',
    ],
    rewardsAndSink: 'Mỗi sạp hoàn thành thưởng +25 đến +35 XP (nhân buff) và +1 đến +2 lượt lì xì. Đạt 5/5 sạp mở khóa Rương Lộc Giao Thừa.',
    codeHook: 'TET_STALL_QUESTS · getQuestByStallIndex(idx) · applyAnswerStallQuiz(state, stallIndex, optionIndex)',
  },
  {
    id: 'dinh-lang-ritual',
    title: '3. Đình Làng — Xin Chữ Đầu Xuân (x2 XP) & Rương Giao Thừa',
    trigger: 'Click trực tiếp công trình Đình Làng trong không gian 3D (ev.type === "dinh-lang") hoặc nút Đình Làng trên HUD.',
    mechanics: [
      'Xin Chữ / Gieo Quẻ (1 lần/sự kiện): Rút ngẫu nhiên/deterministic 1 trong 4 chữ Thư Pháp 福 (Phúc) · 祿 (Lộc) · 智 (Trí) · 安 (An).',
      'Rút chữ xong lập tức bật bùa xpBoostMultiplier = 2 cho toàn bộ XP kiếm từ bài học, câu đố sạp hàng và lì xì, đồng thời bắn pháo hoa ăn mừng phía sau Đình.',
      'Rương Lộc Giao Thừa: Mở ngay không cần làm bài kể từ Đêm 30 Tết (currentDayIndex >= 3), hoặc mở sớm trước Tết nếu hoàn thành đủ 5/5 món Sắm Tết.',
    ],
    rewardsAndSink: 'Xin chữ: +35..50 XP + Buff x2 XP toàn sự kiện. Rương Giao Thừa: +120 XP (x2 = +240 XP) + 50.000đ + 3 lượt lì xì.',
    codeHook: 'applyDrawDinhFortune(state) · applyClaimGrandChest(state) · scene.triggerCelebrationFireworks()',
  },
  {
    id: 'ao-sen-lanterns',
    title: '4. Ao Sen — Đổi XP Thả Đèn Hoa Đăng 3D (XP Sink & Cộng đồng)',
    trigger: 'Click mặt nước Ao Sen phía đông chợ (ev.type === "ao-sen") hoặc nút Hoa Đăng trên HUD.',
    mechanics: [
      'Người chơi nhập lời chúc năm mới (tối đa 80 ký tự) hoặc chọn mẫu gợi ý, tiêu 15 XP (LANTERN_COST_XP) để thả đèn.',
      'Hàm scene.syncPondLanterns(count) dựng ngay bông đèn Hoa Đăng phát sáng (đế vàng, cánh hoa sen hồng/cam/vàng, ngọn lửa + hào quang) trôi theo quỹ đạo elip trên mặt Ao Sen.',
      'Khi tích hợp backend multi-user vào learn-and-earn, Ao Sen có thể fetch 24 lời chúc mới nhất của cả lớp để cùng trôi trên mặt hồ chung.',
    ],
    rewardsAndSink: 'Chi phí 15 XP / 1 Hoa Đăng — giúp cân bằng lạm phát XP (XP Sink) và tăng tính gắn kết cộng đồng.',
    codeHook: 'applyReleaseLantern(state, wishText) · scene.syncPondLanterns(count)',
  },
  {
    id: 'navigation-walk-guide',
    title: '5. Dẫn đường Đom đóm · Bảng mục tiêu mini & Dạo bộ tầm mắt',
    trigger: 'Bảng mục tiêu mini góc trái, nút Đom đóm / Bay tới điểm tiếp theo, hoặc nút Dạo bộ (phím V) dưới thanh điều khiển.',
    mechanics: [
      'Bảng mini góc trái hiển thị tức thời: Sắm Tết x/5 · Lì xì y/12 · Số lượt mở / Nhắc học bài, cùng mục tiêu ưu tiên từ getNextGuidedTarget().',
      '26 hạt đom đóm phát sáng (fireflyPts) bay lượn dọc theo đường cong từ quảng trường/người chơi tới đúng mục tiêu chưa hoàn thành + chấm sáng nhấp nháy nhẹ trên các bao lì xì chưa mở.',
      'Chế độ Dạo bộ ngang tầm mắt (cameraMode = "walk", y = terrain + 1.54m, FOV 54°): Hỗ trợ W A S D / phím mũi tên / cụm phím ảo trên màn hình, kéo chuột để nhìn quanh, tự bám cao độ địa hình & tránh xuyên sạp/Ao Sen.',
    ],
    rewardsAndSink: 'Giúp học sinh mới không bị lạc giữa bản đồ 33 sạp hàng & 22 ngôi nhà làng, biến chợ Tết thành thế giới khám phá thực thụ.',
    codeHook: 'getNextGuidedTarget(state) · scene.setGuidedTarget() · scene.setCameraMode("walk" | "orbit") · scene.flyToLixi()',
  },
  {
    id: 'calendar-8-days',
    title: '6. Chuỗi sự kiện 8 ngày (27 Tết → Mùng 4) & Cơ chế Làm bù (Catch-up Grace)',
    trigger: 'Nút Lịch Tết trên HUD (27 Tết..Mùng 4) hoặc chuyển ngày giả lập trong Drawer Nhiệm vụ.',
    mechanics: [
      'Lịch trình trải dài 8 ngày hợp nhịp Tết: 27 Tết (Chọn Đào + 1 bài) · 28 Tết (Bánh Chưng & Giò Lụa) · 29 Tết (Câu Đối & Mứt) · Đêm 30 (Vào nhận thẳng Rương Lộc Giao Thừa, không cần làm bài) · Mùng 1 (Hái tối thiểu 2 bao lì xì bằng lượt sẵn có, không bắt buộc làm bài) · Mùng 2 (Khai bút Xin Chữ Đình Làng bật bùa x2 XP) · Mùng 3 (Thả ≥ 1 Hoa Đăng) · Mùng 4 (Tổng kết Hóa Vàng).',
      'Làm bù không mất quà (Retro-claim): Người chơi bận Đêm 30 hay Mùng 1 khi đăng nhập bù vẫn thấy các ngày trước gắn nhãn "Làm bù được" và nhận đủ XP, lượt lì xì, tiền thưởng ngay khi hoàn thành.',
      'Ngưỡng Grace Mùng 4: Chỉ cần đạt ≥ 5/8 mốc ngày trước đó và hoàn thành ≥ 2 bài học là mở khóa được Đại Lộc Mùng 4 (+150 XP x buff, +3 lượt, +50.000đ).',
      'Đồng bộ ánh sáng 3D theo ngày: 27 Tết / Mùng 1 / Mùng 2 tự chuyển sáng xuân (morning); 28–29 Tết / Mùng 3–4 chuyển hoàng hôn (dusk); Đêm 30 chuyển đêm pháo hoa (night).',
    ],
    rewardsAndSink: 'Đêm 30 và Mùng 1 hoàn toàn nhẹ nhàng không ép học bài; tổng thưởng chuỗi 8 ngày lên tới +545 XP (hoặc +1.090 XP nếu bật x2 Đình Làng), +18 lượt lì xì và +90.000đ.',
    codeHook: 'TET_CALENDAR_DAYS · getCalendarDayStatus() · applySelectSimulatedDay() · applyClaimCalendarDay()',
  },
];

export const BACKEND_INTEGRATION_GUIDE = [
  '1. State & Storage: Lưu TetGameplayState vào DB (users/{id}/tet_events/2026) thay cho localStorage. Giữ nguyên pure functions ở src/tet/gameplay.ts làm nguồn sự thật chung giữa client optimistic UI và server validation.',
  '2. Anti-cheat Lì xì & Bài học: Khi học sinh nộp xong bài học ở module chính, backend tăng atomically field lixiTurns (+2) & xp (+25 * xpBoostMultiplier). Endpoint mở lì xì kiểm tra lixiTurns > 0 và !openedLixiIndices.includes(index) trong transaction.',
  '3. Chấm điểm Quiz Sắm Tết: Server lưu đáp án correctIndex của 5 câu hỏi (hoặc mở rộng thành ngân hàng câu hỏi theo môn học hiện có của learn-and-earn), chỉ cộng thưởng 1 lần duy nhất cho mỗi stallIndex.',
  '4. Cộng đồng Hoa Đăng Ao Sen: Thêm collection/bảng tet_lanterns (userId, displayName, wish, createdAt). Client gọi scene.syncPondLanterns(Math.min(24, communityLanterns.length)) để hiển thị đèn cả lớp cùng thả.',
  '5. Tính ngày 27 Tết – Mùng 4 theo múi giờ Việt Nam (Asia/Ho_Chi_Minh): Server tính currentDayIndex = clamp(daysSince(tet27StartDateVN), 0, 7) thay vì tin tưởng client. Khi nhận thưởng mốc ngày (applyClaimCalendarDay), cho phép nhận tất cả mốc có dayIndex <= currentDayIndex và chưa nằm trong claimedDayIds.',
];

export function buildMarkdownHandoffSpec(): string {
  return `# Đặc tả 3D & Gameplay Sự kiện Tết (\`quantran-epi/learn-and-earn\`)

## 1. Tóm tắt kiến trúc 3D & Tương thích
Bản thiết kế lại này dựng Chợ Quê Đêm 30 bằng Three.js PBR (\`MeshStandardMaterial\` + \`RoomEnvironment\`), ánh sáng 3 chế độ (Đêm 30, Hoàng hôn, Sáng Mùng 1) và giữ nguyên 100% hợp đồng cũ:
${REPO_CONTRACT_LINES.map((l) => `- ${l}`).join('\n')}

## 2. Chi tiết cơ chế Gameplay "Learn → Earn → Play"
${GAMEPLAY_MECHANICS_SPEC.map(
  (s) => `### ${s.title}
- **Điểm kích hoạt:** ${s.trigger}
- **Cơ chế chi tiết:**
${s.mechanics.map((m) => `  - ${m}`).join('\n')}
- **Phần thưởng / Cân bằng XP:** ${s.rewardsAndSink}
- **Hàm xử lý / Hook 3D:** \`${s.codeHook}\`
`
).join('\n')}

## 3. Hợp đồng Dữ liệu (\`TetGameplayState\`)
\`\`\`ts
interface TetGameplayState {
  xp: number;                          // Tổng điểm XP tích lũy sự kiện
  cashVnd: number;                     // Tiền thưởng lì xì quy đổi (VND)
  lixiTurns: number;                   // Số lượt mở bao lì xì còn lại (từ học bài & quest)
  lessonsCompleted: number;            // Số bài học đã xong trong đợt Tết
  openedLixiIndices: number[];         // Chỉ số bao lì xì đã mở (0..11)
  completedQuestStalls: number[];      // Các sạp Sắm Tết đã xong [0, 1, 2, 3, 8]
  xpBoostMultiplier: number;           // 1 mặc định, thành 2 sau khi Xin Chữ tại Đình Làng
  fortuneSlip: TetFortuneSlip | null;  // Quẻ chữ Thư Pháp đã rút (福/祿/智/安)
  lanterns: AoSenLanternRecord[];      // Danh sách đèn Hoa Đăng đã thả trên Ao Sen
  grandChestClaimed: boolean;          // Đã nhận Rương Giao Thừa (yêu cầu 5/5 sạp) hay chưa
  currentDayIndex: number;             // 0..7 tương ứng 27 Tết .. Mùng 4 (server tính theo giờ VN)
  claimedDayIds: TetDayId[];           // Các mốc ngày đã nhận thưởng (hỗ trợ làm bù quá hạn)
}
\`\`\`

## 4. Hướng dẫn triển khai vào repo \`quantran-epi/learn-and-earn\`
${BACKEND_INTEGRATION_GUIDE.map((line) => `- ${line}`).join('\n')}

## 5. So sánh Nâng cấp Hình ảnh & Tính năng
${UPGRADE_COMPARISON.map((u) => `### ${u.area}\n- **Bản cũ:** ${u.before}\n- **Bản mới:** ${u.after}\n`).join('\n')}

## 6. Cấu trúc file mã nguồn tham chiếu
- \`src/tet/gameplay.ts\` → Toàn bộ state schema, hằng số cân bằng thưởng, 5 câu đố Sắm Tết, 4 quẻ Đình Làng, lịch sự kiện 8 ngày 27 Tết–Mùng 4 (\`applyLessonCompletion\`, \`applyOpenLixi\`, \`applyAnswerStallQuiz\`, \`applyDrawDinhFortune\`, \`applyReleaseLantern\`, \`applyClaimGrandChest\`, \`applyClaimCalendarDay\`).
- \`src/tet/gameplay.test.ts\` → Unit tests (\`node:test\`) kiểm thử toàn bộ vòng lặp gameplay & làm bù 8 ngày.
- \`src/components/TetGameplayPanels.tsx\` → HUD góc phải, Drawer Lịch 8 ngày & Nhiệm vụ, Mini Quest Card góc trái, D-Pad Dạo bộ, Modal Quiz, Modal Xin Chữ & Rương Giao Thừa, Modal Thả Hoa Đăng.
- \`src/tet/layout.ts\` → Hợp đồng \`STALLS\`, \`TET_NPCS\`, \`TET_LIXI_COUNT = 12\`, \`CAMERA_PRESETS\`.
- \`src/tet/scene.ts\` → Raycasting mở rộng (\`lixi\`, \`stall\`, \`dinh-lang\`, \`ao-sen\`), beacon nhiệm vụ 5 sạp, Hoa Đăng động trên Ao Sen, pháo hoa ăn mừng.
`;
}

