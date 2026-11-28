import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Category, CategoryGroup, EquipmentItem } from '../types';

export function useEquipment() {
  const [state, setState] = useState<{ items: EquipmentItem[]; categories: Category[]; groups: CategoryGroup[]; loading: boolean; error: boolean }>({ items: [], categories: [], groups: [], loading: true, error: false });
  useEffect(() => {
    const ctrl = new AbortController();
    api.get<{ items: EquipmentItem[]; categories: Category[]; groups: CategoryGroup[] }>('/api/equipment', ctrl.signal)
      .then((r) => setState({ ...r, loading: false, error: false }))
      .catch((e) => { if (e.name !== 'AbortError') setState((s) => ({ ...s, loading: false, error: true })); });
    return () => ctrl.abort();
  }, []);
  return state;
}
