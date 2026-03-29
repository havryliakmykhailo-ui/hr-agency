import React, { useState } from 'react';
import { toast } from 'sonner';
import { User, Factory } from '../types';
import { useStore } from '../contexts/StoreContext';
import { t } from '../constants';

const EntitiesPage: React.FC<{ user: User }> = ({ user }) => {
  const { factories, housing, addDraftFactory } = useStore();
  const [tab, setTab] = useState<'FACTORIES' | 'HOUSING'>('FACTORIES');
  const [showModal, setShowModal] = useState(false);
  const [newFactoryName, setNewFactoryName] = useState('');

  const visibleFactories = React.useMemo(() => {
    if (user.role === 'COORDINATOR') {
        return factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
    }
    return factories;
  }, [factories, user]);

  const visibleHousing = React.useMemo(() => {
    if (user.role === 'COORDINATOR') {
        const myFactoryIds = visibleFactories.map(f => f.id);
        return housing.filter(h => 
            (h.assignedFactoryIds && h.assignedFactoryIds.some(fid => myFactoryIds.includes(fid))) ||
            (h.coordinatorIds && h.coordinatorIds.includes(user.id))
        );
    }
    return housing;
  }, [housing, user, visibleFactories]);

  const handleCreateDraft = async () => {
    if (!newFactoryName.trim()) return;
    const payload: Omit<Factory, 'id'> = {
      name: newFactoryName,
      location: 'TBD',
      status: 'DRAFT',
      ...(user.role === 'COORDINATOR'
        ? { coordinatorId: user.id, coordinatorIds: [user.id] }
        : {}),
    } as Omit<Factory, 'id'>;
    const result = await addDraftFactory(payload);
    if (!result.ok) {
      toast.error(result.error || 'Не вдалося зберегти чернетку');
      return;
    }
    toast.success('Чернетку збережено');
    setNewFactoryName('');
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">{tab === 'FACTORIES' ? t(user.language, 'factories') : t(user.language, 'housing')}</h1>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-primary hover:bg-surface-800 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          + Add Draft {tab === 'FACTORIES' ? 'Factory' : 'Housing'}
        </button>
      </div>

      <div className="flex space-x-4 border-b">
        <button 
          className={`py-2 px-4 font-medium border-b-2 ${tab === 'FACTORIES' ? 'border-secondary text-secondary' : 'border-transparent text-gray-500'}`}
          onClick={() => setTab('FACTORIES')}
        >
          {t(user.language, 'factories')}
        </button>
        <button 
          className={`py-2 px-4 font-medium border-b-2 ${tab === 'HOUSING' ? 'border-secondary text-secondary' : 'border-transparent text-gray-500'}`}
          onClick={() => setTab('HOUSING')}
        >
          {t(user.language, 'housing')}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name/Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
              {user.role === 'OWNER' && tab === 'FACTORIES' && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t(user.language, 'margin')}</th>}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {tab === 'FACTORIES' ? visibleFactories.map(f => (
              <tr key={f.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{f.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{f.location}</td>
                {user.role === 'OWNER' && <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{f.marginPercent}%</td>}
                <td className="px-6 py-4 whitespace-nowrap">
                   <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${f.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {f.status}
                  </span>
                </td>
              </tr>
            )) : visibleHousing.map(h => (
              <tr key={h.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{h.address}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Occ: {h.occupied} / {h.capacity}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                   <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${h.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {h.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 max-w-full">
            <h2 className="text-xl font-bold mb-4">Add Draft {tab === 'FACTORIES' ? 'Factory' : 'Housing'}</h2>
            <input 
              type="text" 
              className="w-full border rounded-md px-3 py-2 mb-4"
              placeholder="Name..."
              value={newFactoryName}
              onChange={e => setNewFactoryName(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md">Cancel</button>
              <button onClick={handleCreateDraft} className="px-4 py-2 bg-secondary text-white rounded-md">Save Draft</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EntitiesPage;
