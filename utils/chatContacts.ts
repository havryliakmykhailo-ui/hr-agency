import { User, Factory } from '../types';

/** Колеги по заводу: працівники — той самий завод; координатор — працівники на «моїх» заводах; власник — усі працівники з прив’язаними заводами. */
export function getColleagueUsers(user: User, users: User[], factories: Factory[]): User[] {
  const others = users.filter(u => u.id !== user.id);
  if (user.role === 'WORKER') {
    if (!user.factoryId) return [];
    const myFactory = factories.find(f => f.id === user.factoryId);
    const coordinatorIds = [
      user.coordinatorId,
      myFactory?.coordinatorId,
      ...(myFactory?.coordinatorIds || []),
    ].filter(Boolean);

    return others.filter(u =>
      (u.role === 'WORKER' && u.factoryId === user.factoryId) ||
      (u.role === 'COORDINATOR' && coordinatorIds.includes(u.id)) ||
      u.role === 'OWNER'
    );
  }
  if (user.role === 'COORDINATOR') {
    const myFactoryIds = factories
      .filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id))
      .map(f => f.id);
    return others.filter(
      u =>
        u.role === 'OWNER' ||
        u.role === 'COORDINATOR' ||
        (u.role === 'WORKER' && u.factoryId && myFactoryIds.includes(u.factoryId))
    );
  }
  if (user.role === 'OWNER') {
    const factoryIds = new Set(factories.map(f => f.id));
    return others.filter(u => u.role === 'WORKER' && u.factoryId && factoryIds.has(u.factoryId));
  }
  return [];
}

/** Гарантує наявність у списку чатів власника та координаторів (працівник/координатор), навіть якщо фільтр ще відсік їх до завантаження заводу. */
export function mergePinnedChatUsers(
  user: User,
  users: User[],
  factories: Factory[],
  visibleUsers: User[]
): User[] {
  const byId = new Map<string, User>();
  visibleUsers.forEach(u => byId.set(u.id, u));
  const ensure = (u?: User) => {
    if (u && u.id !== user.id) byId.set(u.id, u);
  };
  ensure(users.find(u => u.role === 'OWNER'));
  if (user.role === 'WORKER') {
    if (user.coordinatorId) ensure(users.find(u => u.id === user.coordinatorId));
    const myFactory = factories.find(f => f.id === user.factoryId);
    if (myFactory?.coordinatorId) ensure(users.find(u => u.id === myFactory.coordinatorId));
    (myFactory?.coordinatorIds || []).forEach(cid => ensure(users.find(u => u.id === cid)));
  }
  if (user.role === 'COORDINATOR') {
    ensure(users.find(u => u.role === 'OWNER'));
  }
  return Array.from(byId.values());
}
