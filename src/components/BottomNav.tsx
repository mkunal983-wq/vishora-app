import React from 'react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types';

interface BottomNavProps {
  active: 'today' | 'wardrobe' | 'fit-check' | 'outfits' | 'discover' | 'profile';
}

export const BottomNav: React.FC<BottomNavProps> = ({ active }) => {
  const { navigate } = useApp();

  const items: Array<{ id: ScreenId; key: BottomNavProps['active']; label: string; icon: React.ReactNode }> = [
    {
      id: 'today',
      key: 'today',
      label: 'Today',
      icon: (
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 10.5L12 4l8 6.5V20h-5v-6H9v6H4z" />
        </svg>
      ),
    },
    {
      id: 'wardrobe',
      key: 'wardrobe',
      label: 'Wardrobe',
      icon: (
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 7a2 2 0 1 0-2-2M12 7v2l9 7a1 1 0 0 1-.6 1.8H3.6A1 1 0 0 1 3 16l9-7" />
        </svg>
      ),
    },
    {
      id: 'fit-check',
      key: 'fit-check',
      label: 'Fit check',
      icon: (
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 3l1.9 5.6 5.6 1.9-5.6 1.9L11 18l-1.9-5.6-5.6-1.9 5.6-1.9zM19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z" />
        </svg>
      ),
    },
    {
      id: 'outfits',
      key: 'outfits',
      label: 'Outfits',
      icon: (
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="8" height="9" rx="2" />
          <rect x="13" y="4" width="8" height="7" rx="2" />
          <rect x="3" y="15" width="8" height="5" rx="1.5" />
          <rect x="13" y="13" width="8" height="7" rx="2" />
        </svg>
      ),
    },
    {
      id: 'discover',
      key: 'discover',
      label: 'Discover',
      icon: (
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.4 13.4 8.5 15.5 10.6 10.6 15.5 8.5" />
        </svg>
      ),
    },
    {
      id: 'profile',
      key: 'profile',
      label: 'Profile',
      icon: (
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
        </svg>
      ),
    },
  ];

  return (
    <nav
      aria-label="Main"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 14,
        height: 66,
        padding: '0 10px',
        borderRadius: 33,
        background:
          'radial-gradient(130% 70% at 12% 0%, rgba(255, 255, 255, 1) 0%, rgba(255, 255, 255, 0) 60%), linear-gradient(160deg, #FFFFFF 0%, #FAF5F0 42%, #EADFD4 100%)',
        boxShadow:
          'inset 0 1.5px 0 #FFFFFF, inset 0 -1px 0 rgba(191, 150, 120, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.6), 0 10px 30px rgba(38, 29, 25, 0.18)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 20,
      }}
    >
      {items.map((item) => {
        const isCurrent = item.key === active;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => navigate(item.id)}
            aria-label={item.label}
            aria-current={isCurrent ? 'page' : undefined}
            style={{
              flex: 1,
              maxWidth: 50,
              height: 46,
              border: 'none',
              borderRadius: 15,
              background: isCurrent
                ? 'linear-gradient(135deg, #F8EEE6 0%, #E6D0C1 35%, #CFAE97 70%, #EEDDD0 100%)'
                : 'transparent',
              color: isCurrent ? '#201915' : '#5A4C44',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s ease, transform 0.15s ease',
            }}
          >
            {item.icon}
          </button>
        );
      })}
    </nav>
  );
};
