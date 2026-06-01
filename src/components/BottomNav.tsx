import { NavLink, useLocation } from 'react-router-dom';
import { Home, Search, PlusSquare, MessageCircle, User as UserIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../store/app';
import { unreadNotificationCount, getConversations } from '../lib/repo';
import { cx } from '../lib/utils';
import { Avatar } from './ui';

const tabs = [
  { to: '/', icon: Home, key: 'home' },
  { to: '/explore', icon: Search, key: 'explore' },
  { to: '/create', icon: PlusSquare, key: 'create' },
  { to: '/inbox', icon: MessageCircle, key: 'inbox' },
  { to: '/profile', icon: UserIcon, key: 'profile' },
];

export function BottomNav() {
  const user = useApp((s) => s.user);
  const location = useLocation();
  const [unreadDM, setUnreadDM] = useState(0);

  const isFeed = location.pathname === '/';

  useEffect(() => {
    let active = true;
    if (!user) return;
    Promise.all([unreadNotificationCount(user.id), getConversations(user.id)]).then(
      ([, convos]) => {
        if (!active) return;
        setUnreadDM(convos.reduce((a, c) => a + c.unread, 0));
      }
    );
    return () => {
      active = false;
    };
  }, [user, location.pathname]);

  return (
    <nav
      className={cx(
        'absolute bottom-0 inset-x-0 z-30 h-[calc(var(--nav-h)+var(--safe-bottom))] pb-[var(--safe-bottom)]',
        'flex items-stretch justify-around',
        isFeed
          ? 'bg-gradient-to-t from-black/90 to-transparent'
          : 'bg-ink-950 border-t border-[color:var(--hair)]'
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isCreate = tab.key === 'create';
        const isProfile = tab.key === 'profile';
        return (
          <NavLink
            key={tab.key}
            to={tab.to}
            end={tab.to === '/'}
            className="relative flex-1 flex items-center justify-center"
            aria-label={tab.key}
          >
            {({ isActive }) =>
              isCreate ? (
                <span className="flex items-center justify-center w-11 h-8 rounded-sm bg-brass text-ink-950 active:opacity-90 transition-opacity">
                  <Icon size={21} strokeWidth={2.4} />
                </span>
              ) : isProfile && user ? (
                <span
                  className={cx(
                    'rounded-full transition-all',
                    isActive ? 'p-[1.5px] border border-brass' : 'opacity-70'
                  )}
                >
                  <Avatar src={user.avatar} size={25} />
                </span>
              ) : (
                <span className="relative">
                  <Icon
                    size={24}
                    strokeWidth={isActive ? 2.4 : 1.9}
                    className={cx(
                      'transition-colors',
                      isActive ? 'text-sand-50' : 'text-sand-400'
                    )}
                  />
                  {tab.key === 'inbox' && unreadDM > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-signal-like text-[10px] font-semibold text-white flex items-center justify-center">
                      {unreadDM > 9 ? '9+' : unreadDM}
                    </span>
                  )}
                </span>
              )
            }
          </NavLink>
        );
      })}
    </nav>
  );
}
