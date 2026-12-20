import test from 'node:test';
import assert from 'node:assert/strict';
import { pickNpcGreetingLine } from './chatBubbles';

test('vendor click lines always use sales style and match stall goods', () => {
  const banhChung = pickNpcGreetingLine({ role: 'vendor', stallKind: 'banh-chung', stallLabel: 'BÁNH CHƯNG' }, 0.1);
  assert.equal(banhChung.isVendor, true);
  assert.match(banhChung.text.toLowerCase(), /bánh chưng|xôi gấc/);

  const dao = pickNpcGreetingLine({ role: 'vendor', stallKind: 'dao', stallLabel: 'HOA ĐÀO' }, 0.2);
  assert.equal(dao.isVendor, true);
  assert.match(dao.text.toLowerCase(), /đào/);

  const fallback = pickNpcGreetingLine({ role: 'vendor', stallKind: 'unknown', stallLabel: 'KHÁC' }, 0.5);
  assert.equal(fallback.isVendor, true);
  assert.ok(fallback.text.length > 5);
});

test('non-vendor NPC click lines return warm greetings tailored by role', () => {
  const villager = pickNpcGreetingLine({ role: 'villager' }, 0.15);
  assert.equal(villager.isVendor, false);
  assert.ok(villager.text.length > 5);

  const shopper = pickNpcGreetingLine({ role: 'shopper' }, 0.25);
  assert.equal(shopper.isVendor, false);
  assert.ok(shopper.text.length > 5);

  const kid = pickNpcGreetingLine({ role: 'kid' }, 0.4);
  assert.equal(kid.isVendor, false);
  assert.match(kid.text.toLowerCase(), /cháu/);

  const elder = pickNpcGreetingLine({ role: 'elder' }, 0.3);
  assert.equal(elder.isVendor, false);
  assert.match(elder.text.toLowerCase(), /cháu|năm mới|xuân/);

  // Re-clicking same NPC avoids immediate repeat
  const second = pickNpcGreetingLine({ role: 'villager' }, 0.0, villager.text);
  assert.notEqual(second.text, villager.text);
});

test('indoor family click lines reflect dinner or tea gathering', () => {
  const dinner = pickNpcGreetingLine({ role: 'family', houseScene: 'dinner' }, 0.12);
  assert.equal(dinner.isVendor, false);
  assert.ok(dinner.text.length > 8);

  const tea = pickNpcGreetingLine({ role: 'family', houseScene: 'tea' }, 0.12);
  assert.equal(tea.isVendor, false);
  assert.ok(tea.text.length > 8);
  assert.notEqual(dinner.text, tea.text);

  const elderDinner = pickNpcGreetingLine({ role: 'elder', houseScene: 'dinner' }, 0.3);
  assert.equal(elderDinner.isVendor, false);
  assert.match(elderDinner.text.toLowerCase(), /cơm|tất niên|mâm|bánh chưng|mời/);

  const banhChung = pickNpcGreetingLine({ role: 'family', houseScene: 'banh-chung' }, 0.15);
  assert.equal(banhChung.isVendor, false);
  assert.match(banhChung.text.toLowerCase(), /bánh chưng|lá dong|lạt/);

  const gathering = pickNpcGreetingLine({ role: 'family', houseScene: 'gathering' }, 0.25);
  assert.equal(gathering.isVendor, false);
  assert.match(gathering.text.toLowerCase(), /hạt dưa|trà|đón khách|xuân|tài/);
});
