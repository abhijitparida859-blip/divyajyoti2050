import { useEffect, useState } from 'react';
import { CommerceState, entitlementService } from './entitlementService';

export function useCommerce(): CommerceState {
  const [state, setState] = useState<CommerceState>(() => entitlementService.getState());

  useEffect(() => {
    setState(entitlementService.getState());
    return entitlementService.subscribe(() => {
      setState(entitlementService.getState());
    });
  }, []);

  return state;
}
