import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FEATURED_ACTION_SLOTS, rankFeaturedActions } from './featured-actions';
import type { FeaturedActionFacts } from '../types';

/** An event with nothing left to do, so only the fact under test makes an action eligible. */
const settled: FeaturedActionFacts = {
  detailsComplete: true,
  guestRecords: 50,
  groupCount: 3,
  hasInvitationImage: true,
  collaboratorCount: 2,
  duplicateRecords: 0,
  noPhoneRecords: 0,
  canReceiveTestMessage: false,
  confirmedHeads: 0,
  tableCount: 0,
  giftingConfigured: true,
  expenseCount: 1,
  recordsOverPackage: 0,
  noAskPlanned: false,
  numberProblems: 0,
};

describe('no ask planned', () => {
  it('asks the Owner to date an ask, ahead of every setup step', () => {
    const ranked = rankFeaturedActions({
      ...settled,
      noAskPlanned: true,
      detailsComplete: false,
      hasInvitationImage: false,
      collaboratorCount: 1,
    });
    assert.equal(ranked[0], 'planAsk');
  });

  it('is gone once an ask is dated', () => {
    assert.ok(!rankFeaturedActions(settled).includes('planAsk'));
  });
});

describe('package warning', () => {
  it('no package warning while the list fits the package', () => {
    assert.ok(!rankFeaturedActions(settled).includes('package'));
  });

  it('a list over the package puts the warning first', () => {
    assert.equal(rankFeaturedActions({ ...settled, recordsOverPackage: 15 })[0], 'package');
  });

  it('the warning outranks every setup step, even when setup alone fills the slots', () => {
    const ranked = rankFeaturedActions({
      ...settled,
      detailsComplete: false,
      groupCount: 0,
      hasInvitationImage: false,
      collaboratorCount: 1,
      recordsOverPackage: 1,
    });
    assert.equal(ranked.length, FEATURED_ACTION_SLOTS);
    assert.equal(ranked[0], 'package');
  });
});

describe('test message', () => {
  it('is not offered while a test cannot go out', () => {
    assert.ok(!rankFeaturedActions(settled).includes('test'));
  });

  it('comes first, ahead of the blocking warnings and every setup step', () => {
    const ranked = rankFeaturedActions({
      ...settled,
      canReceiveTestMessage: true,
      recordsOverPackage: 3,
      noAskPlanned: true,
      detailsComplete: false,
      collaboratorCount: 1,
    });
    assert.deepEqual(ranked, ['test', 'package', 'planAsk', 'details']);
  });
});

describe('number problems', () => {
  it('is not offered while every number is fine', () => {
    assert.ok(!rankFeaturedActions(settled).includes('numbers'));
  });

  it('is offered for a single problem, on a list of any size', () => {
    assert.equal(
      rankFeaturedActions({ ...settled, guestRecords: 3, numberProblems: 1 })[0],
      'numbers',
    );
  });

  it('follows the package and the ask warnings, ahead of every setup step', () => {
    const ranked = rankFeaturedActions({
      ...settled,
      numberProblems: 4,
      recordsOverPackage: 2,
      noAskPlanned: true,
      detailsComplete: false,
      collaboratorCount: 1,
    });
    assert.deepEqual(ranked.slice(0, 3), ['package', 'planAsk', 'numbers']);
  });
});
