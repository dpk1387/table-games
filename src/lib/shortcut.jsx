import React from 'react';

// Keyboard hints are useless on a phone, so they only render from the sm breakpoint up.
export const Key = ({ children }) => <span className="hidden sm:inline"> [{children}]</span>;
