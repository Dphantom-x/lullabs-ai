import { DEMO_CHILD } from '../data/demo';

export default function ChildProfile({ activeTab }) {
  const label = activeTab === 'bedtime' ? 'Bookshelf' : 'Learning Lab';

  return (
    <div className="child-profile">
      <div className="child-avatar">{DEMO_CHILD.avatar}</div>
      <div className="child-name">{DEMO_CHILD.name}'s {label}</div>
    </div>
  );
}
