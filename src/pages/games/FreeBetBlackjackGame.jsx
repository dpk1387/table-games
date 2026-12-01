import React from 'react';
import BlackjackGame from './BlackjackGame';

// Free Bet Blackjack shares the blackjack table; its variant identity lives here.
export default function FreeBetBlackjackGame({ ctx }) {
  return <BlackjackGame ctx={{ ...ctx, isFreeBet: true, isSpanish21: false }} />;
}
