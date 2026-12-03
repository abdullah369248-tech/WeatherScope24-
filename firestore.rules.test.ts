/**
 * WeatherScope 24 AI CEO — Security Rules & Channel Lock Verification Runner
 * Validates the Dirty Dozen security invariants against the rules contract
 * and backend One-Channel Lock enforcement.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AUTHORIZED_CHANNEL, isAuthorizedChannelId } from './shared/constants/channel.ts';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');

function runRuleStaticAudits(): void {
  // 1. Rules version & global deny catch-all
  assert.match(rulesText, /rules_version\s*=\s*'2';/, 'Must enforce rules_version = 2');
  assert.match(
    rulesText,
    /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/,
    'Must start with default-deny catch-all'
  );

  // 2. Email verification & One-Channel Lock
  assert.match(
    rulesText,
    /request\.auth\.token\.email_verified\s*==\s*true/,
    'Must mandate email_verified == true'
  );
  assert.ok(
    rulesText.includes(AUTHORIZED_CHANNEL.channelId),
    'Must hard-lock rules to exact WeatherScope 24 channel ID'
  );

  // 3. No blanket list reads
  assert.doesNotMatch(
    rulesText,
    /allow\s+list\s*:\s*if\s+isSignedIn\(\)\s*;/,
    'Must never allow blanket list queries'
  );

  // 4. Channel Lock helper check
  assert.equal(isAuthorizedChannelId('UCKbTLYwThc5mbGC2XlhVePA'), true);
  assert.equal(isAuthorizedChannelId('UC_OTHER_CHANNEL_123'), false);
  assert.equal(isAuthorizedChannelId(''), false);
  assert.equal(isAuthorizedChannelId('uckbtlywthc5mbgc2xlhvepa'), false);

  console.log('All WeatherScope 24 AI CEO security invariant checks passed.');
}

runRuleStaticAudits();
