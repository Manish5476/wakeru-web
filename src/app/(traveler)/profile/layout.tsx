import React from 'react';

export default function ProfileSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={
        {
          '--landing-primary':
            'var(--token-semantic-colors-interaction-primary-default)',
          '--token-semantic-radii-card': '1.65rem',
          '--token-semantic-radii-control': '0.95rem',
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
