import React, { useCallback, MutableRefObject } from 'react';
import { StoreState } from './types';
import { Housing, HousingRoom, HousingBed, User } from '../../types';
import { supabase } from '../../src/lib/supabase';

export const useHousingActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  stateRef: MutableRefObject<StoreState>,
  addAuditLog: (action: string, entity: string, details: string) => void,
  currentUser: User | null
) => {
  const addHousing = useCallback(async (housing: Omit<Housing, 'id'>) => {
    try {
      let coordinatorId = housing.coordinatorId;
      if (!coordinatorId && currentUser?.role === 'COORDINATOR') {
        coordinatorId = currentUser.id;
      }
      const dbHousing = {
        address: housing.address,
        capacity: housing.capacity,
        occupied: housing.occupied,
        status: housing.status,
        type: housing.type,
        pricePerMonth: housing.pricePerMonth,
        fixedPriceTotal: housing.fixedPriceTotal,
        coordinatorId,
        amenities: housing.amenities
      };
      const { data, error } = await supabase.from('housing').insert([dbHousing]).select().single();
      if (error) {
        console.error('Supabase insert housing error:', error);
        throw error;
      }
      const newHousing: Housing = {
        ...data,
        rooms: []
      };
      addAuditLog('CREATE', 'Житло', `Додано об'єкт\n${newHousing.address}`);
      setState(prev => ({
        ...prev,
        housing: [newHousing, ...prev.housing]
      }));
    } catch (err) {
      console.error('Unexpected error adding housing:', err);
      addAuditLog('CREATE', 'Житло', `Додано об'єкт (Локально)\n${housing.address}`);
      setState(prev => ({
        ...prev,
        housing: [{ ...housing, id: `h${Date.now()}` }, ...prev.housing]
      }));
    }
  }, [setState, addAuditLog, currentUser?.id, currentUser?.role]);

  const updateHousing = useCallback(async (id: string, data: Partial<Housing>) => {
    const current = stateRef.current;
    const housing = current.housing.find(h => h.id === id);
    
    try {
      if (id.length > 10) {
        const dbUpdate: any = {};
        if (data.address !== undefined) dbUpdate.address = data.address;
        if (data.capacity !== undefined) dbUpdate.capacity = data.capacity;
        if (data.occupied !== undefined) dbUpdate.occupied = data.occupied;
        if (data.status !== undefined) dbUpdate.status = data.status;
        if (data.type !== undefined) dbUpdate.type = data.type;
        if (data.pricePerMonth !== undefined) dbUpdate.pricePerMonth = data.pricePerMonth;
        if (data.fixedPriceTotal !== undefined) dbUpdate.fixedPriceTotal = data.fixedPriceTotal;
        if (data.coordinatorId !== undefined) dbUpdate.coordinatorId = data.coordinatorId;
        if (data.amenities !== undefined) dbUpdate.amenities = data.amenities;

        const { error } = await supabase.from('housing').update(dbUpdate).eq('id', id);
        if (error) console.error('Supabase update housing error:', error);
      }
    } catch (err) {
      console.error('Unexpected error updating housing:', err);
    }

    addAuditLog('EDIT', 'Житло', `Оновлено об'єкт\n${housing?.address || id}`);
    setState(prev => ({
      ...prev,
      housing: prev.housing.map(h => h.id === id ? { ...h, ...data } : h)
    }));
  }, [setState, stateRef, addAuditLog]);

  const addRoom = useCallback(async (room: Omit<HousingRoom, 'id'>) => {
    try {
      const dbRoom = {
        housingId: room.housingId,
        number: room.number,
        capacity: room.capacity,
        gender: room.gender,
        amenities: room.amenities
      };
      const { data, error } = await supabase.from('rooms').insert([dbRoom]).select().single();
      
      if (error) {
        console.error('Supabase insert room error:', error);
        return;
      }
      
      const newRoom: HousingRoom = {
        ...room,
        id: data.id
      };

      addAuditLog('CREATE', 'Житло', `Додано кімнату\nОб'єкт: ${room.housingId}, Номер: ${room.number}`);
      setState(prev => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
    } catch (err) {
      console.error('Unexpected error adding room:', err);
    }
  }, [setState, addAuditLog]);

  const removeRoom = useCallback(async (id: string) => {
    try {
      const { error } = await supabase.from('rooms').delete().eq('id', id);
      if (error) console.error('Supabase delete room error:', error);
    } catch (err) {
      console.error('Unexpected error deleting room:', err);
    }
    
    addAuditLog('DELETE', 'Житло', `Видалено кімнату\nID: ${id}`);
    setState(prev => ({ ...prev, rooms: prev.rooms.filter(r => r.id !== id) }));
  }, [setState, addAuditLog]);

  const addBed = useCallback(async (bed: Omit<HousingBed, 'id'>) => {
    try {
      const dbBed = {
        roomId: bed.roomId,
        number: bed.number,
        status: bed.status,
        price: bed.price,
        workerId: bed.workerId
      };
      const { data, error } = await supabase.from('beds').insert([dbBed]).select().single();
      
      if (error) {
        console.error('Supabase insert bed error:', error);
        return;
      }
      
      const newBed: HousingBed = {
        ...bed,
        id: data.id
      };

      addAuditLog('CREATE', 'Житло', `Додано ліжко\nКімната: ${bed.roomId}, Номер: ${bed.number}`);
      setState(prev => ({ ...prev, beds: [...prev.beds, newBed] }));
    } catch (err) {
      console.error('Unexpected error adding bed:', err);
    }
  }, [setState, addAuditLog]);

  const removeBed = useCallback(async (id: string) => {
    const current = stateRef.current;
    const bed = current.beds.find(b => b.id === id);
    
    try {
      if (id.length > 10) {
        const { error } = await supabase.from('beds').delete().eq('id', id);
        if (error) console.error('Supabase delete bed error:', error);
      }
    } catch (err) {
      console.error('Unexpected error deleting bed:', err);
    }

    addAuditLog('DELETE', 'Житло', `Видалено ліжко\nНомер: ${bed?.number || id}`);
    setState(prev => ({
      ...prev,
      beds: prev.beds.filter(b => b.id !== id),
      users: prev.users.map(u => u.bedId === id ? { ...u, bedId: undefined, housingId: undefined } : u)
    }));
  }, [setState, stateRef, addAuditLog]);

  const updateBed = useCallback(async (id: string, data: Partial<HousingBed>) => {
    try {
      if (id.length > 10) {
        const dbUpdate: any = {};
        if (data.roomId !== undefined) dbUpdate.roomId = data.roomId;
        if (data.number !== undefined) dbUpdate.number = data.number;
        if (data.status !== undefined) dbUpdate.status = data.status;
        if (data.price !== undefined) dbUpdate.price = data.price;
        if (data.workerId !== undefined) dbUpdate.workerId = data.workerId;

        const { error } = await supabase.from('beds').update(dbUpdate).eq('id', id);
        if (error) console.error('Supabase update bed error:', error);
      }
    } catch (err) {
      console.error('Unexpected error updating bed:', err);
    }

    addAuditLog('EDIT', 'Житло', `Оновлено ліжко\nID: ${id}`);
    setState(prev => ({
      ...prev,
      beds: prev.beds.map(b => b.id === id ? { ...b, ...data } : b)
    }));
  }, [setState, addAuditLog]);

  const assignBed = useCallback(async (workerId: string, bedId: string) => {
    const current = stateRef.current;
    const worker = current.users.find(u => u.id === workerId);
    const bed = current.beds.find(b => b.id === bedId);
    const room = current.rooms.find(r => r.id === bed?.roomId);
    
    try {
      if (bedId.length > 10) {
        const prevBed = current.beds.find(b => b.workerId === workerId);
        if (prevBed && prevBed.id.length > 10) {
          await supabase.from('beds').update({ workerId: null }).eq('id', prevBed.id);
        }
        
        const { error: bedError } = await supabase.from('beds').update({ workerId }).eq('id', bedId);
        if (bedError) console.error('Supabase assign bed error:', bedError);
      }
      
      if (workerId.length > 10) {
        const { error: userError } = await supabase.from('users').update({ bedId, housingId: room?.housingId }).eq('id', workerId);
        if (userError) console.error('Supabase update user housing error:', userError);
      }
    } catch (err) {
      console.error('Unexpected error assigning bed:', err);
    }

    addAuditLog('STATUS CHANGE', 'Житло', `Заселено\n${worker?.name || 'Невідомо'}\nЛіжко ${bed?.number || bedId}`);

    setState(prev => {
      const b = prev.beds.find(bx => bx.id === bedId);
      const r = prev.rooms.find(rx => rx.id === b?.roomId);
      
      const newBeds = prev.beds.map(bx => bx.id === bedId ? { ...bx, workerId } : bx.workerId === workerId ? { ...bx, workerId: undefined } : bx);
      const newUsers = prev.users.map(u => u.id === workerId ? { ...u, bedId, housingId: r?.housingId } : u);
      return { ...prev, beds: newBeds, users: newUsers };
    });
  }, [setState, stateRef, addAuditLog]);

  const unassignBed = useCallback(async (bedId: string) => {
     const current = stateRef.current;
     const bed = current.beds.find(b => b.id === bedId);
     const worker = current.users.find(u => u.id === bed?.workerId);
     
     try {
       if (bedId.length > 10) {
         const { error } = await supabase.from('beds').update({ workerId: null }).eq('id', bedId);
         if (error) console.error('Supabase unassign bed error:', error);
       }
       if (worker?.id && worker.id.length > 10) {
         const { error } = await supabase.from('users').update({ bedId: null, housingId: null }).eq('id', worker.id);
         if (error) console.error('Supabase unassign user bed error:', error);
       }
     } catch (err) {
       console.error('Unexpected error unassigning bed:', err);
     }

     addAuditLog('STATUS CHANGE', 'Житло', `Виселено\n${worker?.name || 'Невідомо'}\nЗ ліжка ${bed?.number || bedId}`);
     
     setState(prev => {
       const b = prev.beds.find(bx => bx.id === bedId);
       if (!b || !b.workerId) return prev;
       const newBeds = prev.beds.map(bx => bx.id === bedId ? { ...bx, workerId: undefined } : bx);
       const newUsers = prev.users.map(u => u.id === b.workerId ? { ...u, bedId: undefined, housingId: undefined } : u);
       return { ...prev, beds: newBeds, users: newUsers };
     });
  }, [setState, stateRef, addAuditLog]);

  return {
    addHousing,
    updateHousing,
    addRoom,
    removeRoom,
    addBed,
    removeBed,
    updateBed,
    assignBed,
    unassignBed
  };
};
