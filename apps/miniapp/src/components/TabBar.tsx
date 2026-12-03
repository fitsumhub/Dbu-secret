import { IconGrid, IconHome, IconPlus, IconUser } from './Icons';

export type Tab = 'feed' | 'explore' | 'profile';

interface Props {
  tab: Tab;
  onChange: (tab: Tab) => void;
  onCompose: () => void;
  lang: 'en' | 'am';
}

export function TabBar({ tab, onChange, onCompose, lang }: Props) {
  const label = (en: string, am: string) => (lang === 'am' ? am : en);
  return (
    <nav className="tabbar" aria-label="Main">
      <button className="tab" data-active={tab === 'feed'} aria-current={tab === 'feed'} onClick={() => onChange('feed')}>
        <IconHome width={21} height={21} />
        {label('Feed', 'ዜና')}
      </button>
      <button className="tab" data-active={tab === 'explore'} aria-current={tab === 'explore'} onClick={() => onChange('explore')}>
        <IconGrid width={21} height={21} />
        {label('Browse', 'ምድብ')}
      </button>
      <button className="fab" onClick={onCompose} aria-label={label('Write a confession', 'ማሳወቂያ ጻፍ')}>
        <IconPlus width={24} height={24} />
      </button>
      <button className="tab" data-active={tab === 'profile'} aria-current={tab === 'profile'} onClick={() => onChange('profile')}>
        <IconUser width={21} height={21} />
        {label('You', 'እኔ')}
      </button>
    </nav>
  );
}
