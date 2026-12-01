import React from 'react';
import BlackjackGame from './BlackjackGame';

// Spanish 21 shares the blackjack table; its variant identity lives here.
export default function Spanish21Game({ ctx }) {
  return <BlackjackGame ctx={{ ...ctx, isSpanish21: true, isFreeBet: false }} />;
}
